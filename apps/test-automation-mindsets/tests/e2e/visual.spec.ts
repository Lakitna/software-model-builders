import { expect, test } from '@playwright/test';
import { STORAGE_KEYS, describeStyleBaselines, waitForSettled } from '@repo/e2e-support';

import { STYLES } from '../../src/styles';
import { gotoApp } from './helpers';

/**
 * REQ-app-tam-11 — visual regression baseline.
 *
 * These snapshots describe **the build as it exists today**: a characterization baseline, not a
 * statement of desired behaviour. When a change intentionally alters rendering, re-seed them
 * deliberately with `npm run test:e2e:update` — never by hand.
 *
 * The theme is seeded into localStorage rather than clicked for the first shot, so a snapshot never
 * depends on menu interaction; the toggle inside the test is fine (it swaps CSS custom properties and
 * re-renders) and lets one test cover both themes from a single boot.
 */

test.use({ viewport: { width: 1400, height: 1000 } });

const CANVAS = '#test-automation-mindsets-container';

const PRESETS = ['Full', 'Simplified'] as const;

for (const preset of PRESETS) {
    test(`REQ-app-tam-11 preset ${preset} in light and dark`, async ({ page }) => {
        await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

        if (preset !== 'Full') {
            await page.getByLabel('Use preset').selectOption({ label: preset });
        }

        await waitForSettled(page, CANVAS);
        await expect(page.locator(CANVAS)).toHaveScreenshot(
            `preset-${preset.toLowerCase()}-light.png`
        );

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await waitForSettled(page, CANVAS);
        await expect(page.locator(CANVAS)).toHaveScreenshot(
            `preset-${preset.toLowerCase()}-dark.png`
        );
    });
}

/**
 * REQ-app-tam-12 — every style in the registry, in both themes.
 *
 * The list is the app's own registry, which is `STYLE_MENU` order — the same seven looks the other
 * builders ship. The helper owns the test titles and the `style-<id>-<theme>.png` names; the shell
 * chrome gets its own assertions in `shell.spec.ts` because a canvas screenshot cannot see the page
 * around it.
 */
describeStyleBaselines({ gotoApp, canvas: CANVAS, styles: STYLES });

/**
 * A marker on its region: the plate is the sheet's paper with the region's colour as its border, and
 * the text is the palette colour that stays legible on that ground.
 */
test('REQ-app-tam-10 a marker on its region', async ({ page }) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    await page.getByRole('button', { name: 'Add marker' }).click();
    await expect(page.locator(CANVAS)).toBeVisible();
    await page.locator(`${CANVAS} svg`).click({ position: { x: 300, y: 470 } });

    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');
    await expect(page.locator(`${CANVAS} [data-marker]`)).toHaveCount(1);

    await waitForSettled(page, CANVAS);
    await expect(page.locator(CANVAS)).toHaveScreenshot('marker-light.png');
});

/**
 * A long suite name: measured wrapping up to three lines, one plate, bounded width.
 */
test('REQ-app-tam-10 a long suite name', async ({ page }) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    await page.getByRole('button', { name: 'Add marker' }).click();
    await page.locator(`${CANVAS} svg`).click({ position: { x: 360, y: 500 } });

    const editor = page.locator('.inline-editor');
    await editor.fill('Contract tests for the checkout service and its payment adapters');
    await editor.press('Enter');
    await expect(page.locator(`${CANVAS} [data-marker]`)).toHaveCount(1);

    await waitForSettled(page, CANVAS);
    await expect(page.locator(CANVAS)).toHaveScreenshot('marker-large.png');
});

/**
 * A gradient marker: the ramp is a frame around the inset solid text pad.
 */
test('REQ-app-tam-10 a gradient marker', async ({ page }) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    await page.getByRole('button', { name: 'Add marker' }).click();
    await page.locator(`${CANVAS} svg`).click({ position: { x: 320, y: 500 } });

    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    await page.locator('#editor-toolbar .color-trigger').click();
    await page.getByRole('tab', { name: 'Gradient' }).click();
    await page.keyboard.press('Escape');
    await expect(page.locator(`${CANVAS} [data-marker-pad]`)).toHaveCount(1);

    await waitForSettled(page, CANVAS);
    await expect(page.locator(CANVAS)).toHaveScreenshot('marker-gradient.png');
});

/**
 * A dark picked fill: the ink flips to the palette's light candidate.
 */
test('REQ-app-tam-10 a dark marker fill', async ({ page }) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    await page.getByRole('button', { name: 'Add marker' }).click();
    await page.locator(`${CANVAS} svg`).click({ position: { x: 320, y: 500 } });

    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    await page.locator('#editor-toolbar .color-trigger').click();
    const hex = page.getByLabel('Hex colour');
    await hex.fill('#101010');
    await hex.press('Enter');
    await page.keyboard.press('Escape');

    await waitForSettled(page, CANVAS);
    await expect(page.locator(CANVAS)).toHaveScreenshot('marker-dark-fill.png');
});
