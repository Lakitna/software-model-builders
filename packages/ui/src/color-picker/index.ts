/**
 * The builders' colour picker: a swatch trigger, a themed popover, HSV/RGB/HSL entry with alpha, the
 * fill tabs (`Colour` / `Pattern` / `Gradient`), and the active style's preset colours.
 *
 * Why it exists: the native `<input type="color">` has no alpha channel in any engine, cannot show
 * `hsla()` input, cannot show our swatches, and renders a popup the OS owns — the one piece of the UI
 * that cannot be themed or tested. This replaces every use of it, and is also the app's *only*
 * opacity control: the alpha row writes the shape's opacity (see `agent_memory/chrome-ui.md`).
 *
 * Boundaries: no app knowledge and no style data. The app supplies a seed colour, an optional alpha
 * source, the preset swatches, the fill data and three callbacks; the picker supplies DOM and
 * behaviour. All colour maths lives in `@repo/styles` (`color.ts`), so this module holds only DOM.
 *
 * Structure (2026-10-30 redesign): this file is the *assembly* — it builds the DOM and owns the
 * lifecycle and the state object. Everything with a rule of its own lives beside it:
 *  - `model.ts`    — the colour state and its transitions (pure, unit-tested in node)
 *  - `channels.ts` — channel rows and the `--track` strings (pure string building + widgets)
 *  - `placement.ts`— anchoring and drag-to-move
 *  - `presets.ts`  — the preset row and the shared recent list
 *  - `fills-panel.ts` — the fill tabs, chips, stops and their rows
 *
 * Two contract points that exist for the pyramid's benefit:
 *  - the popover is appended to `document.body`, never inside the toolbar, because the pyramid
 *    rebuilds its toolbar with `textContent = ''` and would otherwise delete an open popover;
 *  - `setValue` is ignored while the popover is open, so a background sync cannot fight a drag.
 *
 * The saturation/value square is pointer-only by design — every value it sets is also reachable from
 * a labelled slider or a numeric field, which is the keyboard and screen-reader path.
 */

import type { FillChipGroups, PresetSwatch } from '@repo/styles';

import { CHANNEL_RANGES, createChannelRow, syncRow, thumbFor, trackStrings } from './channels';
import { type FillPanel, type FillPanelState, createFillPanel, hatchChipFor } from './fills-panel';
import {
    type ColorModel,
    type ColorModelTab,
    MODEL_TABS,
    applyHslPatch,
    applyRgbPatch,
    applySquareFraction,
    clampTo,
    didLoadColour,
    hexOf,
    hslOf,
    readStoredTab,
    rgbOf,
    setAlpha,
    storeTab,
    textOf,
} from './model';
import {
    type ColorPickerAnchor,
    DISMISS_GUARD_MS,
    createPopoverDrag,
    placePopover,
} from './placement';
import { createPresetRow, rememberRecent } from './presets';

export type { ColorPickerAnchor } from './placement';

/**
The alpha channel's contract: where the shape's opacity lives, and the bounds it must stay inside.
Omitted entirely when the owner cannot carry alpha (a gradient stop) — the row then renders disabled
with the reason, rather than pretending to work.
*/
export interface ColorPickerAlpha {
    readonly min: number;
    readonly max: number;
    /**
    Read the live value at open time: the shape may have changed behind the picker (URL load, undo).
    */
    readonly read: () => number;
}

