/**
 * RISK-app-pyr-24 — per-layer fill overrides, opacity half.
 *
 * Opacity is now the colour picker's alpha row: the separate range slider was removed (see
 * `agent_memory/chrome-ui.md`),
 * so these tests assert both halves of that decision — the value reaches `fill-opacity` and the URL
 * exactly as before, and there is no range control left in the toolbar to do it another way.
 */
import { type Page, expect, test } from '@playwright/test';
import { colorTrigger, openColorPicker, pickAlpha } from '@repo/e2e-support';

import { gotoApp, layerFills, selectLayer, settledHash, toolbar } from './helpers';

/**
The alpha number field of the open picker, as a percentage of full opacity.
*/
async function alphaField(page: Page) {
    const popover = await openColorPicker(page, 'Layer colour');
    return popover.locator('input[aria-label="Alpha value"]');
}

test.describe('RISK-app-pyr-24 layer opacity', () => {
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

    test('a gradient layer keeps the alpha it is given', async ({ page }) => {
        // `#s=unicorn` boots layer 0 on a solid fill, so the Gradient tab is what makes it a
        // gradient; only then does the trigger's name change and the alpha row meet a gradient.
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);

        const popover = await openColorPicker(page, 'Layer colour');
        await popover.getByRole('tab', { name: 'Gradient' }).click();
        await page.keyboard.press('Escape');

        await expect(colorTrigger(page, 'Gradient colour')).toHaveCount(1);
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');

        await pickAlpha(page, 'Gradient colour', 40);
        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '0.4');
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');

        const hash = await settledHash(page);
        await gotoApp(page, { hash });
        await selectLayer(page, 0);

        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');
        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '0.4');
    });
});
