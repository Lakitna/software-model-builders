/**
 * The colour picker's state and the transitions on it — no DOM at all, so this half is unit-tested
 * in node (the picker itself is DOM-only by convention and proven by the Playwright suites).
 *
 * The state is one mutable object the picker owns; every transition here takes it as its first
 * argument and changes it in place, exactly like the app models do. That is what makes the old
 * 1,700-line closure splittable: the renderers take this object, no longer a captured `let`.
 *
 * Hue is the one field with a rule of its own: a grey has no hue, so `loadColour` keeps the previous
 * one — otherwise dragging through grey would snap the square back to red.
 */

import {
    type Hsla,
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
How the colour is being edited: three models, one visible at a time, in the order they are offered.
`hsv` is the 2D square plus its hue track; `rgb` and `hsl` are the channel sliders. HSV leads
because the square is the fastest way to find a colour, and the choice is remembered across visits.
*/
export const MODEL_TABS = ['hsv', 'rgb', 'hsl'] as const;
export type ColorModelTab = (typeof MODEL_TABS)[number];
const DEFAULT_MODEL_TAB: ColorModelTab = 'hsv';
/**
Chrome preference, not model data: it never touches the URL. One key for every picker on the page.
*/
export const MODEL_STORAGE_KEY = 'model-builders:color-model';

export const FULL_TURN = 360;
export const MAX_BYTE = 255;

/**
The working colour: HSV plus alpha. HSV because the square is the primary input; RGB and HSL are
derived on demand.
 */
export interface ColorModel {
    hue: number;
    saturation: number;
    value: number;
    alpha: number;
}

export function clampTo(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

/**
A fraction as a whole percentage, for CSS track strings and field values.
*/
export function percent(fraction: number): string {
    return String(Math.round(clampTo(fraction, 0, 1) * 100));
}

export function rgbOf(model: ColorModel): Rgba {
    return hsvToRgb({
        h: model.hue,
        s: model.saturation,
        v: model.value,
        a: model.alpha,
    });
}

export function hexOf(model: ColorModel): string {
    return toHex(rgbOf(model));
}

export function hslOf(model: ColorModel): Hsla {
    return rgbToHsl(rgbOf(model));
}

/**
The text form the code field shows: `hsl()` on the HSL tab, `rgb()` everywhere else (the HSV tab has
no CSS function of its own).
*/
export function textOf(model: ColorModel, tab: ColorModelTab): string {
    return tab === 'hsl'
        ? formatHsl(Object.assign(hslOf(model), { a: model.alpha }))
        : formatRgb(rgbOf(model));
}

/**
Load a colour written any way `parseColorString` reads. Returns false when the text is not a colour,
so the caller can mark the field invalid instead of silently keeping the old value.
*/
export function didLoadColour(model: ColorModel, input: string, alpha?: number): boolean {
    const parsed = parseColorString(input);
    if (parsed === undefined) {
        return false;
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
    return true;
}

export function setAlpha(model: ColorModel, alpha: number): void {
    model.alpha = clampTo(alpha, 0, 1);
}

/**
One RGB channel moved, keeping the current hue when the result still has one.
*/
export function applyRgbPatch(model: ColorModel, patch: Partial<Rgba>): void {
    const next = Object.assign(rgbOf(model), patch, { a: model.alpha });
    const hsv = rgbToHsv(next);
    if (hsv.s > 0 && hsv.v > 0) {
        model.hue = hsv.h;
    }
    model.saturation = hsv.s;
    model.value = hsv.v;
}

/**
One HSL channel moved.
*/
export function applyHslPatch(model: ColorModel, patch: Partial<Hsla>): void {
    const next = Object.assign(hslOf(model), patch, { a: model.alpha });
    const rgb = hslToRgb(next);
    model.hue = next.h;
    const hsv = rgbToHsv(rgb);
    model.saturation = hsv.s;
    model.value = hsv.v;
}

/**
The saturation/value square's pointer maths: `x` is saturation, `y` is brightness (0 at the top).
Both arguments are fractions of the square's box, so the caller does the geometry.
*/
export function applySquareFraction(model: ColorModel, x: number, y: number): void {
    model.saturation = clampTo(x, 0, 1);
    model.value = clampTo(1 - y, 0, 1);
}

export function readStoredTab(): ColorModelTab {
    try {
        const stored = globalThis.localStorage.getItem(MODEL_STORAGE_KEY);
        return MODEL_TABS.find((tab) => tab === stored) ?? DEFAULT_MODEL_TAB;
    } catch {
        return DEFAULT_MODEL_TAB;
    }
}

export function storeTab(tab: ColorModelTab): void {
    try {
        globalThis.localStorage.setItem(MODEL_STORAGE_KEY, tab);
    } catch {
        // Best effort: storage can be disabled (private mode), and a tab preference is not worth
        // failing an interaction over.
    }
}
