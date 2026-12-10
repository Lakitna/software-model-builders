import { expect, test } from '@playwright/test';
import { STORAGE_KEYS, describeStyleBaselines, expectSettledScreenshot } from '@repo/e2e-support';

import { STYLES } from '../../src/styles';
import { gotoApp } from './helpers';

/**
 * RISK-app-tam-54 — visual regression baseline.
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
    test(`RISK-app-tam-54 preset ${preset} in light and dark`, async ({ page }) => {
        await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

        if (preset !== 'Full') {
            await page.getByLabel('Use preset').selectOption({ label: preset });
        }

        await expectSettledScreenshot(page, CANVAS, `preset-${preset.toLowerCase()}-light.png`);

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expectSettledScreenshot(page, CANVAS, `preset-${preset.toLowerCase()}-dark.png`);
    });
}

/**
 * RISK-app-tam-54 — every style in the registry, in both themes.
 *
 * The list is the app's own registry, which is `STYLE_MENU` order — the same seven looks the other
 * builders ship. The helper owns the test titles and the `style-<id>-<theme>.png` names; the shell
 * chrome gets its own assertions in `shell.spec.ts` because a canvas screenshot cannot see the page
 * around it.
 */
describeStyleBaselines({ gotoApp, canvas: CANVAS, styles: STYLES });

/**
 * A selected marker on a loud dark sheet: the arrow control beside the plate and the handle on the
 * leader's tip are the two affordances a viewer is asked to judge legible, and unicorn in dark is
 * the fill the owner keeps being asked to eyeball. Seeded rather than toggled so the shot never
 * depends on menu interaction, and the leader is pulled from the arrow control rather than the
 * plate's 2 px border band, which selects the region instead on Firefox.
 */
test('RISK-app-tam-54 a selected marker in dark mode', async ({ page }) => {
    await gotoApp(page, {
        storage: { [STORAGE_KEYS.style]: 'unicorn', [STORAGE_KEYS.theme]: 'dark' },
    });
    await expect(page.locator('html')).toHaveAttribute('data-style', 'unicorn');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.getByRole('button', { name: 'Add marker' }).click();
    await page.locator(`${CANVAS} svg`).click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const svg = page.locator(`${CANVAS} svg`);
    const marker = svg.locator('[data-marker]');
    const control = svg.locator('[data-marker-arrow-arm]').first();
    await expect(control).toBeVisible();
    const controlBox = await control.boundingBox();
    if (controlBox === null) {
        throw new Error('the arrow control has no box');
    }

    // The control arms the next press, which sets the leader's tip 80 px to its right and leaves
    // the marker selected, so the control, the leader and its tip handle all paint.
    await page.mouse.click(
        controlBox.x + controlBox.width / 2,
        controlBox.y + controlBox.height / 2
    );
    await page.mouse.click(
        controlBox.x + controlBox.width / 2 + 80,
        controlBox.y + controlBox.height / 2
    );

    await expect(marker.locator('[data-marker-leader] line')).toHaveCount(2);
    await expect(svg.locator('[data-marker-leader-grip]')).toBeVisible();
    await expect(control).toBeVisible();

    await expectSettledScreenshot(page, CANVAS, 'marker-selected-dark.png');
});
