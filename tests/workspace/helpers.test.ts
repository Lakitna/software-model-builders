/**
`helpers.ts` reads a spec's `styles:` argument with a scanner, not a parser: these committed
fixtures are that scanner's contract — the four shapes it must read or refuse.
*/
import { describe, expect, it } from 'vitest';

import { nonEmpty, visualStyleIds } from './helpers';

// The app argument is read only by the `STYLES` branch, which none of these fixtures reach, so
// `test-pyramid` is a placeholder that stands in for all three builders.
const APP = 'test-pyramid';

const CASES: readonly (readonly [string, string[][] | undefined])[] = [
    ['styles-spread.txt', undefined],
    ['styles-empty.txt', [[]]],
    ['styles-literal.txt', [['classic']]],
    ['styles-call.txt', undefined],
];

describe('the visual styles reader reads a styles argument, or refuses it', () => {
    it.each(CASES)('%s resolves as its shape allows', (fixture, expected) => {
        const ids = visualStyleIds(APP, `tests/workspace/fixtures/${fixture}`);

        if (expected === undefined) {
            expect(ids).toBeUndefined();

            return;
        }

        expect(ids).toEqual(expected);
    });
});

describe('the non-empty helper asserts a gate has a subject', () => {
    it('returns the items unchanged, in order', () => {
        const items = ['beta', 'alpha', 'gamma'];

        expect(nonEmpty(items, 'apps')).toEqual(items);
    });

    it('throws an error naming the collection it was given', () => {
        expect(() => nonEmpty([], 'apps with a style registry')).toThrow(
            /the workspace tier found no apps with a style registry/u
        );
    });
});
