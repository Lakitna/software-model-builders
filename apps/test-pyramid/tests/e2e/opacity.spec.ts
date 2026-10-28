/**
 * REQ-07 — per-layer fill overrides, opacity half.
 *
 * The hatch/gradient half of REQ-07 lives in `fills.spec.ts`. Opacity arrived with the 2026-10-28
 * decision that both builders handle a shape's fill identically, so it is asserted here the same way
 * the graph asserts curve opacity: the control exists, it changes the rendered `fill-opacity`, and
 * the value travels in the URL.
 */
import { type Locator, type Page, expect, test } from '@playwright/test';

import { gotoApp, layerFills, selectLayer, settledHash, toolbar } from './helpers';

function opacitySlider(page: Page): Locator {
    return toolbar(page).locator('input[type="range"][aria-label="Layer opacity"]');
}

/**
Move a range input the way a drag would. `fill()` does not work on every engine's range input.
*/
async function setOpacity(control: Locator, value: number): Promise<void> {
    await control.evaluate((element, next) => {
        if (!(element instanceof HTMLInputElement)) {
            throw new TypeError('the opacity control is not an input');
        }
        element.value = String(next);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
}

test.describe('REQ-07 layer opacity', () => {
    test('is opaque by default and only shows the control for a selected layer', async ({
        page,
    }) => {
        await gotoApp(page);

        // The layer segment is collapsed until something is selected.
        await expect(opacitySlider(page)).toHaveCount(0);

        await selectLayer(page, 0);
        await expect(opacitySlider(page)).toHaveCount(1);
        await expect(opacitySlider(page)).toHaveValue('1');
        // Absent opacity means fully opaque, so the path says so explicitly.
        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '1');
    });

    test('makes the layer translucent', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        await setOpacity(opacitySlider(page), 0.4);

        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '0.4');
        // Only the selected layer changes.
        await expect(layerFills(page).nth(1)).toHaveAttribute('fill-opacity', '1');
    });

    test('travels in the URL and comes back on reload', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        await setOpacity(opacitySlider(page), 0.35);

        const hash = await settledHash(page);
        await gotoApp(page, { hash });

        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '0.35');
        await selectLayer(page, 0);
        await expect(opacitySlider(page)).toHaveValue('0.35');
    });

    test('is clamped into the shared opacity bounds', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        // Below the minimum: the control clamps on commit rather than storing a hair-thin value.
        await setOpacity(opacitySlider(page), 0.01);
        await expect(layerFills(page).first()).toHaveAttribute('fill-opacity', '0.05');
    });
});