/**
What the shape is filled with, as data the picker only renders. The app owns the vocabulary and the
mutation; the picker owns the tabs and the chips.
*/
export interface ColorPickerFills {
    /**
    The fill the shape shows now (`fillSelectionFor`) — decides the active chip and first tab.
    */
    readonly value: string;
    readonly chips: FillChipGroups;
    /**
    Apply a fill, in the colour the picker is showing (`currentHex` at the moment of the click).
    Returns the chips as they now are: choosing a gradient rewrites the shape's stops, and the
    Gradient tab must show those instead of the ones it was holding a moment ago. `undefined` means
    the app had nothing to apply (no selection), so the current chips stand.
    */
    select(value: string, colour: string): FillChipGroups | undefined;
    /**
    Per-shape hatch density — a multiplier on the style's tile spacing (0.5–3). Supplied by an app
    that can store it; the Pattern tab then shows a Scale row writing through `setScale`, which hands
    the chips back because the tile size is part of them. The row's **current** value is read from
    `chips.patternScale`, never from a copy taken when the picker was built: a fill choice can reset
    the density while the popover is open.
    */
    readonly pattern?: {
        setScale(scale: number): FillChipGroups | undefined;
    };
    /**
    Gradient authoring beside the shared editor: the direction and the stop count both live on the
    shape, so the app stores them and hands the chips back. Current values come from
    `chips.gradientAngle` / `chips.canAddStop` / `chips.canRemoveStop`, never from a copy taken when
    the picker was built.
    */
    readonly gradient?: {
        setAngle(angle: number): FillChipGroups | undefined;
        addStop(): FillChipGroups | undefined;
        removeStop(): FillChipGroups | undefined;
    };
    /**
    Which gradient stop the colour editor is editing, told to the app so `onInput` writes the colour
    to that stop. Called whenever the picker's own active stop changes — including on every fill
    change, so the app's idea of "the stop being edited" cannot drift from the picker's.
    */
    selectStop(index: number): void;
}

export interface ColorPickerOptions {
    /**
    Accessible name of the trigger, e.g. `Layer colour`.
    */
    readonly ariaLabel: string;
    /**
    Seed, `#rrggbb` (or anything `parseColorString` reads).
    */
    readonly value: string;
    readonly alpha?: ColorPickerAlpha;
    readonly presets: readonly PresetSwatch[];
    /**
    When supplied, the popover leads with `Colour` / `Pattern` / `Gradient` tabs. Without it the
    picker is colour-only.
    */
    readonly fills?: ColorPickerFills;
    /**
    Anchor the popover somewhere other than the trigger (the legend swatch). Read on every open.
    */
    readonly anchor?: () => ColorPickerAnchor | undefined;
    /**
    True when pressing this target will open one of the app's own editors (an inline text field).
    The picker then closes *without* committing: committing re-renders the canvas and would destroy
    the editor the press is opening. The app persists the colour with that editor's own commit.
    */
    readonly isEditableTarget?: (target: EventTarget | null) => boolean;
    /**
    Live edit, once per animation frame. `alpha` is `undefined` when this picker has no alpha row.
    */
    onInput(hex: string, alpha: number | undefined): void;
    /**
    One commit per interaction — an outside press, `Enter` in a field, or `Escape`. The app persists
    here. There is no Done button and no cancel: `Escape` applies the colour too, because people
    press it to dismiss the popover, not to throw the colour away (recents are the safety net).
    */
    onChange(): void;
}

