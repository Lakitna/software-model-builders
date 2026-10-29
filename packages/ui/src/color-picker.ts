/**
 * The builders' colour picker: a swatch trigger, a themed popover, RGBA and HSLA entry, and the
 * active style's preset colours.
 *
 * Why it exists: the native `<input type="color">` has no alpha channel in any engine, cannot show
 * `hsla()` input, cannot show our swatches, and renders a popup the OS owns — the one piece of the UI
 * that cannot be themed or tested. This replaces every use of it, and is also the app's *only*
 * opacity control: the alpha row writes the shape's opacity (see `agent_memory/chrome-ui.md`).
 *
 * Boundaries: no app knowledge and no style data. The app supplies a seed colour, an optional alpha
 * source, the preset swatches and three callbacks; the picker supplies DOM and behaviour. All colour
 * maths lives in `@repo/styles` (`color.ts`), so this module holds only DOM.
 *
 * Two contract points that exist for the pyramid's benefit:
 *  - the popover is appended to `document.body`, never inside the toolbar, because the pyramid
 *    rebuilds its toolbar with `textContent = ''` and would otherwise delete an open popover;
 *  - `setValue` is ignored while the popover is open, so a background sync cannot fight a drag.
 *
 * The saturation/value square is pointer-only by design — every value it sets is also reachable from
 * a labelled slider or a numeric field, which is the keyboard and screen-reader path.
 */

import {
    type FillChip,
    type FillChipGroups,
    type Hsla,
    type PresetSwatch,
    type Rgba,
    formatHsl,
    formatRgb,
    hslToRgb,
    hsvToRgb,
    parseColorString,
    rgbToHsl,
    rgbToHsv,
    toHex,
} from '@repo/styles';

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
Where the popover points. The trigger supplies its own rect; the graph's legend swatch supplies the
swatch's, because a swatch *is* the curve's colour control.
*/
export interface ColorPickerAnchor {
    readonly left: number;
    readonly top: number;
    readonly bottom: number;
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

/**
The picker's own state. Hue is sticky: a grey has no hue, but dragging through grey must not snap the
square back to red, so hue only changes when the colour actually carries one.
*/
interface ColorModel {
    hue: number;
    saturation: number;
    value: number;
    alpha: number;
}

/**
How the colour is being edited: three models, one visible at a time, in the order they are offered.
`hsv` is the 2D square plus its hue track; `rgb` and `hsl` are the channel sliders. HSV leads
because the square is the fastest way to find a colour, and the choice is remembered across visits.
*/
const MODEL_TABS = ['hsv', 'rgb', 'hsl'] as const;
type ColorModelTab = (typeof MODEL_TABS)[number];
const DEFAULT_MODEL_TAB: ColorModelTab = 'hsv';
/**
Chrome preference, not model data: it never touches the URL. One key for every picker on the page.
*/
const MODEL_STORAGE_KEY = 'model-builders:color-model';

/**
Kinds of fill the picker can offer. `colour` is the custom-colour tab; the other two come from the
style, so they only exist when the app supplies fill data.
*/
const FILL_TABS = ['color', 'pattern', 'gradient'] as const;
type FillTab = (typeof FILL_TABS)[number];
const FILL_TAB_LABELS: Record<FillTab, string> = {
    color: 'Colour',
    pattern: 'Pattern',
    gradient: 'Gradient',
};

/**
What the shared editor below the tabs is editing — the heading that makes it obvious that the
channels tint a hatch rather than the shape behind it.
*/
const FILL_TAB_HEADINGS: Record<FillTab, string> = {
    color: 'Colour',
    pattern: 'Pattern colour',
    gradient: 'Gradient colour',
};

function readStoredTab(): ColorModelTab {
    try {
        const stored = globalThis.localStorage.getItem(MODEL_STORAGE_KEY);
        return MODEL_TABS.find((tab) => tab === stored) ?? DEFAULT_MODEL_TAB;
    } catch {
        return DEFAULT_MODEL_TAB;
    }
}

function storeTab(tab: ColorModelTab): void {
    try {
        globalThis.localStorage.setItem(MODEL_STORAGE_KEY, tab);
    } catch {
        // Best effort: storage can be disabled (private mode), and a tab preference is not worth
        // failing an interaction over.
    }
}

const RECENT_LIMIT = 8;
const VIEWPORT_MARGIN = 8;
const TRIGGER_GAP = 6;
const FULL_TURN = 360;
const MAX_BYTE = 255;
/**
How long after a dismissing pointerdown the picker refuses to reopen. The gesture that closes it can
ask for it again a few events later (pointerdown → click), which would look like nothing happened.
*/
const DISMISS_GUARD_MS = 350;

const SVG_NS = 'http://www.w3.org/2000/svg';
/**
The 2×3 dot grip the shift-left/right legend draws as its curve-reorder handle. The picker's drag
handle reuses it verbatim so "grab the dots" means the same thing in both places.
*/
const GRIP_COLUMNS = [5, 13];
const GRIP_ROWS = [5, 9, 13];
const GRIP_DOT_RADIUS = '1.6';

/**
The hue track never changes: every position on it is a pure hue anyway. The other tracks are
recomputed in `paint()` because they depend on the rest of the colour.
*/
const HUE_TRACK =
    'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)';

/**
Session-only "recently used" colours, shared by every picker on the page (one list is what a person
means by "recent"). Never persisted: REQ-02's "theme is the only stored chrome" claim stays true.
*/
const recentColours: string[] = [];

function clampTo(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function isNode(target: EventTarget | null): target is Node {
    return target instanceof Node;
}

/**
A labelled `<input type="number">`. Number inputs are deliberate: the browser owns ArrowUp/ArrowDown
stepping, the spinner is a discoverable nudge, and Playwright can `fill()` them. `Enter` confirms,
exactly as it does in the app's inline editors — with no Done button it is the keyboard commit.
*/
function numberField(
    label: string,
    range: { readonly min: number; readonly max: number; readonly step: number },
    onValue: (value: number) => void,
    onCommit?: () => void
): HTMLInputElement {
    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'color-field';
    input.setAttribute('aria-label', label);
    input.title = label;
    input.min = String(range.min);
    input.max = String(range.max);
    input.step = String(range.step);
    input.addEventListener('input', () => {
        const value = Number(input.value);
        if (input.value !== '' && Number.isFinite(value)) {
            onValue(clampTo(value, range.min, range.max));
        }
    });
    input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            onCommit?.();
        }
    });
    return input;
}

