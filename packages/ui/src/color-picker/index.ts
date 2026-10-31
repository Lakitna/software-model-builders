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
 * Structure (2026-10-30 redesign): this file is the *assembly* — it owns the lifecycle and the
 * state object and slots the pieces together. Everything with a rule of its own lives beside it:
 *  - `dom.ts`      — every element the popover is made of (no state, no behaviour)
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

import { syncRow, thumbFor, trackStrings } from './channels';
import { type PickerChannelId, createPickerDom, paintFillSwatch } from './dom';
import { type FillPanel, type FillPanelState, createFillPanel, hatchChipFor } from './fills-panel';
import {
    type ColorModel,
    type ColorModelTab,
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
import { rememberRecent } from './presets';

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

function isNode(target: EventTarget | null): target is Node {
    return target instanceof Node;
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

    const {
        trigger,
        triggerSwatch,
        popover,
        head,
        dragHandle,
        previewSwatch,
        codeField,
        hexField,
        square,
        squareThumb,
        hueRow,
        redRow,
        greenRow,
        blueRow,
        saturationRow,
        lightnessRow,
        alphaRow,
        tabButtons,
        hslPanel,
        rgbPanel,
        hsvPanel,
        editorHeading,
        editor,
        presetRow,
    } = createPickerDom({
        ariaLabel: options.ariaLabel,
        alphaBounds:
            options.alpha === undefined
                ? undefined
                : { min: options.alpha.min, max: options.alpha.max },
        tab,
        onTabPicked: (next) => {
            applyTab(next);
            storeTab(next);
        },
        onChannel: (id, value) => {
            applyChannel(id, value);
        },
        onText: (input) => {
            applyText(input);
        },
        onCommit: () => {
            commit();
        },
        onPreset: (picked) => {
            didLoadColour(colour, picked, undefined);
            afterEdit();
            // Deliberately no commit: a preset is a starting point, not a decision.
        },
    });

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

    // The fill panel's three pieces sit between the preview and the colour editor.
    editor.before(fillPanel.tabs, fillPanel.patternPanel, fillPanel.gradientPanel);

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
     * Apply one channel row's value to the colour model. The rows live in `dom.ts`, which reports
     * only *which* channel moved; the transition itself belongs here, with the rest of the model
     * access, so a row can never write the state directly.
     */
    function applyChannel(id: PickerChannelId, value: number): void {
        channelAppliers[id](value);
    }

    /**
     * What each row writes. One entry per channel id, so a new row cannot be added without saying
     * what it edits.
     */
    const channelAppliers: Record<PickerChannelId, (value: number) => void> = {
        hue(value) {
            colour.hue = value;
            afterEdit();
        },
        red(value) {
            editedRgb({ r: value });
        },
        green(value) {
            editedRgb({ g: value });
        },
        blue(value) {
            editedRgb({ b: value });
        },
        saturation(value) {
            editedHsl({ s: value / 100 });
        },
        lightness(value) {
            editedHsl({ l: value / 100 });
        },
        alpha(value) {
            setAlpha(colour, value / 100);
            afterEdit();
        },
    };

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
