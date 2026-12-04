/* eslint-disable unicorn/no-null -- the guards exist to reject null; testing that is the point. */

/**
Pins the guard boundaries the two parsers rely on. Each case here is a shape a malformed share link
can actually carry, so a loosened guard (three-digit hex, an alpha suffix, a one-stop gradient) turns
red here instead of silently accepting a payload the model's own writers never produce.
*/
import { describe, expect, it } from 'vitest';

import {
    isFiniteNumber,
    isHexColor,
    isHexColorList,
    isNonEmptyString,
    isOptionalString,
    isRecord,
} from '../../src/index';

describe('RISK-pkg-builder-02 isRecord', () => {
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

describe('RISK-pkg-builder-02 isHexColor', () => {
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

describe('RISK-pkg-builder-02 isHexColorList', () => {
    const bounds = { min: 2, max: 8 };

    it('accepts a list inside the bounds the caller passes in', () => {
        expect(isHexColorList(['#000000', '#ffffff'], bounds)).toBe(true);
        expect(
            isHexColorList(
                ['#000000', '#111111', '#222222', '#333333', '#444444', '#555555'],
                bounds
            )
        ).toBe(true);
        // The bounds are the caller's rule, not the guard's: the same list fails a tighter range.
        expect(
            isHexColorList(
                Array.from({ length: 7 }, () => '#000000'),
                { min: 2, max: 6 }
            )
        ).toBe(false);
    });

    it('rejects lists outside the bounds', () => {
        expect(isHexColorList(['#000000'], bounds)).toBe(false);
        expect(
            isHexColorList(
                Array.from({ length: 9 }, () => '#000000'),
                bounds
            )
        ).toBe(false);
    });

    it('rejects a list with one bad entry', () => {
        expect(isHexColorList(['#000000', 'not-a-colour'], bounds)).toBe(false);
    });

    it('rejects non-arrays', () => {
        for (const value of [null, undefined, '#000000', 0]) {
            expect(isHexColorList(value, bounds)).toBe(false);
        }
    });
});

describe('RISK-pkg-builder-02 isFiniteNumber', () => {
    it('accepts finite numbers and rejects everything else', () => {
        expect(isFiniteNumber(0)).toBe(true);
        expect(isFiniteNumber(-12.5)).toBe(true);
        expect(isFiniteNumber(NaN)).toBe(false);
        expect(isFiniteNumber(Infinity)).toBe(false);
        expect(isFiniteNumber('5')).toBe(false);
    });
});

describe('RISK-pkg-builder-02 isNonEmptyString', () => {
    it('accepts a non-empty string, including whitespace-padded text', () => {
        for (const value of ['x', ' padded ', '\ttabbed\n']) {
            expect(isNonEmptyString(value)).toBe(true);
        }
    });

    it('rejects an empty or whitespace-only string', () => {
        for (const value of ['', ' '.repeat(3), '\t\n']) {
            expect(isNonEmptyString(value)).toBe(false);
        }
    });

    it('rejects non-strings', () => {
        for (const value of [null, undefined, 0, {}, []]) {
            expect(isNonEmptyString(value)).toBe(false);
        }
    });
});

describe('RISK-pkg-builder-02 isOptionalString', () => {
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