/**
A labelled slider. `onValue` fires while dragging and nowhere else: a slider never commits, because
closing the popover is what commits (Done, outside press, Escape). Committing on `change` made every
drag dismiss the popover mid-interaction.
*/
function slider(
    label: string,
    range: { readonly min: number; readonly max: number; readonly step: number },
    className: string,
    onValue: (value: number) => void
): HTMLInputElement {
    const input = document.createElement('input');
    input.type = 'range';
    input.className = className;
    input.setAttribute('aria-label', label);
    input.title = label;
    input.min = String(range.min);
    input.max = String(range.max);
    input.step = String(range.step);
    input.addEventListener('input', () => {
        onValue(Number(input.value));
    });
    return input;
}

/**
A channel as a whole percentage, for CSS track strings and field values.
*/
function percent(fraction: number): string {
    return String(Math.round(clampTo(fraction, 0, 1) * 100));
}

interface ChannelSpec {
    /**
    Visible label in the row's first column — short, because the popover is 260px wide.
    */
    readonly label: string;
    /**
    Accessible name. The slider is `${name}` and the exact-value field is `${name} value`, so no two
    controls share a name.
    */
    readonly name: string;
    readonly min: number;
    readonly max: number;
    readonly step: number;
    /**
    Unit shown after the number (`°`, `%`) or `''`.
    */
    readonly unit: string;
}

interface ChannelRow {
    readonly element: HTMLDivElement;
    readonly slider: HTMLInputElement;
    readonly field: HTMLInputElement;
}

/**
One channel: label · live-gradient track · exact value · unit.
 *
 * The track is not fixed in CSS. `paint()` writes it as a `--track` gradient that holds every *other*
 * channel still, so dragging hue visibly recolours the saturation and lightness tracks — the slider
 * answers "what happens if I move this?" before it is moved. The thumb is filled with the colour the
 * shape currently has, so the row also reads as a swatch.
*/
function createChannelRow(
    spec: ChannelSpec,
    onValue: (value: number) => void,
    onCommit: () => void
): ChannelRow {
    const element = document.createElement('div');
    element.className = 'color-channel';
    const label = document.createElement('span');
    label.className = 'color-channel-label';
    label.textContent = spec.label;
    const range = { min: spec.min, max: spec.max, step: spec.step };
    const sliderInput = slider(spec.name, range, 'color-channel-slider', onValue);
    const field = numberField(`${spec.name} value`, range, onValue, onCommit);
    field.inputMode = 'decimal';
    const unit = document.createElement('span');
    unit.className = 'color-channel-unit';
    unit.textContent = spec.unit;
    element.append(label, sliderInput, field, unit);
    return { element, slider: sliderInput, field };
}

/**
Anchor a fixed popover under its trigger, flipping above when there is no room below and clamping
inside the viewport horizontally. `fixed` means no scroll arithmetic is needed at all.
*/
function placePopover(popover: HTMLElement, anchor: ColorPickerAnchor): void {
    const size = popover.getBoundingClientRect();
    const maxLeft = Math.max(VIEWPORT_MARGIN, globalThis.innerWidth - size.width - VIEWPORT_MARGIN);
    const isRoomBelow =
        anchor.bottom + TRIGGER_GAP + size.height <= globalThis.innerHeight - VIEWPORT_MARGIN;
    const below = anchor.bottom + TRIGGER_GAP;
    const above = anchor.top - size.height - TRIGGER_GAP;
    const top = isRoomBelow || above < VIEWPORT_MARGIN ? below : above;
    const maxTop = Math.max(
        VIEWPORT_MARGIN,
        globalThis.innerHeight - size.height - VIEWPORT_MARGIN
    );
    popover.style.left = `${String(Math.round(clampTo(anchor.left, VIEWPORT_MARGIN, maxLeft)))}px`;
    popover.style.top = `${String(Math.round(clampTo(top, VIEWPORT_MARGIN, maxTop)))}px`;
}

