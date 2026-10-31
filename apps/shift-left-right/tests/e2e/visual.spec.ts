import { expect, test } from '@playwright/test';

import { compareEngines } from '@repo/e2e-support';

import { STORAGE_KEYS, applyPreset, gotoApp } from './helpers';

/**
 * REQ-app-slr-08 — visual regression baseline.
 *
 * These snapshots describe **the build as it exists today**: they are a characterization baseline,
 * not a statement of desired behaviour. When a change intentionally alters rendering, re-seed them
 * deliberately with `npm run test:e2e:update` — do not "fix" them by hand.
 *
 * The theme and style are seeded into localStorage rather than clicked, so a snapshot never depends
 * on menu interaction or on the timing of an asynchronous font load. The theme *toggle* inside a
 * test is fine — it swaps CSS custom properties and re-renders, with no font work — and is what lets
 * one test cover both themes from a single boot.
 *
 * The cross-engine comparison used to be one test per screenshot (20 of them). It is file-to-file
 * work with a single browser page, so it is now ONE test: same assertions, one boot, and a failure
 * message that names every screenshot that drifted.
 */

// Tall enough for the plot *and* the legend, so no snapshot depends on scroll position or on what
// happens to sit below the fold in the default 720px viewport.
test.use({ viewport: { width: 1400, height: 1200 } });

const CANVAS = '#graph-container';

const PRESETS = ['Schematic', 'Detailed', 'Empty'] as const;
const MAX_CROSS_BROWSER_DIFF_RATIO = 0.03;
const PIXEL_CHANNEL_THRESHOLD = 24;

/**
Menu label paired with the public style id — the id is what travels in URLs and localStorage.
*/
const STYLES = [
    { id: 'classic', name: 'Classic' },
    { id: 'draftsman', name: 'Draftsman' },
    { id: 'contrast', name: 'High contrast' },
    { id: 'toon', name: 'Cartoon' },
    { id: 'de-stijl', name: 'De Stijl' },
    { id: 'unicorn', name: 'Unicorn' },
    { id: 'bartosz', name: 'Bartosz' },
] as const;

test.describe('REQ-app-slr-08 visual baseline: the three presets', () => {
    for (const preset of PRESETS) {
        test(`preset ${preset} in light and dark`, async ({ page }) => {
            await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

            await applyPreset(page, preset);
            await expect(page.locator(CANVAS)).toHaveScreenshot(
                `preset-${preset.toLowerCase()}-light.png`
            );

            await page.locator('#btn-theme').click();
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
            await expect(page.locator(CANVAS)).toHaveScreenshot(
                `preset-${preset.toLowerCase()}-dark.png`
            );
        });
    }
});

test.describe('REQ-app-slr-08 visual baseline: the seven styles', () => {
    for (const style of STYLES) {
        test(`style ${style.name} in light and dark`, async ({ page }) => {
            await gotoApp(page, {
                storage: { [STORAGE_KEYS.style]: style.id, [STORAGE_KEYS.theme]: 'light' },
            });
            await expect(page.locator('html')).toHaveAttribute('data-style', style.id);
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
            await expect(page.locator(CANVAS)).toHaveScreenshot(`style-${style.id}-light.png`);

            await page.locator('#btn-theme').click();
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
            await expect(page.locator(CANVAS)).toHaveScreenshot(`style-${style.id}-dark.png`);
        });
    }
});

const SCREENSHOT_NAMES = [
    ...PRESETS.flatMap((preset) => [
        `preset-${preset.toLowerCase()}-light.png`,
        `preset-${preset.toLowerCase()}-dark.png`,
    ]),
    ...STYLES.flatMap((style) => [`style-${style.id}-light.png`, `style-${style.id}-dark.png`]),
];

test.describe('REQ-app-slr-08 / REQ-09 / REQ-pkg-e2e-07 cross-browser visual comparison', () => {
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