export interface ColorPicker {
    /**
    The trigger button. The app appends it to its toolbar.
    */
    readonly element: HTMLButtonElement;
    setValue(hex: string, alpha?: number): void;
    setPresets(presets: readonly PresetSwatch[]): void;
    /**
    Refresh the fill tabs (the style or the selection changed behind an open popover), or clear them
    with `undefined` when nothing is selected.
    */
    setFills(fills: ColorPickerFills | undefined): void;
    /**
    Open it without a click on the trigger — the graph's legend swatch opens the picker itself.
    */
    open(): void;
    isOpen(): boolean;
    close(): void;
    /**
    Remove the popover and every listener. Required by callers that rebuild their controls (the
    pyramid does, on every render), otherwise hidden popovers pile up in `document.body`.
    */
    destroy(): void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
/**
The 2×3 dot grip the shift-left/right legend draws as its curve-reorder handle. The picker's drag
handle reuses it verbatim so "grab the dots" means the same thing in both places.
*/
const GRIP_COLUMNS = [5, 13];
const GRIP_ROWS = [5, 9, 13];
const GRIP_DOT_RADIUS = '1.6';

function isNode(target: EventTarget | null): target is Node {
    return target instanceof Node;
}

/**
Paint one swatch with a fill: a base colour, a hatch mask and (for a ramp) a background image.
Shared by the popover's preview and by the trigger, so the button that opens the picker shows what
the shape is really filled with — a hatch tile or a ramp, not a solid dot standing in for it.
*/
function paintFillSwatch(
    swatch: HTMLElement,
    swatchColour: string,
    fill: { readonly background?: string; readonly mask?: string; readonly maskSize?: string }
): void {
    swatch.style.setProperty('--preview-color', swatchColour);
    swatch.style.setProperty('--preview-mask', fill.mask ?? 'none');
    swatch.style.setProperty('--preview-mask-size', fill.maskSize ?? 'auto');
    swatch.style.setProperty('--preview-fill', fill.background ?? 'none');
}

export function createColorPicker(options: ColorPickerOptions): ColorPicker {
    /**
    The picker's own state. `colour` and `tab` are the model's business; the rest is what the DOM
    shows.
    */
    const colour: ColorModel = { hue: 0, saturation: 0, value: 0, alpha: 1 };
    /**
    Read from storage once per picker, so the last choice sticks for every picker on the page and for
    the next visit.
    */
    let tab: ColorModelTab = readStoredTab();
    const fillState: FillPanelState = { activeStop: 0, stopColours: [] };

    let isOpen = false;
    let frame: number | undefined;
    /**
    When the popover was last dismissed by an outside pointerdown. A legend swatch both commits the
    open picker (outside click) and asks for a new one in the same gesture, which must not reopen it.
    */
    let dismissedAt = 0;

    /**
    Held in one mutable holder rather than a `let`, because `options` is readonly and
    `setPresets` has to swap the list in place.
    */
    const view: { presets: readonly PresetSwatch[]; fills: ColorPickerFills | undefined } = {
        presets: options.presets,
        fills: options.fills,
    };

    // --- Trigger -------------------------------------------------------------
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'color-trigger';
    trigger.setAttribute('aria-label', options.ariaLabel);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    const triggerSwatch = document.createElement('span');
    triggerSwatch.className = 'color-trigger-swatch';
    trigger.append(triggerSwatch);

    // --- Popover -------------------------------------------------------------
    const popover = document.createElement('div');
    popover.className = 'color-popover';
    popover.hidden = true;
    popover.tabIndex = -1;
    popover.setAttribute('role', 'dialog');
    popover.setAttribute('aria-label', options.ariaLabel);

    const presetRow = createPresetRow((picked) => {
        didLoadColour(colour, picked, undefined);
        afterEdit();
        // Deliberately no commit: a preset is a starting point, not a decision.
    });

    // Head strip: the grip is the only affordance in it, and it is the same 2×3 dot handle the
    // shift-left/right legend uses to reorder curves.
    const grip = document.createElementNS(SVG_NS, 'svg');
    grip.setAttribute('viewBox', '0 0 18 18');
    grip.setAttribute('aria-hidden', 'true');
    grip.classList.add('color-grip');
    for (const cx of GRIP_COLUMNS) {
        for (const cy of GRIP_ROWS) {
            const dot = document.createElementNS(SVG_NS, 'circle');
            dot.setAttribute('cx', String(cx));
            dot.setAttribute('cy', String(cy));
            dot.setAttribute('r', GRIP_DOT_RADIUS);
            grip.append(dot);
        }
    }
    const dragHandle = document.createElement('button');
    dragHandle.type = 'button';
    dragHandle.className = 'color-drag';
    dragHandle.setAttribute('aria-label', 'Move the colour picker');
    dragHandle.title = 'Drag to move';
    dragHandle.append(grip);
    const headSpacer = document.createElement('span');
    headSpacer.className = 'color-popover-spacer';
    const head = document.createElement('div');
    head.className = 'color-popover-head';
    head.append(headSpacer, dragHandle);

    // Preview: the colour at its real alpha over a checkerboard, then the same colour written both
    // ways — side by side, both editable, either one driving everything else.
    const previewSwatch = document.createElement('span');
    previewSwatch.className = 'color-preview-swatch';
    const codeField = textField('Colour code', 'rgb(), hsl() or a hex value');
    const hexField = textField('Hex colour', 'Hex colour, #rrggbb');
    const codes = document.createElement('div');
    codes.className = 'color-codes';
    codes.append(codeField, hexField);
    const preview = document.createElement('div');
    preview.className = 'color-preview';
    preview.append(previewSwatch, codes);

    // Saturation/value square with the hue band behind it.
    const square = document.createElement('div');
    square.className = 'color-square';
    square.title = 'Saturation and brightness';
    const squareThumb = document.createElement('span');
    squareThumb.className = 'color-square-thumb';
    square.append(squareThumb);

    // One row per channel. Hue and alpha are always on screen — they are what the square and every
    // track gradient are relative to — and the tabs swap the remaining three. Exact values live in
    // the row itself, so HSLA is directly typeable rather than an afterthought.
    const hueRow = createChannelRow(
        CHANNEL_RANGES.hue,
        (value) => {
            colour.hue = value;
            afterEdit();
        },
        commit
    );
    const redRow = createChannelRow(
        CHANNEL_RANGES.red,
        (value) => {
            editedRgb({ r: value });
        },
        commit
    );
    const greenRow = createChannelRow(
        CHANNEL_RANGES.green,
        (value) => {
            editedRgb({ g: value });
        },
        commit
    );
    const blueRow = createChannelRow(
        CHANNEL_RANGES.blue,
        (value) => {
            editedRgb({ b: value });
        },
        commit
    );
    const saturationRow = createChannelRow(
        CHANNEL_RANGES.saturation,
        (value) => {
            editedHsl({ s: value / 100 });
        },
        commit
    );
    const lightnessRow = createChannelRow(
        CHANNEL_RANGES.lightness,
        (value) => {
            editedHsl({ l: value / 100 });
        },
        commit
    );
    const alphaRange = {
        min: Math.round((options.alpha?.min ?? 0.05) * 100),
        max: Math.round((options.alpha?.max ?? 1) * 100),
        step: 1,
    };
    const alphaRow = createChannelRow(
        { label: 'Alpha', name: 'Alpha', unit: '%', ...alphaRange },
        (value) => {
            setAlpha(colour, value / 100);
            afterEdit();
        },
        commit
    );
    const alphaNote = document.createElement('span');
    alphaNote.className = 'color-note';
    alphaNote.textContent = 'Opacity applies to the whole shape';
    if (options.alpha === undefined) {
        alphaRow.slider.disabled = true;
        alphaRow.field.disabled = true;
    } else {
        alphaNote.hidden = true;
    }

    // Model tabs. Each one owns its own controls — HSL and RGB show their three channel rows, HSV
    // shows the 2D square with its hue track — so exactly one input method is on screen at a time.
    const tabs = document.createElement('div');
    tabs.className = 'color-tabs';
    tabs.setAttribute('role', 'tablist');
    const tabButtons = new Map<ColorModelTab, HTMLButtonElement>();
    for (const tabName of MODEL_TABS) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('role', 'tab');
        button.textContent = tabName.toUpperCase();
        button.setAttribute('aria-selected', String(tabName === tab));
        button.addEventListener('click', () => {
            applyTab(tabName);
            storeTab(tabName);
        });
        tabButtons.set(tabName, button);
        tabs.append(button);
    }

