/**
 * Contract tests for the shared colour maths that backs the builders' own picker.
 *
 * The conversions are the only place a user's typed text becomes a model value, so this file pins
 * three things: what is accepted, that the accepted forms round-trip through `#rrggbb` without
 * drifting, and that the two hue scales behave at their edges (360°, negatives, saturation above 1).
 */
import { describe, expect, it } from 'vitest';

import type { Rgba } from '../../src/index';
import {
    formatHsl,
    formatRgb,
    hslToRgb,
    hsvToRgb,
    normalizeHex,
    parseColorString,
    parseHex,
    rgbToHsl,
    rgbToHsv,
    toHex,
} from '../../src/index';

/**
Colours the two hue scales and the rounding path must survive exactly. Deliberately includes greys
(where hue is undefined), all six primaries, and the repo's own accent.
*/
const HEXES = [
    '#000000',
    '#ffffff',
    '#808080',
    '#ff0000',
    '#00ff00',
    '#0000ff',
    '#ffff00',
    '#00ffff',
    '#ff00ff',
    '#002fa7',
    '#22c1d9',
    '#f24d8d',
    '#8a7de0',
    '#e63946',
    '#2a9d8f',
    '#1d3557',
];

function rgba(hex: string): Rgba {
    const parsed = parseHex(hex);
    if (parsed === undefined) {
        throw new TypeError(`${hex} should parse`);
    }
    return parsed;
}

describe('RISK-pkg-styles-09 parseHex', () => {
    it('reads #rrggbb, upper or lower case, with or without the hash', () => {
        expect(toHex(rgba('#FF8800'))).toBe('#ff8800');
        expect(toHex(rgba('ff8800'))).toBe('#ff8800');
        expect(rgba('#002fa7')).toEqual({ r: 0, g: 47, b: 167, a: 1 });
    });

    it('expands #rgb shorthand', () => {
        expect(toHex(rgba('#f80'))).toBe('#ff8800');
        expect(toHex(rgba('#fff'))).toBe('#ffffff');
    });

    it('reads #rrggbbaa alpha as a fraction', () => {
        const half = rgba('#00ff0080');
        expect(toHex(half)).toBe('#00ff00');
        expect(half.a).toBeCloseTo(128 / 255, 5);
    });

    it('rejects lengths and characters hex cannot have', () => {
        expect(parseHex('#ff00')).toBeUndefined();
        expect(parseHex('#gggggg')).toBeUndefined();
        expect(parseHex('')).toBeUndefined();
        expect(parseHex('rebeccapurple')).toBeUndefined();
    });
});

describe('RISK-pkg-styles-09 parseColorString', () => {
    it('accepts hex through the same entry point', () => {
        expect(normalizeHex('#F80')).toBe('#ff8800');
    });

    it('accepts rgb() with commas or spaces, and percentages', () => {
        expect(normalizeHex('rgb(0, 255, 0)')).toBe('#00ff00');
        expect(normalizeHex('rgb(0 255 0)')).toBe('#00ff00');
        expect(normalizeHex('rgb(100% 0% 0%)')).toBe('#ff0000');
        expect(normalizeHex('  RGB( 0 , 0 , 255 )  ')).toBe('#0000ff');
    });

    it('accepts hsl() with commas or spaces, with or without %', () => {
        expect(normalizeHex('hsl(0 100% 50%)')).toBe('#ff0000');
        expect(normalizeHex('hsl(120, 100%, 50%)')).toBe('#00ff00');
        expect(normalizeHex('hsl(240 100 50)')).toBe('#0000ff');
        expect(normalizeHex('hsl(0, 0%, 50%)')).toBe('#808080');
    });

    it('wraps hues outside one turn', () => {
        expect(normalizeHex('hsl(360 100% 50%)')).toBe('#ff0000');
        expect(normalizeHex('hsl(-120 100% 50%)')).toBe('#0000ff');
    });

    it('reads alpha from `/ a` and from the legacy fourth channel', () => {
        expect(parseColorString('rgba(0 0 0 / 0.5)')?.a).toBe(0.5);
        expect(parseColorString('rgba(0, 0, 0, 0.25)')?.a).toBe(0.25);
        expect(parseColorString('hsla(0 100% 50% / 40%)')?.a).toBeCloseTo(0.4, 5);
        expect(parseColorString('rgb(0 0 0)')?.a).toBe(1);
    });

    it('returns undefined for anything that is not a colour', () => {
        expect(parseColorString('')).toBeUndefined();
        expect(parseColorString('rgb(1 2)')).toBeUndefined();
        expect(parseColorString('hsl(oops)')).toBeUndefined();
        expect(parseColorString('rgb(1 2 3 / 1 / 2)')).toBeUndefined();
        expect(parseColorString('color(display-p3 1 0 0)')).toBeUndefined();
        expect(parseColorString('rgb 0 0 0')).toBeUndefined();
    });
});

