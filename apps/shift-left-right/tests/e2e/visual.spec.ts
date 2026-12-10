import { expect, test } from '@playwright/test';

import { describeStyleBaselines, expectSettledScreenshot } from '@repo/e2e-support';

import { STYLES } from '../../src/styles';
import { STORAGE_KEYS, applyPreset, gotoApp } from './helpers';

/**
 * RISK-app-slr-34 — visual regression baseline.
 *
 * These snapshots describe **the build as it exists today**: they are a characterization baseline,
 * not a statement of desired behaviour. When a change intentionally alters rendering, re-seed them
 * deliberately with `npm run test:e2e:update` — do not "fix" them by hand.
 *
 * The theme and style are seeded into localStorage rather than clicked, so a snapshot never depends
 * on menu interaction or on the timing of an asynchronous font load. The theme *toggle* inside a
 * test is fine — it swaps CSS custom properties and re-renders, with no font work — and is what lets
 * one test cover both themes from a single boot.
 */

// Tall enough for the plot *and* the legend, so no snapshot depends on scroll position or on what
// happens to sit below the fold in the default 720px viewport.
test.use({ viewport: { width: 1400, height: 1200 } });

const CANVAS = '#graph-container';

const PRESETS = ['Schematic', 'Detailed', 'Empty'] as const;

test.describe('RISK-app-slr-34 visual baseline: the three presets', () => {
    for (const preset of PRESETS) {
        test(`preset ${preset} in light and dark`, async ({ page }) => {
            await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

            await applyPreset(page, preset);
            await expectSettledScreenshot(page, CANVAS, `preset-${preset.toLowerCase()}-light.png`);

            await page.locator('#btn-theme').click();
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
            await expectSettledScreenshot(page, CANVAS, `preset-${preset.toLowerCase()}-dark.png`);
        });
    }
});

test.describe('RISK-app-slr-34 visual baseline: the seven styles', () => {
    describeStyleBaselines({ gotoApp, canvas: CANVAS, styles: STYLES });
});