    const rgbPanel = document.createElement('div');
    rgbPanel.className = 'color-panel';
    rgbPanel.setAttribute('role', 'tabpanel');
    rgbPanel.append(redRow.element, greenRow.element, blueRow.element);
    // HSL leads with hue; HSV is the square plus the same hue row (moved in, never duplicated);
    // RGB has no hue at all. Alpha is shared and sits in the same group, so every row spaces alike.
    const hslPanel = document.createElement('div');
    hslPanel.className = 'color-panel';
    hslPanel.setAttribute('role', 'tabpanel');
    hslPanel.hidden = true;
    hslPanel.append(hueRow.element, saturationRow.element, lightnessRow.element);
    const hsvPanel = document.createElement('div');
    hsvPanel.className = 'color-panel';
    hsvPanel.setAttribute('role', 'tabpanel');
    hsvPanel.hidden = true;
    hsvPanel.append(square, hueRow.element);

    const channels = document.createElement('div');
    channels.className = 'color-channels';
    channels.append(hslPanel, rgbPanel, hsvPanel, alphaRow.element, alphaNote);

    // The colour editor is shared by every fill tab: it is what tints a hatch or writes a gradient
    // stop, so it must not disappear when the fill kind changes.
    const editorHeading = document.createElement('span');
    editorHeading.className = 'color-editor-heading';
    const editor = document.createElement('div');
    editor.className = 'color-editor';
    editor.append(editorHeading, presetRow.presets, presetRow.recentsWrap, tabs, channels);

