/**
 * REQ-07 — per-layer fill overrides.
 *
 * Colours are picked with the app's own picker (`@repo/ui`), whose trigger carries the accessible
 * name the flow needs: `Layer colour` for a solid layer, `Pattern colour` once it hatches, and one
 * `Gradient …` trigger per stop of a custom gradient.
 */
import { type Page, expect, test } from '@playwright/test';
import { pickColor } from '@repo/e2e-support';

import { chooseStyle, gotoApp, layerFills, selectLayer, toolbar } from './helpers';

function fillSelect(page: Page) {
    // When a layer is selected the toolbar holds: preset, shape, fill.
    return toolbar(page).locator('select').nth(2);
}

function colorTriggers(page: Page) {
    return toolbar(page).locator('.color-trigger');
}

test.describe('REQ-07 overrides', () => {
    test('a custom colour paints the layer and becomes data', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        await fillSelect(page).selectOption({ label: 'Custom color' });
        await expect(colorTriggers(page)).toHaveCount(1);
        await pickColor(page, 'Layer colour', '#00ff00');

        await expect(layerFills(page).first()).toHaveAttribute('fill', '#00ff00');

        // The override travels with the layer across styles.
        await chooseStyle(page, 'Bartosz');
        await selectLayer(page, 0);
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#00ff00');
    });

    test('picking a colour on a hatched layer tints the hatch', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectLayer(page, 0);

        await fillSelect(page).selectOption({ label: 'Diagonal hatch' });
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-pat-0)');

        await pickColor(page, 'Pattern colour', '#123456');

        await expect(page.locator('#pyramid-container #pyr-pat-0 path')).toHaveAttribute(
            'stroke',
            '#123456'
        );
        // Still a hatch, never flattened to a solid fill.
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-pat-0)');
    });

    test('a custom gradient seeds its stops from the style and edits them', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);

        await fillSelect(page).selectOption({ label: 'Custom gradient' });
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');

        // One picker per stop, and no solid-colour picker while the gradient is in play.
        await expect(colorTriggers(page)).toHaveCount(3);

        await pickColor(page, 'Gradient start', '#010203');
        await expect(page.locator('#pyramid-container #pyr-grad-0 stop').first()).toHaveAttribute(
            'stop-color',
            '#010203'
        );
    });

    test('style default removes the override', async ({ page }) => {
        await gotoApp(page, { hash: '#s=bartosz' });
        await selectLayer(page, 0);
        const paletteFill = await layerFills(page).first().getAttribute('fill');

        await fillSelect(page).selectOption({ label: 'Custom color' });
        await pickColor(page, 'Layer colour', '#00ff00');
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#00ff00');

        await fillSelect(page).selectOption({ label: 'Style default' });
        await expect(layerFills(page).first()).toHaveAttribute('fill', paletteFill ?? '');
    });
});
