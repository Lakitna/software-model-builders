/**
 * REQ-12 — visual regression baseline.
 *
 * Characterization only: these snapshots describe today's build, not a statement of desired
 * behaviour. Re-seed them deliberately (`npm run test:e2e:update`) in a commit whose message says
 * the visual change is intentional — never as part of a refactor step.
 */
import { expect, test } from '@playwright/test';

import { STORAGE_KEYS, gotoApp } from './helpers';

const STYLES = [
    'classic',
    'draftsman',
    'contrast',
    'toon',
    'de-stijl',
    'unicorn',
    'bartosz',
] as const;

for (const id of STYLES) {
    for (const theme of ['light', 'dark'] as const) {
        test(`style ${id} in ${theme}`, async ({ page }) => {
            await gotoApp(page, {
                hash: `#s=${id}`,
                storage: { [STORAGE_KEYS.theme]: theme },
            });

            await expect(page.locator('#pyramid-container svg')).toHaveScreenshot(
                `style-${id}-${theme}.png`
            );
        });
    }
}