    // --- Fill tabs -----------------------------------------------------------
    const fillPanel: FillPanel = createFillPanel({
        state: fillState,
        fills: () => view.fills,
        setFills: (next) => {
            view.fills = next;
        },
        currentHex,
        paint: () => {
            paint();
        },
        chooseFill: (value) => {
            chooseFill(value);
        },
        selectStop: (index, shouldNotifyApp) => {
            selectStop(index, shouldNotifyApp);
        },
        setHeading: (text) => {
            editorHeading.textContent = text ?? '';
            editorHeading.hidden = text === undefined;
        },
    });
    // Sits in the header row, left of the handle, so the whole strip is one control line.
    head.prepend(fillPanel.defaultButton);

    popover.append(
        head,
        preview,
        fillPanel.tabs,
        fillPanel.patternPanel,
        fillPanel.gradientPanel,
        editor
    );

    const drag = createPopoverDrag(popover, dragHandle);

    // --- Model ↔ DOM --------------------------------------------------------
    function currentHex(): string {
        return hexOf(colour);
    }

    function editedRgb(patch: Parameters<typeof applyRgbPatch>[1]): void {
        applyRgbPatch(colour, patch);
        afterEdit();
    }

    function editedHsl(patch: Parameters<typeof applyHslPatch>[1]): void {
        applyHslPatch(colour, patch);
        afterEdit();
    }

    function isGradientValue(): boolean {
        return view.fills?.value.startsWith('grad:') ?? false;
    }

    /**
    The fill as it paints right now: the hatch tile when the shape hatches (including the one a style
    paints by itself), the live ramp when it is a gradient, and nothing when it is solid.
    */
    function fillAppearance(): {
        readonly background?: string;
        readonly mask?: string;
        readonly maskSize?: string;
    } {
        const { fills } = view;
        if (fills === undefined) {
            return {};
        }
        const hatchOfValue = hatchChipFor(fills, fills.value);
        // "Style default" carries no prefix, so the hatch the style paints *here* is the honest
        // preview — the same one its chip marks as active.
        const styleHatch =
            fills.value === fills.chips.styleDefault.value &&
            fills.chips.defaultPattern !== undefined
                ? hatchChipFor(fills, `pat:${fills.chips.defaultPattern}`)
                : undefined;
        const firstHatch = fills.chips.patterns.find((chip) => chip.mask !== undefined);
        let hatch = hatchOfValue ?? styleHatch;
        // The tab's own fallback is for shapes that are not hatched at all. A stored pattern value
        // with no chip (a legacy "no hatch") must not borrow one: it paints nothing.
        if (
            hatch === undefined &&
            fillPanel.activeTab() === 'pattern' &&
            !fills.value.startsWith('pat:')
        ) {
            hatch = firstHatch;
        }
        if (hatch !== undefined) {
            return { mask: hatch.mask, maskSize: hatch.maskSize };
        }
        // A gradient paints its live stops, at the angle the chips carry, so the swatch tracks both
        // a stop edit and a direction change.
        if (isGradientValue() && fillState.stopColours.length >= 2) {
            return {
                background: `linear-gradient(${String(fills.chips.gradientAngle)}deg, ${fillState.stopColours.join(', ')})`,
            };
        }
        const gradient = fills.chips.gradients.find((chip) => chip.value === fills.value);
        return gradient === undefined ? {} : { background: gradient.background };
    }

    /**
    Paint one swatch with the fill (module-level so it cannot close over the picker).
    */
    function showFillPreview(previewColour: string, triggerColour: string): void {
        const fill = fillAppearance();
        paintFillSwatch(previewSwatch, previewColour, fill);
        paintFillSwatch(triggerSwatch, triggerColour, fill);
    }

