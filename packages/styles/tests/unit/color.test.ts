/**
 * Contract tests for the shared colour maths that backs the builders' own picker.
 *
 * The conversions are the only place a user's typed text becomes a model value, so this file pins
 * what is accepted — `parseHex`, `parseColorString` and the `normalizeHex` path through them.
 */
import { describe, expect, it } from 'vitest';

import type { Rgba } from '../../src/index';
import { normalizeHex, parseColorString, parseHex, toHex } from '../../src/index';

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

describe('parseColorString', () => {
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
        const slashAlpha = parseColorString('rgba(0 0 0 / 0.5)');
        const legacyAlpha = parseColorString('rgba(0, 0, 0, 0.25)');
        const percentAlpha = parseColorString('hsla(0 100% 50% / 40%)');
        const rgbAlpha = parseColorString('rgb(0 0 0)');
        expect(slashAlpha === undefined ? undefined : slashAlpha.a).toBe(0.5);
        expect(legacyAlpha === undefined ? undefined : legacyAlpha.a).toBe(0.25);
        expect(percentAlpha === undefined ? undefined : percentAlpha.a).toBeCloseTo(0.4, 5);
        expect(rgbAlpha === undefined ? undefined : rgbAlpha.a).toBe(1);
    });
});
