/* eslint-disable unicorn/no-null -- the guards exist to reject null; testing that is the point. */

/**
Pins the guard boundaries the two parsers rely on. Each case here is a shape a malformed share link
can actually carry, so a loosened guard (three-digit hex, an alpha suffix, a one-stop gradient) turns
red here instead of silently accepting a payload the model's own writers never produce.
*/
import { describe, expect, it } from 'vitest';

import { isHexColor, isHexColorList, isOptionalString, isRecord } from '../src/index';

describe('isRecord', () => {
    it('accepts plain objects', () => {
        for (const value of [{}, { a: 1 }, { nested: { b: 2 } }]) {
            expect(isRecord(value)).toBe(true);
        }
    });

    it('rejects arrays, null and primitives', () => {
        for (const value of [null, undefined, [], [{}], 'text', 0, true]) {
            expect(isRecord(value)).toBe(false);
        }
    });
});

describe('isHexColor', () => {
    it('accepts #rrggbb in either case', () => {
        for (const value of ['#000000', '#ffffff', '#AABBCC', '#a1B2c3']) {
            expect(isHexColor(value)).toBe(true);
        }
    });

    it('rejects every other notation', () => {
        for (const value of ['#abc', '#abcdeff', '#88888888', 'aabbcc', '#gggggg', '', 0, null]) {
            expect(isHexColor(value)).toBe(false);
        }
    });
});

describe('isHexColorList', () => {
    it('accepts 2 to 6 stops', () => {
        expect(isHexColorList(['#000000', '#ffffff'])).toBe(true);
        expect(
            isHexColorList(['#000000', '#111111', '#222222', '#333333', '#444444', '#555555'])
        ).toBe(true);
    });

    it('rejects lists outside the gradient-stops bounds', () => {
        expect(isHexColorList(['#000000'])).toBe(false);
        expect(isHexColorList(Array.from({ length: 7 }, () => '#000000'))).toBe(false);
    });

    it('rejects a list with one bad entry', () => {
        expect(isHexColorList(['#000000', 'not-a-colour'])).toBe(false);
    });

    it('rejects non-arrays', () => {
        for (const value of [null, undefined, '#000000', 0]) {
            expect(isHexColorList(value)).toBe(false);
        }
    });
});

describe('isOptionalString', () => {
    it('accepts a string or undefined', () => {
        for (const value of ['', 'text', undefined]) {
            expect(isOptionalString(value)).toBe(true);
        }
    });

    it('rejects null and non-strings', () => {
        for (const value of [null, 0, false, {}, []]) {
            expect(isOptionalString(value)).toBe(false);
        }
    });
});
