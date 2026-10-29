/**
 * The builders' colour picker: a swatch trigger, a themed popover, RGBA and HSLA entry, and the
 * active style's preset colours.
 *
 * Why it exists: the native `<input type="color">` has no alpha channel in any engine, cannot show
 * `hsla()` input, cannot show our swatches, and renders a popup the OS owns — the one piece of the UI
 * that cannot be themed or tested. This replaces every use of it, and is also the app's *only*
 * opacity control: the alpha row writes the shape's opacity (see `PLAN2.md` §0/§3).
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
    Anchor the popover somewhere other than the trigger (the legend swatch). Read on every open.
    */
    readonly anchor?: () => ColorPickerAnchor | undefined;
    /**
    Live edit, once per animation frame. `alpha` is `undefined` when this picker has no alpha row.
    */
    onInput(hex: string, alpha: number | undefined): void;
    /**
    One commit per interaction — Done, outside click, blur, Enter. The app persists here.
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
stepping, the spinner is a discoverable nudge, and Playwright can `fill()` them.
*/
function numberField(
    label: string,
    range: { readonly min: number; readonly max: number; readonly step: number },
    onValue: (value: number) => void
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
    return input;
}

/**
A labelled slider. `onValue` fires while dragging, `onCommit` once the drag ends.
*/
function slider(
    label: string,
    range: { readonly min: number; readonly max: number; readonly step: number },
    className: string,
    onValue: (value: number) => void,
    onCommit: () => void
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
    input.addEventListener('change', onCommit);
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
    const sliderInput = slider(spec.name, range, 'color-channel-slider', onValue, onCommit);
    const field = numberField(`${spec.name} value`, range, onValue);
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
    let openedColour = options.value;
    let openedAlpha = 1;
    let isRgbTab = true;
    /**
    When the popover was last dismissed by an outside pointerdown. A legend swatch both commits the
    open picker (outside click) and asks for a new one in the same gesture, which must not reopen it.
    */
    let dismissedAt = 0;

    /**
    Held in one mutable holder rather than a `let`, because `options` is readonly and
    `setPresets` has to swap the list in place.
    */
    const view: { presets: readonly PresetSwatch[] } = { presets: options.presets };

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

    // Preview: the current colour at its real alpha over a checkerboard, then the exact CSS. It is
    // the one place translucency is visible before the colour reaches the canvas.
    const previewSwatch = document.createElement('span');
    previewSwatch.className = 'color-preview-swatch';
    const preview = document.createElement('div');
    preview.className = 'color-preview';
    preview.append(previewSwatch);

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

    // Model tabs and their panels. Both panels are built once and only their values are synced, so
    // typing a multi-digit number never loses focus.
    const tabs = document.createElement('div');
    tabs.className = 'color-tabs';
    const rgbTab = document.createElement('button');
    rgbTab.type = 'button';
    rgbTab.textContent = 'RGB';
    const hslTab = document.createElement('button');
    hslTab.type = 'button';
    hslTab.textContent = 'HSL';
    tabs.append(rgbTab, hslTab);

    const rgbPanel = document.createElement('div');
    rgbPanel.className = 'color-panel';
    rgbPanel.append(redRow.element, greenRow.element, blueRow.element);
    // The HSL tab holds saturation and lightness only: hue is the permanent row above the tabs, so
    // all three HSL channels are reachable without switching model.
    const hslPanel = document.createElement('div');
    hslPanel.className = 'color-panel';
    hslPanel.hidden = true;
    hslPanel.append(saturationRow.element, lightnessRow.element);

    // Read-only CSS of the current colour, so a value can be copied into a document. It lives under
    // the preview, where the colour it describes is.
    const syntax = document.createElement('code');
    syntax.className = 'color-syntax';
    preview.append(syntax);

    const text = document.createElement('input');
    text.type = 'text';
    text.className = 'color-text';
    text.setAttribute('aria-label', 'Colour value');
    text.title = 'Hex, rgb() or hsl()';
    text.spellcheck = false;
    text.addEventListener('input', applyText);
    text.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') {
            return;
        }
        applyText();
        commit();
    });

    const doneButton = document.createElement('button');
    doneButton.type = 'button';
    doneButton.className = 'color-done';
    doneButton.textContent = 'Done';
    doneButton.addEventListener('click', commit);

    popover.append(
        preview,
        presetsRow,
        recentsWrap,
        square,
        hueRow.element,
        tabs,
        rgbPanel,
        hslPanel,
        alphaRow.element,
        alphaNote,
        text,
        doneButton
    );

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
        // before it reaches the canvas.
        triggerSwatch.style.backgroundColor = hex;
        triggerSwatch.style.opacity = String(clampTo(model.alpha, 0.05, 1));
        trigger.title = `${options.ariaLabel}: ${hex}`;
        previewSwatch.style.setProperty(
            '--preview-color',
            `rgb(${red} ${green} ${blue} / ${String(Math.round(model.alpha * 100) / 100)})`
        );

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

        syntax.textContent = isRgbTab ? formatRgb(rgba) : formatHsl({ ...hsla, a: model.alpha });
        if (document.activeElement !== text) {
            text.value = hex;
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

    function applyText(): void {
        const parsed = parseColorString(text.value);
        if (parsed === undefined) {
            text.classList.add('is-invalid');
            return;
        }
        text.classList.remove('is-invalid');
        loadColour(text.value, undefined);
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
        close();
        options.onChange();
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
            commit();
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

    // --- Open / close -------------------------------------------------------
    function onDocumentPointerDown(event: PointerEvent): void {
        const { target } = event;
        if (isNode(target) && (popover.contains(target) || trigger.contains(target))) {
            return;
        }
        commit();
        dismissedAt = Date.now();
    }

    function onDocumentKeyDown(event: KeyboardEvent): void {
        if (event.key !== 'Escape') {
            return;
        }
        event.preventDefault();
        revert();
    }

    function onWindowResize(): void {
        placePopover(popover, anchorRect());
    }

    /**
    Where the popover points: the caller's anchor when it supplied one, else the trigger's rect.
    */
    function anchorRect(): ColorPickerAnchor {
        return options.anchor?.() ?? trigger.getBoundingClientRect();
    }

    function revert(): void {
        if (!isOpen) {
            return;
        }
        if (frame !== undefined) {
            globalThis.cancelAnimationFrame(frame);
            frame = undefined;
        }
        loadColour(openedColour, openedAlpha);
        close();
        options.onInput(currentHex(), options.alpha === undefined ? undefined : model.alpha);
    }

    function open(): void {
        if (isOpen || Date.now() - dismissedAt < DISMISS_GUARD_MS) {
            return;
        }
        isOpen = true;
        openedColour = currentHex();
        openedAlpha = options.alpha?.read() ?? model.alpha;
        model.alpha = openedAlpha;
        renderPresets();
        paint();
        popover.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        document.body.append(popover);
        placePopover(popover, anchorRect());
        document.addEventListener('pointerdown', onDocumentPointerDown, { capture: true });
        document.addEventListener('keydown', onDocumentKeyDown);
        window.addEventListener('resize', onWindowResize);
        text.focus();
        text.select();
    }

    function close(): void {
        if (!isOpen) {
            return;
        }
        isOpen = false;
        popover.hidden = true; // Removed rather than left hidden: only one picker is ever open, so one popover in the
        // document keeps locators unambiguous and leaves nothing behind for closed pickers.
        popover.remove();
        trigger.setAttribute('aria-expanded', 'false');
        document.removeEventListener('pointerdown', onDocumentPointerDown, true);
        document.removeEventListener('keydown', onDocumentKeyDown);
        window.removeEventListener('resize', onWindowResize);
        // A pyramid repaint may have replaced the trigger; only restore focus to a live node.
        if (trigger.isConnected) {
            trigger.focus();
        }
    }

    // --- Tab switching ------------------------------------------------------
    function showTab(isRgb: boolean): void {
        isRgbTab = isRgb;
        rgbTab.classList.toggle('is-active', isRgb);
        hslTab.classList.toggle('is-active', !isRgb);
        rgbTab.setAttribute('aria-pressed', String(isRgb));
        hslTab.setAttribute('aria-pressed', String(!isRgb));
        rgbPanel.hidden = !isRgb;
        hslPanel.hidden = isRgb;
        const hsla = currentHsl();
        syntax.textContent = isRgb
            ? formatRgb(currentRgba())
            : formatHsl({ ...hsla, a: model.alpha });
    }

    rgbTab.addEventListener('click', () => {
        showTab(true);
    });
    hslTab.addEventListener('click', () => {
        showTab(false);
    });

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
        commit();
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
    showTab(true);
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
        close,
        destroy(): void {
            close();
            trigger.remove();
        },
    };
}