describe('RISK-pkg-styles-09 fraction channels', () => {
    it('clamps rgb channels into 0–255 and rounds them', () => {
        expect(toHex({ r: -20, g: 300, b: 12.6, a: 1 })).toBe('#00ff0d');
    });

    it('clamps hsl saturation and lightness into 0–1', () => {
        expect(toHex(hslToRgb({ h: 0, s: 5, l: 0.5, a: 1 }))).toBe('#ff0000');
        expect(toHex(hslToRgb({ h: 0, s: 1, l: -3, a: 1 }))).toBe('#000000');
        expect(toHex(hslToRgb({ h: 0, s: 1, l: 9, a: 1 }))).toBe('#ffffff');
    });
});

describe('RISK-pkg-styles-09 round trips', () => {
    it('rgb → hsl → rgb is lossless for every pinned colour', () => {
        for (const hex of HEXES) {
            const throughHsl = hslToRgb(rgbToHsl(rgba(hex)));
            expect(toHex(throughHsl)).toBe(hex);
        }
    });

    it('rgb → hsv → rgb is lossless for every pinned colour', () => {
        for (const hex of HEXES) {
            const throughHsv = hsvToRgb(rgbToHsv(rgba(hex)));
            expect(toHex(throughHsv)).toBe(hex);
        }
    });

    it('keeps the alpha channel through both conversions', () => {
        const colour = { r: 20, g: 40, b: 60, a: 0.35 };
        expect(rgbToHsl(colour).a).toBe(0.35);
        expect(rgbToHsv(colour).a).toBe(0.35);
        expect(hslToRgb(rgbToHsl(colour)).a).toBe(0.35);
    });

    it('reports greys as hue 0, saturation 0', () => {
        expect(rgbToHsl(rgba('#808080'))).toMatchObject({ h: 0, s: 0 });
        expect(rgbToHsv(rgba('#808080'))).toMatchObject({ h: 0, s: 0 });
        expect(rgbToHsv(rgba('#000000'))).toMatchObject({ s: 0, v: 0 });
    });
});

describe('RISK-pkg-styles-09 formatting', () => {
    it('writes rgb() opaque and rgba() translucent', () => {
        expect(formatRgb({ r: 0, g: 47, b: 167, a: 1 })).toBe('rgb(0 47 167)');
        expect(formatRgb({ r: 0, g: 47, b: 167, a: 0.4 })).toBe('rgba(0 47 167 / 0.4)');
        // Two decimals at most, so the field and the slider agree.
        expect(formatRgb({ r: 1, g: 2, b: 3, a: 0.456 })).toBe('rgba(1 2 3 / 0.46)');
    });

    it('writes hsl() opaque and hsla() translucent', () => {
        expect(formatHsl({ h: 210, s: 0.5, l: 0.4, a: 1 })).toBe('hsl(210 50% 40%)');
        expect(formatHsl({ h: 210.4, s: 0.5, l: 0.4, a: 0.5 })).toBe('hsla(210 50% 40% / 0.5)');
    });
});
