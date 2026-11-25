/**
 * The conversions between the picker's models, and the byte/turn helpers their maths shares.
 */

import type { Hsla, Rgba, Hsva } from './color';

/**
Byte range and one full turn, named so the clamps below read as intent rather than numbers.
*/
export const MAX_BYTE = 255;
const FULL_TURN = 360;

/**
Clamp to `[0, max]`. Every caller clamps from zero, so the lower bound is not a parameter
(`unicorn/no-unnecessary-parameters` enforces it).
*/
export function clamp(value: number, max: number): number {
    return Math.min(max, Math.max(0, value));
}

/**
Wrap any hue into `[0, 360)`; `360` and `-10` are both legal user input.
*/
export function wrapHue(value: number): number {
    const wrapped = value % FULL_TURN;
    return wrapped < 0 ? wrapped + FULL_TURN : wrapped;
}

interface RgbFractions {
    readonly r: number;
    readonly g: number;
    readonly b: number;
}

/**
Shared by `rgbToHsl` and `rgbToHsv`: the hue of a colour whose max/min are known.
*/
function hueOf(max: number, delta: number, { r, g, b }: RgbFractions): number {
    let hue: number;
    if (max === r) {
        hue = ((g - b) / delta) % 6;
    } else if (max === g) {
        hue = (b - r) / delta + 2;
    } else {
        hue = (r - g) / delta + 4;
    }
    return wrapHue(hue * 60);
}

/**
The three channels of one 60° sector, before the lightness/value offset is applied.
*/
function sectorChannels(
    hue: number,
    chroma: number,
    second: number
): readonly [number, number, number] {
    switch (Math.floor(hue / 60) % 6) {
        case 0: {
            return [chroma, second, 0];
        }
        case 1: {
            return [second, chroma, 0];
        }
        case 2: {
            return [0, chroma, second];
        }
        case 3: {
            return [0, second, chroma];
        }
        case 4: {
            return [second, 0, chroma];
        }
        default: {
            return [chroma, 0, second];
        }
    }
}

export function rgbToHsl(color: Rgba): Hsla {
    const r = color.r / MAX_BYTE;
    const g = color.g / MAX_BYTE;
    const b = color.b / MAX_BYTE;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) {
        return { h: 0, s: 0, l, a: color.a };
    }
    const delta = max - min;
    const s = delta / (l > 0.5 ? 2 - max - min : max + min);
    return { h: hueOf(max, delta, { r, g, b }), s, l, a: color.a };
}

export function hslToRgb(color: Hsla): Rgba {
    const hue = wrapHue(color.h);
    const s = clamp(color.s, 1);
    const l = clamp(color.l, 1);
    const chroma = (1 - Math.abs(2 * l - 1)) * s;
    const second = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
    const offset = l - chroma / 2;
    const [r, g, b] = sectorChannels(hue, chroma, second);
    return {
        r: Math.round((r + offset) * MAX_BYTE),
        g: Math.round((g + offset) * MAX_BYTE),
        b: Math.round((b + offset) * MAX_BYTE),
        a: clamp(color.a, 1),
    };
}

export function rgbToHsv(color: Rgba): Hsva {
    const r = color.r / MAX_BYTE;
    const g = color.g / MAX_BYTE;
    const b = color.b / MAX_BYTE;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    return {
        h: delta === 0 ? 0 : hueOf(max, delta, { r, g, b }),
        s: max === 0 ? 0 : delta / max,
        v: max,
        a: color.a,
    };
}

export function hsvToRgb(color: Hsva): Rgba {
    const hue = wrapHue(color.h);
    const s = clamp(color.s, 1);
    const v = clamp(color.v, 1);
    const chroma = v * s;
    const second = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
    const offset = v - chroma;
    const [r, g, b] = sectorChannels(hue, chroma, second);
    return {
        r: Math.round((r + offset) * MAX_BYTE),
        g: Math.round((g + offset) * MAX_BYTE),
        b: Math.round((b + offset) * MAX_BYTE),
        a: clamp(color.a, 1),
    };
}
