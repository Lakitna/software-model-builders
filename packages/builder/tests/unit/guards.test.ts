/* oxlint-disable unicorn/no-null -- the guards exist to reject null; testing that is the point. */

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

const bounds = { min: 2, max: 8 };

describe('RISK-pkg-builder-23 isRecord', () => {
    it('rejects arrays, null and primitives', () => {
        for (const value of [null, undefined, [], [{}], 'text', 0, true]) {
            expect(isRecord(value)).toBe(false);
        }
    });
});

describe('RISK-pkg-builder-10 isHexColor', () => {
    it('accepts #rrggbb in either case', () => {
        for (const value of ['#000000', '#ffffff', '#AABBCC', '#a1B2c3']) {
            expect(isHexColor(value)).toBe(true);
        }
    });
});

describe('RISK-pkg-builder-09 isHexColor', () => {
    it('rejects every other notation', () => {
        for (const value of ['#abc', '#abcdeff', '#88888888', 'aabbcc', '#gggggg', '', 0, null]) {
            expect(isHexColor(value)).toBe(false);
        }
    });
});

describe('RISK-pkg-builder-12 isHexColorList', () => {
    it('rejects lists outside the bounds', () => {
        expect(isHexColorList(['#000000'], bounds)).toBe(false);
        expect(
            isHexColorList(
                Array.from({ length: 9 }, () => '#000000'),
                bounds
            )
        ).toBe(false);
    });
});

describe('RISK-pkg-builder-13 isHexColorList', () => {
    it('rejects a list with one bad entry', () => {
        expect(isHexColorList(['#000000', 'not-a-colour'], bounds)).toBe(false);
    });
});

describe('RISK-pkg-builder-14 isHexColorList', () => {
    it('rejects non-arrays', () => {
        for (const value of [null, undefined, '#000000', 0]) {
            expect(isHexColorList(value, bounds)).toBe(false);
        }
    });
});

describe('RISK-pkg-builder-11 isFiniteNumber', () => {
    it('accepts finite numbers and rejects everything else', () => {
        expect(isFiniteNumber(0)).toBe(true);
        expect(isFiniteNumber(-12.5)).toBe(true);
        // oxlint-disable-next-line unicorn/prefer-number-properties -- old ESLint unicorn/prefer-global-number-constants forbids Number.NaN
        expect(isFiniteNumber(NaN)).toBe(false);
        expect(isFiniteNumber(Infinity)).toBe(false);
        expect(isFiniteNumber('5')).toBe(false);
    });
});

describe('RISK-pkg-builder-15 isNonEmptyString', () => {
    it('rejects an empty or whitespace-only string', () => {
        for (const value of ['', ' '.repeat(3), '\t\n']) {
            expect(isNonEmptyString(value)).toBe(false);
        }
    });
});

describe('RISK-pkg-builder-16 isNonEmptyString', () => {
    it('rejects non-strings', () => {
        for (const value of [null, undefined, 0, {}, []]) {
            expect(isNonEmptyString(value)).toBe(false);
        }
    });
});

describe('RISK-pkg-builder-17 isOptionalString', () => {
    it('rejects null and non-strings', () => {
        for (const value of [null, 0, false, {}, []]) {
            expect(isOptionalString(value)).toBe(false);
        }
    });
});