export function createColorPicker(options: ColorPickerOptions): ColorPicker {
    const model: ColorModel = { hue: 0, saturation: 0, value: 0, alpha: 1 };
    let isOpen = false;
    let frame: number | undefined;
    /**
    The model being edited. Read from storage once per picker, so the last choice sticks for every
    picker on the page and for the next visit.
    */
    let activeTab: ColorModelTab = readStoredTab();
    /**
    Which kind of fill the tabs are showing. The preview follows it, so the Pattern tab always shows
    a hatch even when the shape is currently solid.
    */
    let activeFillTab: FillTab = 'color';
    /**
    Which gradient stop the colour editor points at. A gradient is authored in here — one toolbar
    swatch for the shape, not one per stop — so the picker owns "the stop being edited" and tells the
    app through `fills.selectStop`, which is what `onInput` writes to.
    */
    let activeStop = 0;
    /**
    The gradient's stop colours as the picker shows them: seeded from the app's chips on every sync,
    then updated in place while the user edits, so the stops row and the preview never lag a drag.
    */
    let stopColours: readonly string[] = [];
    const stopButtons: HTMLButtonElement[] = [];
    /**
    The picker can be dragged away from its trigger. Once it has been, it stays where the user put it
    (a resize no longer re-anchors it) until it is reopened.
    */
    let isMoved = false;
    let dragOffset: { readonly x: number; readonly y: number } | undefined;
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

    const presetsRow = document.createElement('div');
    presetsRow.className = 'color-presets';
    presetsRow.setAttribute('role', 'group');
    presetsRow.setAttribute('aria-label', 'Preset colours');

    const recentLabel = document.createElement('span');
    recentLabel.className = 'color-recent-label';
    recentLabel.textContent = 'Recently used';
    const recentsRow = document.createElement('div');
    recentsRow.className = 'color-presets';
    recentsRow.setAttribute('role', 'group');
    recentsRow.setAttribute('aria-label', 'Recently used');
    const recentsWrap = document.createElement('div');
    recentsWrap.className = 'color-recents';
    recentsWrap.hidden = true;
    recentsWrap.append(recentLabel, recentsRow);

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
        { label: 'Hue', name: 'Hue', min: 0, max: FULL_TURN, step: 1, unit: '°' },
        (value) => {
            model.hue = value;
            afterEdit();
        },
        commit
    );
    const redRow = createChannelRow(
        { label: 'Red', name: 'Red', min: 0, max: MAX_BYTE, step: 1, unit: '' },
        (value) => {
            applyRgb({ r: value });
        },
        commit
    );
    const greenRow = createChannelRow(
        { label: 'Green', name: 'Green', min: 0, max: MAX_BYTE, step: 1, unit: '' },
        (value) => {
            applyRgb({ g: value });
        },
        commit
    );
    const blueRow = createChannelRow(
        { label: 'Blue', name: 'Blue', min: 0, max: MAX_BYTE, step: 1, unit: '' },
        (value) => {
            applyRgb({ b: value });
        },
        commit
    );
    const saturationRow = createChannelRow(
        { label: 'Sat', name: 'Saturation', min: 0, max: 100, step: 1, unit: '%' },
        (value) => {
            applyHsl({ s: value / 100 });
        },
        commit
    );
    const lightnessRow = createChannelRow(
        { label: 'Light', name: 'Lightness', min: 0, max: 100, step: 1, unit: '%' },
        (value) => {
            applyHsl({ l: value / 100 });
        },
        commit
    );
    const alphaRow = createChannelRow(
        {
            label: 'Alpha',
            name: 'Alpha',
            min: Math.round((options.alpha?.min ?? 0.05) * 100),
            max: Math.round((options.alpha?.max ?? 1) * 100),
            step: 1,
            unit: '%',
        },
        (value) => {
            model.alpha = value / 100;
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
    for (const tab of MODEL_TABS) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('role', 'tab');
        button.textContent = tab.toUpperCase();
        button.setAttribute('aria-selected', String(tab === activeTab));
        button.addEventListener('click', () => {
            applyTab(tab);
            storeTab(tab);
        });
        tabButtons.set(tab, button);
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
    editor.append(editorHeading, presetsRow, recentsWrap, tabs, channels);

    // Fill-kind tabs. They exist only when the app supplies fill data, so a colour-only picker has no
    // dead controls; the alpha row travels into whichever panel is showing.
    const fillTabs = document.createElement('div');
    fillTabs.className = 'color-tabs color-fill-tabs';
    fillTabs.setAttribute('role', 'tablist');
    fillTabs.hidden = true;
    const fillTabButtons = new Map<FillTab, HTMLButtonElement>();
    for (const fillTab of FILL_TABS) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-selected', 'false');
        button.textContent = FILL_TAB_LABELS[fillTab];
        button.addEventListener('click', () => {
            chooseFillTab(fillTab);
        });
        fillTabButtons.set(fillTab, button);
        fillTabs.append(button);
    }

    const patternChips = document.createElement('div');
    patternChips.className = 'color-fill-chips';
    patternChips.setAttribute('role', 'group');
    patternChips.setAttribute('aria-label', 'Patterns');
    // How dense the hatch is, as a percentage of the style's own tile. It sits in the Pattern panel
    // rather than in the shared channel group because it only means anything for a hatch.
    const patternScaleRow = createChannelRow(
        { label: 'Scale', name: 'Pattern scale', min: 50, max: 300, step: 1, unit: '%' },
        (value) => {
            applyPatternScale(value / 100);
        },
        commit
    );
    // Not a colour: no gradient track, no alpha checkerboard, a neutral thumb. Marked here rather
    // than by a class on the row so the styling stays one attribute wide.
    patternScaleRow.slider.dataset.flat = '';
    const patternPanel = document.createElement('div');
    patternPanel.className = 'color-fill-panel';
    patternPanel.setAttribute('role', 'tabpanel');
    patternPanel.hidden = true;
    patternPanel.append(patternChips, patternScaleRow.element);

    const gradientChips = document.createElement('div');
    gradientChips.className = 'color-fill-chips';
    gradientChips.setAttribute('role', 'group');
    gradientChips.setAttribute('aria-label', 'Gradients');
    // The stops of the gradient being edited. Selecting one points the shared colour editor at it, so
    // a gradient is authored here rather than through one toolbar swatch per stop.
    const gradientStops = document.createElement('div');
    gradientStops.className = 'color-fill-chips';
    gradientStops.setAttribute('role', 'group');
    gradientStops.setAttribute('aria-label', 'Gradient stops');
    // Stop actions and the direction row: the whole gradient is authored in this panel, so the toolbar
    // keeps one swatch and the popover needs no companion control.
    const stopActions = document.createElement('div');
    stopActions.className = 'color-fill-chips';
    stopActions.setAttribute('role', 'group');
    stopActions.setAttribute('aria-label', 'Gradient stop actions');
    const stopAdd = fillAction('＋ Add stop', 'Add a stop after the selected one', () => {
        applyGradientAction(
            (gradient) => gradient.addStop(),
            () => activeStop + 1
        );
    });
    const stopRemove = fillAction('－ Remove stop', 'Remove the selected stop', () => {
        applyGradientAction(
            (gradient) => gradient.removeStop(),
            () => activeStop
        );
    });
    stopActions.append(stopAdd, stopRemove);
    const gradientAngleRow = createChannelRow(
        { label: 'Angle', name: 'Gradient angle', min: 0, max: 360, step: 1, unit: '°' },
        (value) => {
            applyGradientAction(
                (gradient) => gradient.setAngle(value),
                () => activeStop
            );
        },
        commit
    );
    // Not a colour either: a plain track with a neutral thumb, like the hatch density.
    gradientAngleRow.slider.dataset.flat = '';
    const gradientPanel = document.createElement('div');
    gradientPanel.className = 'color-fill-panel';
    gradientPanel.setAttribute('role', 'tabpanel');
    gradientPanel.hidden = true;
    gradientPanel.append(gradientChips, gradientStops, stopActions, gradientAngleRow.element);

    const defaultButton = document.createElement('button');
    defaultButton.type = 'button';
    defaultButton.className = 'color-fill-default';
    defaultButton.textContent = 'Use style default';
    defaultButton.hidden = true;
    // Sits in the header row, left of the handle, so the whole strip is one control line.
    head.prepend(defaultButton);
    defaultButton.addEventListener('click', () => {
        const { fills } = view;
        if (fills !== undefined) {
            chooseFill(fills.chips.styleDefault.value);
        }
    });

    popover.append(head, preview, fillTabs, patternPanel, gradientPanel, editor);

    // --- Model ↔ DOM --------------------------------------------------------
    function currentRgba(): Rgba {
        return hsvToRgb({
            h: model.hue,
            s: model.saturation,
            v: model.value,
            a: model.alpha,
        });
    }

    function currentHex(): string {
        return toHex(currentRgba());
    }

    function currentHsl(): Hsla {
        return rgbToHsl(currentRgba());
    }

    function loadColour(input: string, alpha: number | undefined): void {
        const parsed = parseColorString(input);
        if (parsed === undefined) {
            return;
        }
        const hsv = rgbToHsv(parsed);
        // A grey carries no hue; keeping the previous one stops the square jumping on every grey.
        if (hsv.s > 0 && hsv.v > 0) {
            model.hue = hsv.h;
        }
        model.saturation = hsv.s;
        model.value = hsv.v;
        if (alpha !== undefined) {
            model.alpha = clampTo(alpha, 0, 1);
        }
    }

    /**
     * Sync one numeric field, unless the user is typing in it — assigning `value` mid-edit would
     * move the caret and make multi-digit entry impossible.
     */
    function syncField(input: HTMLInputElement, value: number): void {
        if (document.activeElement === input) {
            return;
        }
        input.value = String(Math.round(value));
    }

    /**
     * Keep one channel row in step with the model: slider position, exact value, and the two
     * gradients that make the row self-explanatory — the track is "what moving this does", the thumb
     * is the colour the shape currently has. The slider the user is dragging is never written to.
     */
    function syncRow(row: ChannelRow, value: number, track: string, thumb = currentHex()): void {
        if (document.activeElement !== row.slider) {
            row.slider.value = String(Math.round(value));
        }
        syncField(row.field, value);
        row.slider.style.setProperty('--track', track);
        row.slider.style.setProperty('--thumb-color', thumb);
    }

    function paint(): void {
        const rgba = currentRgba();
        const hsla = currentHsl();
        const hex = toHex(rgba);
        const red = String(rgba.r);
        const green = String(rgba.g);
        const blue = String(rgba.b);
        const hue = `${String(Math.round(model.hue))}deg`;
        const saturation = percent(hsla.s);
        const lightness = percent(hsla.l);

        // Trigger and preview show the colour at its real alpha, so translucency is visible here
        // before it reaches the canvas. The trigger carries the fill itself (mask or ramp) through
        // the same variables the preview uses; only its base colour is the opaque hex, because the
        // element's own opacity already holds the alpha.
        triggerSwatch.style.opacity = String(clampTo(model.alpha, 0.05, 1));
        // The tooltip is the accessible name, nothing more: the fill itself is already on the button.
        trigger.title = trigger.getAttribute('aria-label') ?? options.ariaLabel;
        // The image layer carries gradients; a plain colour is ignored there and the colour shows.
        // A hatch adds a mask, so the swatch is the same tile the shape paints — and it follows the
        // active tab, so the Pattern tab never shows a solid block.
        // A gradient stop is edited in place: the chip row and the preview follow the editor, so the
        // toolbar needs only the one swatch and nothing has to re-render to keep up.
        if (isGradientValue()) {
            stopColours = stopColours.map((colour, index) => (index === activeStop ? hex : colour));
            syncStopChips();
        }
        showFillPreview(
            `rgb(${red} ${green} ${blue} / ${String(Math.round(model.alpha * 100) / 100)})`,
            hex
        );
        // Hatch chips are drawn in `currentColor`, so they follow a live tint change.
        for (const chip of popover.querySelectorAll<HTMLElement>(
            '.color-fill-chip[data-pattern]'
        )) {
            chip.style.color = hex;
        }

        square.style.setProperty('--picker-hue', hue);
        squareThumb.style.left = `${String(model.saturation * 100)}%`;
        squareThumb.style.top = `${String((1 - model.value) * 100)}%`;

        // Every track holds the OTHER channels still, so it answers "what happens if I move this?"
        // and recolours itself the moment one of those other channels changes. The thumb is the
        // colour at its own position (the pure hue on the hue row, the shape's colour elsewhere).
        syncRow(hueRow, model.hue, HUE_TRACK, `hsl(${hue} 100% 50%)`);
        syncRow(
            saturationRow,
            hsla.s * 100,
            `linear-gradient(to right, hsl(${hue} 0% ${lightness}%), hsl(${hue} 100% ${lightness}%))`
        );
        syncRow(
            lightnessRow,
            hsla.l * 100,
            `linear-gradient(to right, #000, hsl(${hue} ${saturation}% 50%), #fff)`
        );
        syncRow(
            redRow,
            rgba.r,
            `linear-gradient(to right, rgb(0 ${green} ${blue}), rgb(${String(MAX_BYTE)} ${green} ${blue}))`
        );
        syncRow(
            greenRow,
            rgba.g,
            `linear-gradient(to right, rgb(${red} 0 ${blue}), rgb(${red} ${String(MAX_BYTE)} ${blue}))`
        );
        syncRow(
            blueRow,
            rgba.b,
            `linear-gradient(to right, rgb(${red} ${green} 0), rgb(${red} ${green} ${String(MAX_BYTE)}))`
        );
        syncRow(
            alphaRow,
            model.alpha * 100,
            `linear-gradient(to right, rgb(${red} ${green} ${blue} / 0), rgb(${red} ${green} ${blue}))`
        );
        // The hatch row and the angle row are not colour channels, so they follow the chips with a
        // flat track and a neutral thumb: a fill change can reset either while the popover is open.
        if (view.fills !== undefined) {
            syncRow(
                patternScaleRow,
                view.fills.chips.patternScale * 100,
                'none',
                'var(--text-muted)'
            );
            syncRow(gradientAngleRow, view.fills.chips.gradientAngle, 'none', 'var(--text-muted)');
        }

        // The two text forms always describe the same colour; neither is rewritten under the cursor
        // of the field being typed in.
        if (document.activeElement !== codeField) {
            codeField.value =
                activeTab === 'hsl' ? formatHsl({ ...hsla, a: model.alpha }) : formatRgb(rgba);
        }
        if (document.activeElement !== hexField) {
            hexField.value = hex;
        }
    }

    function applyRgb(patch: Partial<Rgba>): void {
        const next = { ...currentRgba(), ...patch, a: model.alpha };
        const hsv = rgbToHsv(next);
        if (hsv.s > 0 && hsv.v > 0) {
            model.hue = hsv.h;
        }
        model.saturation = hsv.s;
        model.value = hsv.v;
        afterEdit();
    }

    function applyHsl(patch: Partial<Hsla>): void {
        const next = { ...currentHsl(), ...patch, a: model.alpha };
        const rgb = hslToRgb(next);
        model.hue = next.h;
        const hsv = rgbToHsv(rgb);
        model.saturation = hsv.s;
        model.value = hsv.v;
        afterEdit();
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
        const parsed = parseColorString(input.value);
        if (parsed === undefined) {
            input.classList.add('is-invalid');
            return;
        }
        input.classList.remove('is-invalid');
        loadColour(input.value, undefined);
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
        model.saturation = clampTo((event.clientX - box.left) / box.width, 0, 1);
        model.value = clampTo(1 - (event.clientY - box.top) / box.height, 0, 1);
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
            options.onInput(currentHex(), options.alpha === undefined ? undefined : model.alpha);
        });
    }

    function flushLive(): void {
        if (frame === undefined) {
            return;
        }
        globalThis.cancelAnimationFrame(frame);
        frame = undefined;
        options.onInput(currentHex(), options.alpha === undefined ? undefined : model.alpha);
    }

    function remember(): void {
        const hex = currentHex();
        const index = recentColours.indexOf(hex);
        if (index !== -1) {
            recentColours.splice(index, 1);
        }
        recentColours.unshift(hex);
        recentColours.splice(RECENT_LIMIT);
    }

    function commit(): void {
        if (!isOpen) {
            return;
        }
        flushLive();
        remember();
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
        remember();
        close();
        dismissedAt = Date.now();
        if (options.isEditableTarget?.(target) === true) {
            return;
        }
        globalThis.setTimeout(() => {
            options.onChange();
        }, 0);
    }

    // --- Presets ------------------------------------------------------------
    function swatchButton(color: string, label: string): HTMLButtonElement {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'color-preset';
        button.style.backgroundColor = color;
        button.title = label;
        button.setAttribute('aria-label', label);
        button.addEventListener('click', () => {
            loadColour(color, undefined);
            afterEdit();
            // Deliberately no commit: a preset is a starting point, not a decision. The popover
            // stays open so the colour can be explored from there.
        });
        return button;
    }

    function renderPresets(): void {
        presetsRow.textContent = '';
        for (const preset of view.presets) {
            presetsRow.append(swatchButton(preset.color, preset.label));
        }
        presetsRow.hidden = view.presets.length === 0;

        recentsRow.textContent = '';
        for (const color of recentColours) {
            recentsRow.append(swatchButton(color, `Recently used ${color}`));
        }
        recentsWrap.hidden = recentColours.length === 0;
    }

    // --- Fill kinds ---------------------------------------------------------
    function firstFillTab(fills: ColorPickerFills): FillTab {
        if (fills.value.startsWith('pat:')) {
            return 'pattern';
        }
        if (fills.value.startsWith('grad:')) {
            return 'gradient';
        }
        // "Style default" carries no prefix, so follow what the style itself paints: a pattern style
        // opens on Pattern even before anything has been picked. The tabs are a view until then.
        return fills.value === fills.chips.styleDefault.value ? fills.chips.defaultKind : 'color';
    }

    /**
     * Show one fill kind. The alpha row moves into the visible panel rather than being duplicated, so
     * every channel row keeps the rows' 2px spacing and there is only ever one opacity control.
     */
    function applyFillTab(tab: FillTab): void {
        activeFillTab = tab;
        for (const [id, button] of fillTabButtons) {
            const isActive = id === tab;
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-selected', String(isActive));
        }
        patternPanel.hidden = tab !== 'pattern';
        gradientPanel.hidden = tab !== 'gradient';
        updateHeading();
        // Alpha keeps its place on every tab: one opacity control, always in the same spot.
        channels.append(alphaRow.element, alphaNote);
    }

    /**
     * A tab click is a promise: moving to Pattern always leaves a hatch applied, Colour a solid fill,
     * Gradient a gradient. Otherwise the tab would show no active chip and the canvas would not match.
     */
    /**
     * A tab click is a promise: moving to Pattern always leaves a hatch applied, Colour a solid fill,
     * Gradient a gradient. Otherwise the tab would show no active chip and the canvas would not match.
     */
    function chooseFillTab(tab: FillTab): void {
        applyFillTab(tab);
        const { fills } = view;
        if (fills === undefined) {
            return;
        }
        // Already that kind? Nothing to apply — the tab is just a view.
        let prefix = '';
        if (tab === 'pattern') {
            prefix = 'pat:';
        } else if (tab === 'gradient') {
            prefix = 'grad:';
        }
        const isAlready =
            prefix === ''
                ? fills.value === fills.chips.color.value
                : fills.value.startsWith(prefix);
        const next = isAlready ? undefined : fillForTab(tab, fills);
        if (next !== undefined) {
            chooseFill(next);
            return;
        }
        // Already that kind, so this is only a view change — but the editor follows it: on Gradient
        // it edits the selected stop rather than the shape's colour.
        if (tab !== 'gradient') {
            return;
        }
        selectStop(activeStop, false);
        paint();
    }

    /**
    The fill a tab stands for: its own kind's entry, skipping `none` for patterns so a tab click
    always leaves something visible on the canvas.
    */
    function fillForTab(tab: FillTab, fills: ColorPickerFills): string | undefined {
        if (tab === 'gradient') {
            return fills.chips.gradients.at(0)?.value;
        }
        if (tab !== 'pattern') {
            return fills.chips.color.value;
        }
        // Picking Pattern on a style-default shape keeps the hatch the style already paints, so the
        // tab changes nothing on screen. Only a style with no hatch of its own needs a guess.
        const { defaultPattern } = fills.chips;
        const styleHatch = defaultPattern === undefined ? undefined : `pat:${defaultPattern}`;
        return (
            fills.chips.patterns.find((chip) => chip.value === styleHatch)?.value ??
            fills.chips.patterns.at(0)?.value
        );
    }

    /**
    What the shared editor edits, named for the tab: the hatch's ink on Pattern, one specific stop on
    Gradient. The Colour tab has no heading at all (see `applyFillTab`).
    */
    function headingFor(tab: FillTab): string {
        const stop = view.fills?.chips.gradientStops.at(activeStop)?.label;
        return tab === 'gradient' ? (stop ?? FILL_TAB_HEADINGS.gradient) : FILL_TAB_HEADINGS[tab];
    }

    function isGradientValue(): boolean {
        return view.fills?.value.startsWith('grad:') ?? false;
    }

    /**
    Name what the editor is editing. Called on a tab switch and on a stop pick, so the Gradient tab
    always says which stop the channels belong to.
    */
    function updateHeading(): void {
        editorHeading.textContent = headingFor(activeFillTab);
        // The Colour tab is just the editor: the tab already says "Colour", so a heading there only
        // repeats it. Pattern and Gradient name what is actually being edited.
        editorHeading.hidden = view.fills === undefined || activeFillTab === 'color';
    }

    /**
     * Point the colour editor at one stop and keep the app's copy of the index in step — `onInput`
     * writes whatever stop the picker says it is editing.
     */
    function selectStop(index: number, shouldNotifyApp: boolean): void {
        activeStop = index;
        for (const [position, button] of stopButtons.entries()) {
            button.classList.toggle('is-active', position === index);
        }
        updateHeading();
        if (shouldNotifyApp) {
            view.fills?.selectStop(index);
        }
        const colour = stopColours.at(index);
        if (colour !== undefined && isGradientValue()) {
            loadColour(colour, undefined);
        }
    }

    /**
    A quiet button for a fill panel — the same shape as the style-default reset, so a stop action reads
    as part of the panel rather than as another control row.
    */
    function fillAction(label: string, title: string, onClick: () => void): HTMLButtonElement {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'color-fill-action';
        button.textContent = label;
        button.title = title;
        button.setAttribute('aria-label', title);
        button.addEventListener('click', onClick);
        return button;
    }

    /**
    A gradient mutation: the app stores it and hands the chips back, the picker merges them in and
    repaints from the fresh data. `nextStop` says where the editor should point afterwards, because
    adding or removing a stop moves it — and the app is told, or `onInput` would write the wrong stop.
    */
    function applyGradientAction(
        mutate: (gradient: NonNullable<ColorPickerFills['gradient']>) => FillChipGroups | undefined,
        nextStop: () => number
    ): void {
        const { fills } = view;
        if (fills?.gradient === undefined) {
            return;
        }
        const chips = mutate(fills.gradient);
        const current = view.fills ?? fills;
        view.fills = { ...current, chips: chips ?? current.chips };
        stopColours = view.fills.chips.gradientStops.map((chip) => chip.background);
        const lastStop = Math.max(0, stopColours.length - 1);
        activeStop = Math.min(Math.max(nextStop(), 0), lastStop);
        renderStops();
        selectStop(activeStop, true);
        paint();
    }

    /**
    The Gradient tab's stop row: one chip per stop, in painting order, each showing its own colour.
    Clicking one points the shared editor at it, so the whole gradient is authored here.
    */
    function renderStops(): void {
        const stops = view.fills?.chips.gradientStops ?? [];
        stopButtons.length = 0;
        gradientStops.textContent = '';
        gradientStops.hidden = stops.length === 0;
        // The bounds belong to the chips, not the picker: a stop is added or removed only where the
        // app can actually store the result. `!== true` states the nullish case explicitly.
        stopAdd.disabled = view.fills?.chips.canAddStop !== true;
        stopRemove.disabled = view.fills?.chips.canRemoveStop !== true;
        for (const [index, stop] of stops.entries()) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'color-fill-chip color-stop-chip';
            button.style.background = stopColours.at(index) ?? stop.background;
            button.title = stop.label;
            button.setAttribute('aria-label', stop.label);
            button.classList.toggle('is-active', index === activeStop);
            button.addEventListener('click', () => {
                selectStop(index, true);
                paint();
            });
            stopButtons.push(button);
            gradientStops.append(button);
        }
    }

    /**
    Keep the stop chips showing what the editor has made them, without rebuilding the row mid-drag
    (a rebuilt button would lose focus under the pointer).
    */
    function syncStopChips(): void {
        for (const [index, button] of stopButtons.entries()) {
            const colour = stopColours.at(index);
            if (colour !== undefined) {
                button.style.background = colour;
            }
        }
    }

    /**
    The value to mark as active. `Style default` has no chip of its own in the pattern row, so the
    hatch the style paints for this shape stands in for it — otherwise a style-default shape opens
    with no chip selected and a preview of some other pattern.
    */
    function activeChipValue(): string | undefined {
        const { fills } = view;
        if (fills === undefined) {
            return undefined;
        }
        return fills.value === fills.chips.styleDefault.value &&
            fills.chips.defaultPattern !== undefined
            ? `pat:${fills.chips.defaultPattern}`
            : fills.value;
    }

    function hatchChipFor(fills: ColorPickerFills, value: string): FillChip | undefined {
        return fills.chips.patterns.find((chip) => chip.value === value && chip.mask !== undefined);
    }

    function renderChips(
        container: HTMLElement,
        chips: readonly FillChip[],
        emptyNote: string
    ): void {
        container.textContent = '';
        if (chips.length === 0) {
            const note = document.createElement('span');
            note.className = 'color-note';
            note.textContent = emptyNote;
            container.append(note);
            return;
        }
        const active = activeChipValue();
        for (const chip of chips) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'color-fill-chip';
            button.style.background = chip.background;
            button.title = chip.label;
            button.setAttribute('aria-label', chip.label);
            button.classList.toggle('is-active', chip.value === active);
            if (chip.mask !== undefined) {
                // Hatch: the tile is a mask, the ink is `currentColor` (kept in step by `paint()`).
                button.dataset.pattern = '';
                button.style.setProperty('--pattern-mask', chip.mask);
                button.style.setProperty('--pattern-size', chip.maskSize ?? 'auto');
                button.style.color = currentHex();
            }
            button.addEventListener('click', () => {
                chooseFill(chip.value);
            });
            container.append(button);
        }
    }

    function renderFills(): void {
        const { fills } = view;
        fillTabs.hidden = fills === undefined;
        defaultButton.hidden = true;
        // The Scale row exists only where an app can store a density; a colour-only picker has no
        // business showing a disabled control. Same rule for the gradient's stop actions and angle.
        patternScaleRow.element.hidden = fills?.pattern === undefined;
        stopActions.hidden = fills?.gradient === undefined;
        gradientAngleRow.element.hidden = fills?.gradient === undefined;
        if (fills === undefined) {
            stopColours = [];
            activeStop = 0;
            renderStops();
            applyFillTab('color');
            patternPanel.hidden = true;
            gradientPanel.hidden = true;
            return;
        }
        // The stops the Gradient tab edits, re-seeded from the app on every sync: a style switch, an
        // undo or a pick all arrive here, and the row must show the stops the shape really has.
        stopColours = fills.chips.gradientStops.map((chip) => chip.background);
        activeStop = Math.min(activeStop, Math.max(0, stopColours.length - 1));
        renderStops();
        fills.selectStop(activeStop);
        renderChips(patternChips, fills.chips.patterns, 'This style offers no patterns.');
        renderChips(gradientChips, fills.chips.gradients, 'This style offers no gradients.');
        defaultButton.hidden = fills.value === fills.chips.styleDefault.value;
        applyFillTab(firstFillTab(fills));
    }

    /**
     * A fill choice rewrites the shape's fill fields, which invalidates the canvas — and in the pyramid
     * that re-render rebuilds the very toolbar this picker hangs off, so the popover cannot survive it.
     * Close first (without stealing focus), hand the value back, and commit once.
     */
    /**
    Hatch density, as a percentage of the style's own tile. The app stores the multiplier and hands the
    chips back, because the tile size is baked into each chip's mask — so the chips and the preview
    resize with the slider instead of lying about the density.
    */
    function applyPatternScale(scale: number): void {
        const { fills } = view;
        if (fills?.pattern === undefined) {
            return;
        }
        // The app stores the value and hands the chips back. It may also re-sync `view.fills` on the
        // way through (the graph re-renders its toolbar synchronously), so merge into whatever is
        // there now rather than into the copy captured above.
        const chips = fills.pattern.setScale(scale);
        const current = view.fills ?? fills;
        view.fills = { ...current, chips: chips ?? current.chips };
        renderChips(patternChips, view.fills.chips.patterns, 'This style offers no patterns.');
        paint();
    }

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
        renderFills();
        // Show the stop the editor now claims to be editing, or the next input would write the colour
        // it was holding into a gradient that never had it.
        selectStop(activeStop, false);
        paint();
    }

    /**
     * The preview shows what the shape will paint, and on the Pattern tab it always shows a hatch —
     * including before one is applied and while its tint changes. Driven by the picker's own state
     * (active tab + current fill value), because the app's chip data only re-syncs on its next render.
     */
    /**
    What a fill looks like: a gradient image, a hatch mask, both, or neither (a solid colour shows
    through the base colour underneath).
    */
    interface FillAppearance {
        readonly background?: string;
        readonly mask?: string;
        readonly maskSize?: string;
    }

    /**
    Paint one swatch with the fill. Shared by the popover's preview and by the trigger, so the button
    that opens the picker shows what the shape is really filled with — a hatch tile or a ramp, not a
    solid dot standing in for it.
    */
    function paintFillSwatch(swatch: HTMLElement, colour: string, fill: FillAppearance): void {
        swatch.style.setProperty('--preview-color', colour);
        swatch.style.setProperty('--preview-mask', fill.mask ?? 'none');
        swatch.style.setProperty('--preview-mask-size', fill.maskSize ?? 'auto');
        swatch.style.setProperty('--preview-fill', fill.background ?? 'none');
    }

    function showFillPreview(previewColour: string, triggerColour: string): void {
        const fill = fillAppearance();
        paintFillSwatch(previewSwatch, previewColour, fill);
        paintFillSwatch(triggerSwatch, triggerColour, fill);
    }

    /**
    The fill as it paints right now: the hatch tile when the shape hatches (including the one a style
    paints by itself), the live ramp when it is a gradient, and nothing when it is solid.
    */
    function fillAppearance(): FillAppearance {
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
        if (hatch === undefined && activeFillTab === 'pattern' && !fills.value.startsWith('pat:')) {
            hatch = firstHatch;
        }
        if (hatch !== undefined) {
            return { mask: hatch.mask, maskSize: hatch.maskSize };
        }
        // A gradient paints its live stops, at the angle the chips carry, so the swatch tracks both
        // a stop edit and a direction change.
        if (isGradientValue() && stopColours.length >= 2) {
            return {
                background: `linear-gradient(${String(fills.chips.gradientAngle)}deg, ${stopColours.join(', ')})`,
            };
        }
        const gradient = fills.chips.gradients.find((chip) => chip.value === fills.value);
        return gradient === undefined ? {} : { background: gradient.background };
    }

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
        if (isMoved) {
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
        model.alpha = options.alpha?.read() ?? model.alpha;
        renderPresets();
        renderFills();
        // Point the editor at the stop it last edited: a gradient reopens where it was left, and the
        // app's copy of the stop index is refreshed before any input can arrive.
        selectStop(activeStop, true);
        paint();
        popover.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        document.body.append(popover);
        placePopover(popover, anchorRect());
        document.addEventListener('pointerdown', onDocumentPointerDown, { capture: true });
        document.addEventListener('keydown', onDocumentKeyDown);
        window.addEventListener('resize', onWindowResize);
        isMoved = false;
        // No input is focused: focusing the hex field on every open fought tab navigation, and the
        // dialog itself takes focus so Escape/typing keeps a sensible starting point.
        popover.focus({ preventScroll: true });
    }

    /**
     * Close the popover. `restoreFocus` puts focus back on the trigger — right for a pointer press or
     * `Escape`, wrong for `Enter`: focusing the button there would let the same key press activate it
     * and immediately reopen the picker.
     */
    function close(options_?: { readonly restoreFocus?: boolean }): void {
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
        if (options_?.restoreFocus === false) {
            return;
        }
        // A pyramid repaint may have replaced the trigger; only restore focus to a live node. Never
        // scroll: closing a popover the user opened while scrolled down must not jump the page.
        if (trigger.isConnected) {
            trigger.focus({ preventScroll: true });
        }
    }

    // --- Tab switching ------------------------------------------------------
    /**
     * Show one model's controls. The hue row is shared by HSL and HSV, so it is *moved* into the
     * visible panel instead of existing twice under the same accessible name.
     */
    function applyTab(tab: ColorModelTab): void {
        activeTab = tab;
        for (const [id, button] of tabButtons) {
            const isActive = id === tab;
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-selected', String(isActive));
        }
        hslPanel.hidden = tab !== 'hsl';
        rgbPanel.hidden = tab !== 'rgb';
        hsvPanel.hidden = tab !== 'hsv';
        if (tab === 'hsv') {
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

    // --- Dragging the popover -------------------------------------------------
    dragHandle.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) {
            return;
        }
        const box = popover.getBoundingClientRect();
        dragOffset = { x: event.clientX - box.left, y: event.clientY - box.top };
        dragHandle.setPointerCapture(event.pointerId);
        popover.classList.add('is-dragging');
    });
    dragHandle.addEventListener('pointermove', (event) => {
        if (dragOffset === undefined || !dragHandle.hasPointerCapture(event.pointerId)) {
            return;
        }
        const box = popover.getBoundingClientRect();
        const maxLeft = Math.max(
            VIEWPORT_MARGIN,
            globalThis.innerWidth - box.width - VIEWPORT_MARGIN
        );
        const maxTop = Math.max(
            VIEWPORT_MARGIN,
            globalThis.innerHeight - box.height - VIEWPORT_MARGIN
        );
        popover.style.left = `${String(
            Math.round(clampTo(event.clientX - dragOffset.x, VIEWPORT_MARGIN, maxLeft))
        )}px`;
        popover.style.top = `${String(
            Math.round(clampTo(event.clientY - dragOffset.y, VIEWPORT_MARGIN, maxTop))
        )}px`;
        isMoved = true;
    });
    dragHandle.addEventListener('pointerup', (event) => {
        if (dragHandle.hasPointerCapture(event.pointerId)) {
            dragHandle.releasePointerCapture(event.pointerId);
        }
        dragOffset = undefined;
        popover.classList.remove('is-dragging');
    });

    trigger.addEventListener('click', () => {
        if (isOpen) {
            commit();
            return;
        }
        open();
    });

    // --- Initial state ------------------------------------------------------
    loadColour(options.value, options.alpha?.read());
    applyTab(activeTab);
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
            loadColour(hex, alpha);
            paint();
        },
        setPresets(next: readonly PresetSwatch[]): void {
            view.presets = next;
            if (isOpen) {
                renderPresets();
            }
        },
        setFills(next: ColorPickerFills | undefined): void {
            view.fills = next;
            if (isOpen) {
                renderFills();
            }
        },
        close,
        destroy(): void {
            close({ restoreFocus: false });
            trigger.remove();
        },
    };
}
