/**
 * One channel row — label · live-gradient track · exact value · unit — and the track strings that
 * make each row answer "what happens if I move this?" before it is moved.
 *
 * Everything here is a widget or pure string building: it takes the colour it should show, never the
 * picker's state object, so it can be tested without a picker.
 */

import { type ColorModel, FULL_TURN, MAX_BYTE, hexOf, hslOf, percent, rgbOf } from './model';

/**
The hue track never changes: every position on it is a pure hue anyway. The other tracks are
recomputed in `paint()` because they depend on the rest of the colour.
*/
export const HUE_TRACK =
    'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)';

interface ChannelRange {
    readonly min: number;
    readonly max: number;
    readonly step: number;
}

export interface ChannelSpec {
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

export interface ChannelRow {
    readonly element: HTMLDivElement;
    readonly slider: HTMLInputElement;
    readonly field: HTMLInputElement;
}

/**
A labelled `<input type="number">`. Number inputs are deliberate: the browser owns ArrowUp/ArrowDown
stepping, the spinner is a discoverable nudge, and Playwright can `fill()` them. `Enter` confirms,
exactly as it does in the app's inline editors — with no Done button it is the keyboard commit.
*/
function numberField(
    label: string,
    range: ChannelRange,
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
            onValue(Math.min(range.max, Math.max(range.min, value)));
        }
    });
    input.addEventListener('keydown', (event) => {
        if (onCommit !== undefined && event.key === 'Enter') {
            onCommit();
        }
    });
    return input;
}

/**
A labelled slider. `onValue` fires while dragging and nowhere else: a slider never commits, because
closing the popover is what commits. Committing on `change` made every drag dismiss the popover
mid-interaction.
*/
function slider(
    label: string,
    range: ChannelRange,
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

export function createChannelRow(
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
 * Sync one numeric field, unless the user is typing in it — assigning `value` mid-edit would move the
 * caret and make multi-digit entry impossible.
 */
function syncField(input: HTMLInputElement, value: number): void {
    if (document.activeElement === input) {
        return;
    }
    input.value = String(Math.round(value));
}

/**
 * Keep one channel row in step with the colour: slider position, exact value, and the two gradients
 * that make the row self-explanatory — the track is "what moving this does", the thumb is the colour
 * the shape currently has. The slider the user is dragging is never written to.
 */
export function syncRow(row: ChannelRow, value: number, track: string, thumb = ''): void {
    if (document.activeElement !== row.slider) {
        row.slider.value = String(Math.round(value));
    }
    syncField(row.field, value);
    row.slider.style.setProperty('--track', track);
    row.slider.style.setProperty('--thumb-color', thumb);
}

/**
Every track for one colour. Each holds the *other* channels still, so it answers "what happens if I
move this?" and recolours itself the moment one of those other channels changes. Pure: this is the
maths the picker used to build inline, and it is what the unit tests pin.
*/
export interface TrackStrings {
    readonly hue: string;
    readonly saturation: string;
    readonly lightness: string;
    readonly red: string;
    readonly green: string;
    readonly blue: string;
    readonly alpha: string;
}

export function trackStrings(model: ColorModel): TrackStrings {
    const rgba = rgbOf(model);
    const hsla = hslOf(model);
    const red = String(rgba.r);
    const green = String(rgba.g);
    const blue = String(rgba.b);
    const hue = `${String(Math.round(model.hue))}deg`;
    const saturation = percent(hsla.s);
    const lightness = percent(hsla.l);
    return {
        hue: HUE_TRACK,
        saturation: `linear-gradient(to right, hsl(${hue} 0% ${lightness}%), hsl(${hue} 100% ${lightness}%))`,
        lightness: `linear-gradient(to right, #000, hsl(${hue} ${saturation}% 50%), #fff)`,
        red: `linear-gradient(to right, rgb(0 ${green} ${blue}), rgb(${String(MAX_BYTE)} ${green} ${blue}))`,
        green: `linear-gradient(to right, rgb(${red} 0 ${blue}), rgb(${red} ${String(MAX_BYTE)} ${blue}))`,
        blue: `linear-gradient(to right, rgb(${red} ${green} 0), rgb(${red} ${green} ${String(MAX_BYTE)}))`,
        alpha: `linear-gradient(to right, rgb(${red} ${green} ${blue} / 0), rgb(${red} ${green} ${blue}))`,
    };
}

/**
The thumb of a channel row: the pure hue on the hue row, the shape's colour everywhere else.
*/
export function thumbFor(track: keyof TrackStrings, model: ColorModel): string {
    return track === 'hue' ? `hsl(${String(Math.round(model.hue))}deg 100% 50%)` : hexOf(model);
}

/**
The ranges every picker uses. Exported so the assembly does not repeat the numbers and a test can
assert them.
*/
export const CHANNEL_RANGES = {
    hue: { label: 'Hue', name: 'Hue', min: 0, max: FULL_TURN, step: 1, unit: '°' },
    red: { label: 'Red', name: 'Red', min: 0, max: MAX_BYTE, step: 1, unit: '' },
    green: { label: 'Green', name: 'Green', min: 0, max: MAX_BYTE, step: 1, unit: '' },
    blue: { label: 'Blue', name: 'Blue', min: 0, max: MAX_BYTE, step: 1, unit: '' },
    saturation: { label: 'Sat', name: 'Saturation', min: 0, max: 100, step: 1, unit: '%' },
    lightness: { label: 'Light', name: 'Lightness', min: 0, max: 100, step: 1, unit: '%' },
} as const satisfies Record<string, ChannelSpec>;
