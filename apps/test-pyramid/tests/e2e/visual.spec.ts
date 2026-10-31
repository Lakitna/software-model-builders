/**
 * REQ-app-pyr-06 — visual regression baseline.
 *
 * Characterization only: these snapshots describe today's build, not a statement of desired
 * behaviour. Re-seed them deliberately (`npm run test:e2e:update`) in a commit whose message says
 * the visual change is intentional — never as part of a refactor step.
 *
 * ONE TEST PER STYLE, with both themes inside it: the theme toggle only swaps CSS custom properties
 * and re-renders, so a second boot per theme bought nothing but a page load. Each style still gets
 * its own test — and its own baseline files — so a red names the style that moved.
 *
 * The snapshots live per engine:
 * `__screenshots__/chromium|firefox/visual.spec.ts/`. Chromium and Firefox rasterise text and shape
 * edges differently, so each engine is compared with its own committed baseline — and the last test
 * here pins that the two engines stay close to each other, which is the claim those two sets of
 * baselines make together. It is file-to-file work with a single page, so it runs ONCE (Chromium).
 */
import { expect, test } from '@playwright/test';

import { compareEngines } from '@repo/e2e-support';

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

const CANVAS = '#pyramid-container svg';

const THEMES = ['light', 'dark'] as const;
const MAX_CROSS_BROWSER_DIFF_RATIO = 0.03;
const PIXEL_CHANNEL_THRESHOLD = 24;

for (const id of STYLES) {
    test(`style ${id} in light and dark`, async ({ page }) => {
        await gotoApp(page, { hash: `#s=${id}`, storage: { [STORAGE_KEYS.theme]: 'light' } });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        await expect(page.locator(CANVAS)).toHaveScreenshot(`style-${id}-light.png`);

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(page.locator(CANVAS)).toHaveScreenshot(`style-${id}-dark.png`);
    });
}

const SCREENSHOT_NAMES = STYLES.flatMap((id) => THEMES.map((theme) => `style-${id}-${theme}.png`));

test.describe('REQ-app-pyr-06 / REQ-09 / REQ-pkg-e2e-07 cross-browser visual comparison', () => {
    test('chromium and firefox agree on every baseline', async ({ browserName, page }) => {
        // One page, one boot: this is file-to-file work, and it runs once rather than per engine.
        test.skip(browserName !== 'chromium', 'Cross-browser comparisons run once, in Chromium.');

        const results = await compareEngines(page, {
            baselineDirectory: new URL('__screenshots__/', import.meta.url),
            testFile: 'visual.spec.ts',
            names: SCREENSHOT_NAMES,
            channelThreshold: PIXEL_CHANNEL_THRESHOLD,
        });

        for (const result of results) {
            expect.soft(result.dimensionsMatch, `${result.name}: dimensions must match`).toBe(true);
            expect
                .soft(
                    result.ratio,
                    `${result.name}: ${(result.ratio * 100).toFixed(2)}% of pixels differ by more than ${String(PIXEL_CHANNEL_THRESHOLD)} per channel`
                )
                .toBeLessThanOrEqual(MAX_CROSS_BROWSER_DIFF_RATIO);
        }
    });
});
