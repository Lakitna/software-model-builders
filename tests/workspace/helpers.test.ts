/**
`helpers.ts` reads a spec's `styles:` argument with a scanner, not a parser: this committed
fixture is that scanner's contract — the unreadable-argument shape it must refuse.
*/
import { describe, expect, it } from 'vitest';

import { visualStyleIds } from './helpers';

// The app argument is read only by the `STYLES` branch, which none of these fixtures reach, so
// `test-pyramid` is a placeholder that stands in for all three builders.
const APP = 'test-pyramid';

const CASES: readonly (readonly [string, string[][] | undefined])[] = [
    ['styles-spread.txt', undefined],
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
