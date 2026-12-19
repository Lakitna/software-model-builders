/**
 * The picker's DOM: every element the popover is made of, built in one place.
 *
 * This module owns structure and nothing else — no colour state, no `isOpen`, no history. Where a
 * control has something to report (a channel moved, a tab clicked, a field typed into) it calls a
 * function the assembly supplied, so `index.ts` keeps every rule and this file stays a builder.
 *
 * Split out of `index.ts` because that file had grown a second job: the DOM half (~290 lines of
 * element creation) interleaved with the behaviour half, and the text-field factory was declared
 * hundreds of lines below its first use.
 */

import { type ChannelRow, CHANNEL_RANGES, createChannelRow } from './channels';
import { type ColorModelTab, MODEL_TABS } from './model';
import { type PresetRow, createPresetRow } from './presets';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
The 2×3 dot grip the shift-left/right legend draws as its curve-reorder handle. The picker's drag
handle reuses it verbatim so "grab the dots" means the same thing in both places.
*/
const GRIP_COLUMNS = [5, 13];
const GRIP_ROWS = [5, 9, 13];
const GRIP_DOT_RADIUS = '1.6';

/**
Paint one swatch with a fill: a base colour, a hatch mask and (for a ramp) a background image.
Shared by the popover's preview and by the trigger, so the button that opens the picker shows what
the shape is really filled with — a hatch tile or a ramp, not a solid dot standing in for it.
*/
export function paintFillSwatch(
    swatch: HTMLElement,
    swatchColour: string,
    fill: { readonly background?: string; readonly mask?: string; readonly maskSize?: string }
): void {
    swatch.style.setProperty('--preview-color', swatchColour);
    swatch.style.setProperty('--preview-mask', fill.mask ?? 'none');
    swatch.style.setProperty('--preview-mask-size', fill.maskSize ?? 'auto');
    swatch.style.setProperty('--preview-fill', fill.background ?? 'none');
}

/**
Which channel row reported a value. `saturation`, `lightness` and `alpha` arrive as percentages
(0–100); hue, red, green and blue arrive in their own units.
*/
export type PickerChannelId =
    | 'hue'
    | 'red'
    | 'green'
    | 'blue'
    | 'saturation'
    | 'lightness'
    | 'alpha';

export interface PickerDomOptions {
    /**
    Accessible name of both the trigger and the dialog.
    */
    readonly ariaLabel: string;
    /**
    The alpha row's bounds, or `undefined` when the shape cannot carry alpha — the row then renders
    disabled rather than pretending to work.
    */
    readonly alphaBounds: { readonly min: number; readonly max: number } | undefined;
    /**
    The model tab to show first.
    */
    readonly tab: ColorModelTab;
    readonly onTabPicked: (tab: ColorModelTab) => void;
    readonly onChannel: (id: PickerChannelId, value: number) => void;
    /**
    A text field changed. The assembly validates the text and flags the field `is-invalid`.
    */
    readonly onText: (input: HTMLInputElement) => void;
    /**
    `Enter` in a text field — the assembly's single commit path.
    */
    readonly onCommit: () => void;
    /**
    A preset swatch was picked: paint, never commit (a preset is a starting point).
    */
    readonly onPreset: (picked: string) => void;
}

/**
Every element the assembly drives. The fill panel's own pieces are absent on purpose: it is created
after this DOM exists (it needs `editorHeading`) and the assembly slots them into `popover`.
*/
export interface PickerDom {
    readonly trigger: HTMLButtonElement;
    readonly triggerSwatch: HTMLElement;
    readonly popover: HTMLElement;
    readonly head: HTMLElement;
    readonly dragHandle: HTMLButtonElement;
    readonly previewSwatch: HTMLElement;
    readonly codeField: HTMLInputElement;
    readonly hexField: HTMLInputElement;
    readonly square: HTMLElement;
    readonly squareThumb: HTMLElement;
    readonly hueRow: ChannelRow;
    readonly redRow: ChannelRow;
    readonly greenRow: ChannelRow;
    readonly blueRow: ChannelRow;
    readonly saturationRow: ChannelRow;
    readonly lightnessRow: ChannelRow;
    readonly alphaRow: ChannelRow;
    readonly alphaNote: HTMLElement;
    readonly tabs: HTMLElement;
    readonly tabButtons: Map<ColorModelTab, HTMLButtonElement>;
    readonly rgbPanel: HTMLElement;
    readonly hslPanel: HTMLElement;
    readonly hsvPanel: HTMLElement;
    readonly editorHeading: HTMLElement;
    readonly editor: HTMLElement;
    readonly presetRow: PresetRow;
}

/**
 * One of the two text representations of the colour. Both accept any format `parseColorString`
 * reads and drive the whole picker, so a pasted `hsl(...)` works in either field.
 */
function textField(label: string, title: string, options: PickerDomOptions): HTMLInputElement {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'color-text';
    input.setAttribute('aria-label', label);
    input.title = title;
    input.spellcheck = false;
    input.addEventListener('input', () => {
        options.onText(input);
    });
    input.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') {
            return;
        }
        options.onText(input);
        options.onCommit();
    });
    return input;
}

export function createPickerDom(options: PickerDomOptions): PickerDom {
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
        options.onPreset(picked);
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
    const codeField = textField('Colour code', 'rgb(), hsl() or a hex value', options);
    const hexField = textField('Hex colour', 'Hex colour, #rrggbb', options);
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
            options.onChannel('hue', value);
        },
        options.onCommit
    );
    const redRow = createChannelRow(
        CHANNEL_RANGES.red,
        (value) => {
            options.onChannel('red', value);
        },
        options.onCommit
    );
    const greenRow = createChannelRow(
        CHANNEL_RANGES.green,
        (value) => {
            options.onChannel('green', value);
        },
        options.onCommit
    );
    const blueRow = createChannelRow(
        CHANNEL_RANGES.blue,
        (value) => {
            options.onChannel('blue', value);
        },
        options.onCommit
    );
    const saturationRow = createChannelRow(
        CHANNEL_RANGES.saturation,
        (value) => {
            options.onChannel('saturation', value);
        },
        options.onCommit
    );
    const lightnessRow = createChannelRow(
        CHANNEL_RANGES.lightness,
        (value) => {
            options.onChannel('lightness', value);
        },
        options.onCommit
    );
    const alphaBounds = options.alphaBounds ?? { min: 0.05, max: 1 };
    const alphaRange = {
        min: Math.round(alphaBounds.min * 100),
        max: Math.round(alphaBounds.max * 100),
        step: 1,
    };
    const alphaRow = createChannelRow(
        {
            label: 'Alpha',
            name: 'Alpha',
            unit: '%',
            min: alphaRange.min,
            max: alphaRange.max,
            step: alphaRange.step,
        },
        (value) => {
            options.onChannel('alpha', value);
        },
        options.onCommit
    );
    const alphaNote = document.createElement('span');
    alphaNote.className = 'color-note';
    alphaNote.textContent = 'Opacity applies to the whole shape';
    if (options.alphaBounds === undefined) {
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
        button.setAttribute('aria-selected', String(tabName === options.tab));
        button.addEventListener('click', () => {
            options.onTabPicked(tabName);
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

    // The fill panel's three pieces slot in front of the editor once it exists.
    popover.append(head, preview, editor);

    return {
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
        alphaNote,
        tabs,
        tabButtons,
        rgbPanel,
        hslPanel,
        hsvPanel,
        editorHeading,
        editor,
        presetRow,
    };
}
