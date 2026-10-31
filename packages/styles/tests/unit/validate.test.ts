/**
 * Contract tests for the parameterized validator (REQ-pkg-styles-07 contrast claims).
 * The apps' own `tests/unit/validate.test.ts` keep asserting against their real style data;
 * this file pins the shared loop: exemption, thresholds, strictText gating and message shape.
 */
import { describe, expect, it } from 'vitest';

import { type ValidationConfig, createStyleValidator, validateStyleAgainst } from '../../src/index';

interface FakeStyle {
    id: string;
}

/**
 * 'outlined' is exempt (boundaries carried by rules); 'plain' has one white-on-white fill in
 * light (fails 3:1) and a passing white-on-black one in dark, plus a failing text pair per
 * theme that only matters under strictText.
 */
const config: ValidationConfig<FakeStyle> = {
    fills(style, theme) {
        if (style.id === 'outlined') {
            return;
        }
        return {
            label: 'layer fill',
            ground: theme === 'light' ? '#ffffff' : '#000000',
            colors: ['#ffffff'],
        };
    },
    textPairs(_style, theme) {
        return [
            [
                'notes vs ground',
                theme === 'light' ? '#ffffff' : '#777777',
                theme === 'light' ? '#ffffff' : '#000000',
            ],
        ];
    },
};

const plain: FakeStyle = { id: 'plain' };
const outlined: FakeStyle = { id: 'outlined' };

describe('REQ-pkg-styles-07 validateStyleAgainst', () => {
    it('skips the fill check when boundaries are exempt', () => {
        expect(validateStyleAgainst(outlined, config, { strictText: false })).toEqual([]);
    });

    it('reports fills below 3:1 against the ground', () => {
        const issues = validateStyleAgainst(plain, config, { strictText: false });
        expect(issues).toHaveLength(1);
        expect(issues[0]).toEqual({
            style: 'plain',
            theme: 'light',
            what: 'layer fill #1 vs ground',
            ratio: 1,
            required: 3,
        });
    });

    it('ignores text pairs unless strictText', () => {
        const issues = validateStyleAgainst(plain, config, { strictText: false });
        expect(issues.every((issue) => issue.required !== 7)).toBe(true);
    });

    it('reports text pairs below 7:1 when strictText, in both themes', () => {
        const issues = validateStyleAgainst(plain, config, { strictText: true });
        const text = issues.filter((issue) => issue.required === 7);
        expect(text.map((issue) => issue.theme)).toEqual(['light', 'dark']);
        expect(text.map((issue) => issue.what)).toEqual(['notes vs ground', 'notes vs ground']);
    });
});

/**
The factory is what each app binds: same loop, same thresholds, only the two callbacks differ. The
rule worth pinning here is that `contrast` is the strict-text style and nothing else is.
*/
describe('REQ-pkg-styles-07 createStyleValidator', () => {
    const plainStyle = { id: 'plain' };
    const contrastStyle = { id: 'contrast' };
    const validator = createStyleValidator({
        styles: [plainStyle, contrastStyle],
        fills(_style, theme) {
            return {
                label: 'fill',
                ground: theme === 'light' ? '#ffffff' : '#000000',
                colors: ['#ffffff'],
            };
        },
        textPairs(_style, theme) {
            return [
                [
                    'text vs ground',
                    theme === 'light' ? '#777777' : '#ffffff',
                    theme === 'light' ? '#ffffff' : '#000000',
                ],
            ];
        },
    });

    it('runs the fill check alone unless strict text is asked for', () => {
        const issues = validator.validateStyle(plainStyle, false);

        expect(issues).toHaveLength(1);
        expect(issues[0]?.required).toBe(3);
    });

    it('adds the 7:1 text check for one style when asked', () => {
        expect(validator.validateStyle(plainStyle, true)).toHaveLength(2);
    });

    it('holds the `contrast` style to AAA text and no other', () => {
        const strict = validator
            .validateAllStyles()
            .filter((issue) => issue.required === 7)
            .map((issue) => issue.style);

        // The pair fails in the light theme only, so one issue — and only from `contrast`.
        expect(strict).toEqual(['contrast']);
    });
});
