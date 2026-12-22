/**
 * RISK-tool-e2e-support-04 — `compareEngines` against fixed, committed fixtures.
 *
 * These six PNGs are inputs, not baselines: `diff.png` is one picture recoloured, `same.png` is
 * byte-identical in both engine folders, and `size-mismatch.png` is a 4×4 against a 5×5. They are
 * read with `readFile` through the helper's own `{engine}/{testFile}/{name}` contract, so no
 * snapshot template is involved and `--update-snapshots` cannot rewrite them.
 *
 * The app's own cross-engine case still proves `compareEngines` end-to-end on real baselines; this
 * one adds the failing capability the real baselines cannot: a difference it must report and a size
 * mismatch it must flag.
 */
import { expect, test } from '@playwright/test';

import { compareEngines } from '@repo/e2e-support';

test.describe('RISK-tool-e2e-support-04 engine-compare', () => {
    test('different images differ, identical images agree, a size mismatch is flagged', async ({
        page,
    }) => {
        const [different, identical, sizeMismatch] = await compareEngines(page, {
            baselineDirectory: new URL('__screenshots__/', import.meta.url),
            testFile: 'engine-compare',
            names: ['diff.png', 'same.png', 'size-mismatch.png'],
        });

        expect(different, 'diff.png: the same size, a recoloured block').toMatchObject({
            dimensionsMatch: true,
        });
        expect(different.ratio, 'diff.png: a recoloured block must move pixels').toBeGreaterThan(0);
        expect(identical, 'same.png: byte-identical input').toMatchObject({
            dimensionsMatch: true,
            ratio: 0,
        });
        expect(sizeMismatch.dimensionsMatch, 'size-mismatch.png: 4×4 vs 5×5').toBe(false);
    });
});
