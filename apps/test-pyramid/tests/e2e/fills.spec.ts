/**
 * REQ-07 — per-layer fill overrides.
 */
import { expect, test, type Page } from '@playwright/test';

import { chooseStyle, gotoApp, layerFills, selectLayer, toolbar } from './helpers';

function fillSelect(page: Page) {
    // When a layer is selected the toolbar holds: preset, shape, fill.
    return toolbar(page).locator('select').nth(2);
}

/**
Set a native colour input. `fill()` support for `input[type="color"]` differs between engines,
so set the value and dispatch the same events the browser would.
*/
async function setColor(page: Page, value: string): Promise<void> {
    await page
        .locator('#editor-toolbar input[type="color"]')
        .first()
        .evaluate((element, color) => {
            const input = element as HTMLInputElement;
            input.value = color;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
        }, value);
}

test.describe('REQ-07 fill options', () => {
    test('offers style default and custom colour in a solid style', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        await expect(fillSelect(page).locator('option')).toHaveText([
            'Style default',
            'Custom color',
        ]);
    });

    test('offers hatch patterns in a pattern style', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectLayer(page, 0);

        await expect(fillSelect(page).locator('option')).toContainText([
            'Style default',
            'Custom color',
            'Diagonal hatch',
        ]);
    });

    test('offers a custom gradient in a gradient style', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);

        await expect(fillSelect(page).locator('option')).toContainText(['Custom gradient']);
    });
});

test.describe('REQ-07 overrides', () => {
    test('a custom colour paints the layer and becomes data', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        await fillSelect(page).selectOption({ label: 'Custom color' });
        await expect(page.locator('#editor-toolbar input[type="color"]')).toHaveCount(1);
        await setColor(page, '#00ff00');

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

        await setColor(page, '#123456');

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

        const stops = page.locator('#editor-toolbar input[type="color"]');
        await expect(stops).toHaveCount(3);

        await setColor(page, '#010203');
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
        await setColor(page, '#00ff00');
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#00ff00');

        await fillSelect(page).selectOption({ label: 'Style default' });
        await expect(layerFills(page).first()).toHaveAttribute('fill', paletteFill ?? '');
    });
});