    function paint(): void {
        const rgba = rgbOf(colour);
        const hsla = hslOf(colour);
        const hex = currentHex();
        const tracks = trackStrings(colour);

        // Trigger and preview show the colour at its real alpha, so translucency is visible here
        // before it reaches the canvas. The trigger carries the fill itself (mask or ramp) through
        // the same variables the preview uses; only its base colour is the opaque hex, because the
        // element's own opacity already holds the alpha.
        triggerSwatch.style.opacity = String(clampTo(colour.alpha, 0.05, 1));
        // The tooltip is the accessible name, nothing more: the fill itself is already on the button.
        trigger.title = trigger.getAttribute('aria-label') ?? options.ariaLabel;
        // A gradient stop is edited in place: the chip row and the preview follow the editor, so the
        // toolbar needs only the one swatch and nothing has to re-render to keep up.
        if (isGradientValue()) {
            fillState.stopColours = fillState.stopColours.map((stop, index) =>
                index === fillState.activeStop ? hex : stop
            );
            fillPanel.syncStops();
        }
        showFillPreview(
            `rgb(${String(rgba.r)} ${String(rgba.g)} ${String(rgba.b)} / ${String(Math.round(colour.alpha * 100) / 100)})`,
            hex
        );
        // Hatch chips are drawn in `currentColor`, so they follow a live tint change.
        for (const chip of popover.querySelectorAll<HTMLElement>(
            '.color-fill-chip[data-pattern]'
        )) {
            chip.style.color = hex;
        }

        square.style.setProperty('--picker-hue', `${String(Math.round(colour.hue))}deg`);
        squareThumb.style.left = `${String(colour.saturation * 100)}%`;
        squareThumb.style.top = `${String((1 - colour.value) * 100)}%`;

        // Every track holds the OTHER channels still, so it answers "what happens if I move this?"
        // and recolours itself the moment one of those other channels changes.
        syncRow(hueRow, colour.hue, tracks.hue, thumbFor('hue', colour));
        syncRow(saturationRow, hsla.s * 100, tracks.saturation, hex);
        syncRow(lightnessRow, hsla.l * 100, tracks.lightness, hex);
        syncRow(redRow, rgba.r, tracks.red, hex);
        syncRow(greenRow, rgba.g, tracks.green, hex);
        syncRow(blueRow, rgba.b, tracks.blue, hex);
        syncRow(alphaRow, colour.alpha * 100, tracks.alpha, hex);
        // The hatch row and the angle row are not colour channels: they follow the chips.
        fillPanel.syncRows();

        // The two text forms always describe the same colour; neither is rewritten under the cursor
        // of the field being typed in.
        if (document.activeElement !== codeField) {
            codeField.value = textOf(colour, tab);
        }
        if (document.activeElement !== hexField) {
            hexField.value = hex;
        }
    }

