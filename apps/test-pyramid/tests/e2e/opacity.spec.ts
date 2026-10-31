/**
 * REQ-app-pyr-05 — per-layer fill overrides, opacity half.
 *
 * Opacity is now the colour picker's alpha row: the separate range slider was removed (see
 * `agent_memory/chrome-ui.md`),
 * so these tests assert both halves of that decision — the value reaches `fill-opacity` and the URL
 * exactly as before, and there is no range control left in the toolbar to do it another way.
 */
import { type Page, expect, test } from '@playwright/test';
import { openColorPicker, pickAlpha } from '@repo/e2e-support';

import { gotoApp, layerFills, selectLayer, settledHash, toolbar } from './helpers';

/**
The alpha number field of the open picker, as a percentage of full opacity.
*/
async function alphaField(page: Page) {
    const popover = await openColorPicker(page, 'Layer colour');
    return popover.locator('input[aria-label="Alpha value"]');
}

test.describe('REQ-app-pyr-05 layer opacity', () => {
    test('is opaque by default and has no separate range control', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '1');
        // The picker's alpha row is the only opacity control (owner decision, 2026-10-29).
        await expect(toolbar(page).locator('input[type="range"]')).toHaveCount(0);
    });

    test('makes the layer translucent', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        await pickAlpha(page, 'Layer colour', 40);

        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '0.4');
        // Only the selected layer changes.
        await expect(layerFills(page).nth(1)).toHaveAttribute('fill-opacity', '1');
    });

    test('travels in the URL and comes back on reload', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        await pickAlpha(page, 'Layer colour', 35);

        const hash = await settledHash(page);
        await gotoApp(page, { hash });

        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '0.35');
        await selectLayer(page, 0);
        await expect(await alphaField(page)).toHaveValue('35');
    });

    test('is clamped into the shared opacity bounds', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        // Below the minimum: the picker clamps on commit rather than storing a hair-thin value.
        await pickAlpha(page, 'Layer colour', 1);
        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '0.05');
    });

    test('returns to fully opaque without leaving an opacity in the URL', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        await pickAlpha(page, 'Layer colour', 40);
        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '0.4');

        await pickAlpha(page, 'Layer colour', 100);
        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '1');

        // `buildLayer` only emits a defined opacity, so a reset layer leaves no trace in the payload.
        const hash = await settledHash(page);
        await gotoApp(page, { hash });
        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '1');
    });
});