    /**
     * One of the two text representations of the colour. Both accept any format `parseColorString`
     * reads and drive the whole picker, so a pasted `hsl(...)` works in either field.
     */
    function textField(label: string, title: string): HTMLInputElement {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'color-text';
        input.setAttribute('aria-label', label);
        input.title = title;
        input.spellcheck = false;
        input.addEventListener('input', () => {
            applyText(input);
        });
        input.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter') {
                return;
            }
            applyText(input);
            commit();
        });
        return input;
    }

    function applyText(input: HTMLInputElement): void {
        if (!didLoadColour(colour, input.value, undefined)) {
            input.classList.add('is-invalid');
            return;
        }
        input.classList.remove('is-invalid');
        afterEdit();
    }

    /**
     * The square's pointer maths: left is saturation, top is brightness (1 at the top).
     */
    function applySquarePointer(event: PointerEvent): void {
        const box = square.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) {
            return;
        }
        applySquareFraction(
            colour,
            (event.clientX - box.left) / box.width,
            (event.clientY - box.top) / box.height
        );
        paint();
        queueLive();
    }

    // --- Live edits and commits ---------------------------------------------
    function afterEdit(): void {
        paint();
        queueLive();
    }

    /**
     * One `onInput` per animation frame: a drag fires hundreds of events and every one of them
     * repaints a sheet. `onChange` still happens exactly once, on commit.
     */
    function queueLive(): void {
        if (frame !== undefined) {
            return;
        }
        frame = globalThis.requestAnimationFrame(() => {
            frame = undefined;
            options.onInput(currentHex(), options.alpha === undefined ? undefined : colour.alpha);
        });
    }

    function flushLive(): void {
        if (frame === undefined) {
            return;
        }
        globalThis.cancelAnimationFrame(frame);
        frame = undefined;
        options.onInput(currentHex(), options.alpha === undefined ? undefined : colour.alpha);
    }

    function commit(): void {
        if (!isOpen) {
            return;
        }
        flushLive();
        rememberRecent(currentHex());
        // No focus restore: this path is an `Enter` in a field, and focusing the trigger now would
        // let that same key press activate the button and immediately reopen the picker.
        close({ restoreFocus: false });
        options.onChange();
    }

    /**
     * Dismissal from an outside press. The popover closes immediately, but the app's commit — which
     * re-renders the canvas — is deferred by one task: the press that dismissed us is still being
     * handled, and replacing the canvas now would swap the label the user pressed out from under the
     * inline editor that press is about to open (the editor would anchor to a detached node).
     *
     * When the press lands on one of the app's own editable fields, no commit is made at all — the
     * editor it opens owns the next commit, and rendering now would close that editor.
     */
    function dismiss(target: EventTarget | null): void {
        if (!isOpen) {
            return;
        }
        flushLive();
        rememberRecent(currentHex());
        close();
        dismissedAt = Date.now();
        if (options.isEditableTarget?.(target) === true) {
            return;
        }
        globalThis.setTimeout(() => {
            options.onChange();
        }, 0);
    }

    // --- Fill choices --------------------------------------------------------
    /**
     * Apply a fill kind and stay open: picking a hatch is the start of dressing it, not the end. The
     * app mutates and repaints its canvas but must not commit — the popover's own close does that, so
     * exploring fills stays one undo step.
     */
    function chooseFill(value: string): void {
        const { fills } = view;
        if (fills === undefined || !isOpen) {
            return;
        }
        view.fills = { ...fills, value, chips: fills.select(value, currentHex()) ?? fills.chips };
        fillPanel.render();
        // Show the stop the editor now claims to be editing, or the next input would write the colour
        // it was holding into a gradient that never had it.
        selectStop(fillState.activeStop, false);
        paint();
    }

    /**
     * Point the colour editor at one stop and keep the app's copy of the index in step — `onInput`
     * writes whatever stop the picker says it is editing.
     */
    function selectStop(index: number, shouldNotifyApp: boolean): void {
        fillState.activeStop = index;
        fillPanel.markActiveStop(index);
        fillPanel.refreshHeading();
        if (shouldNotifyApp) {
            view.fills?.selectStop(index);
        }
        const stop = fillState.stopColours.at(index);
        if (stop !== undefined && isGradientValue()) {
            didLoadColour(colour, stop, undefined);
        }
    }

    // --- Popover lifecycle ---------------------------------------------------
    function onDocumentPointerDown(event: PointerEvent): void {
        const { target } = event;
        if (isNode(target) && (popover.contains(target) || trigger.contains(target))) {
            return;
        }
        dismiss(target);
    }

    function onDocumentKeyDown(event: KeyboardEvent): void {
        if (event.key !== 'Escape') {
            return;
        }
        event.preventDefault();
        // Consume it: the app listens for Escape on the window to clear its selection, and closing the
        // picker must not also deselect the shape the picker belongs to.
        event.stopPropagation();
        // Applies, not reverts: Escape means "get this out of the way" here, not "undo".
        commit();
    }

    function onWindowResize(): void {
        // A picker the user has dragged belongs where they put it, not where the trigger is.
        if (drag.isMoved()) {
            return;
        }
        placePopover(popover, anchorRect());
    }

    /**
    Where the popover points: the caller's anchor when it supplied one, else the trigger's rect.
    */
    function anchorRect(): ColorPickerAnchor {
        return options.anchor?.() ?? trigger.getBoundingClientRect();
    }

    function open(): void {
        if (isOpen || Date.now() - dismissedAt < DISMISS_GUARD_MS) {
            return;
        }
        isOpen = true;
        // Re-read the shape's opacity on every open: it can change behind the picker (undo, URL).
        if (options.alpha !== undefined) {
            setAlpha(colour, options.alpha.read());
        }
        presetRow.render(view.presets);
        fillPanel.render();
        // Point the editor at the stop it last edited: a gradient reopens where it was left, and the
        // app's copy of the stop index is refreshed before any input can arrive.
        selectStop(fillState.activeStop, true);
        paint();
        popover.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        document.body.append(popover);
        placePopover(popover, anchorRect());
        document.addEventListener('pointerdown', onDocumentPointerDown, { capture: true });
        document.addEventListener('keydown', onDocumentKeyDown);
        window.addEventListener('resize', onWindowResize);
        drag.reset();
        // No input is focused: focusing the hex field on every open fought tab navigation, and the
        // dialog itself takes focus so Escape/typing keeps a sensible starting point.
        popover.focus({ preventScroll: true });
    }

    /**
     * Close the popover. `restoreFocus` puts focus back on the trigger — right for a pointer press or
     * `Escape`, wrong for `Enter`: focusing the button there would let the same key press activate it
     * and immediately reopen the picker.
     */
    function close(closeOptions?: { readonly restoreFocus?: boolean }): void {
        if (!isOpen) {
            return;
        }
        isOpen = false;
        popover.hidden = true;
        // Removed rather than left hidden: only one picker is ever open, so one popover in the
        // document keeps locators unambiguous and leaves nothing behind for closed pickers.
        popover.remove();
        trigger.setAttribute('aria-expanded', 'false');
        document.removeEventListener('pointerdown', onDocumentPointerDown, true);
        document.removeEventListener('keydown', onDocumentKeyDown);
        window.removeEventListener('resize', onWindowResize);
        if (closeOptions?.restoreFocus === false) {
            return;
        }
        // A pyramid repaint may have replaced the trigger; only restore focus to a live node. Never
        // scroll: closing a popover the user opened while scrolled down must not jump the page.
        if (trigger.isConnected) {
            trigger.focus({ preventScroll: true });
        }
    }

    /**
     * Show one model's controls. The hue row is shared by HSL and HSV, so it is *moved* into the
     * visible panel instead of existing twice under the same accessible name.
     */
    function applyTab(next: ColorModelTab): void {
        tab = next;
        for (const [id, button] of tabButtons) {
            const isActive = id === next;
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-selected', String(isActive));
        }
        hslPanel.hidden = next !== 'hsl';
        rgbPanel.hidden = next !== 'rgb';
        hsvPanel.hidden = next !== 'hsv';
        if (next === 'hsv') {
            hsvPanel.append(hueRow.element);
        } else {
            hslPanel.prepend(hueRow.element);
        }
        // The code field shows the active model, so switching tabs rewrites it.
        paint();
    }

    // --- Square dragging ----------------------------------------------------
    square.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) {
            return;
        }
        square.setPointerCapture(event.pointerId);
        applySquarePointer(event);
    });
    square.addEventListener('pointermove', (event) => {
        if (!square.hasPointerCapture(event.pointerId)) {
            return;
        }
        applySquarePointer(event);
    });
    square.addEventListener('pointerup', (event) => {
        if (!square.hasPointerCapture(event.pointerId)) {
            return;
        }
        square.releasePointerCapture(event.pointerId);
        // Released, not committed: dragging the square must not dismiss the popover either.
    });

    trigger.addEventListener('click', () => {
        if (isOpen) {
            commit();
            return;
        }
        open();
    });

    // --- Initial state ------------------------------------------------------
    didLoadColour(colour, options.value, options.alpha?.read());
    applyTab(tab);
    paint();

    return {
        element: trigger,
        isOpen: () => isOpen,
        open,
        setValue(hex: string, alpha?: number): void {
            // A drag in progress wins: a sync must never move the colour under the user.
            if (isOpen) {
                return;
            }
            didLoadColour(colour, hex, alpha);
            paint();
        },
        setPresets(next: readonly PresetSwatch[]): void {
            view.presets = next;
            if (isOpen) {
                presetRow.render(next);
            }
        },
        setFills(next: ColorPickerFills | undefined): void {
            view.fills = next;
            if (isOpen) {
                fillPanel.render();
            }
        },
        close,
        destroy(): void {
            close({ restoreFocus: false });
            trigger.remove();
        },
    };
}
