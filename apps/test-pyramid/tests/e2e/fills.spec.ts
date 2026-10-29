/**
 * REQ-07 — per-layer fill overrides.
 *
 * The fill menu lives inside the colour picker now (see `agent_memory/chrome-ui.md`):
 * `Colour` / `Pattern` / `Gradient`
 * tabs replace the toolbar's `<select>`. Choosing a fill kind is structural — it rewrites the layer
 * and the app re-renders — so the popover closes; colours keep it open.
 */
import { type Page, expect, test } from '@playwright/test';
import { pickColor } from '@repo/e2e-support';

import { chooseStyle, gotoApp, layerFills, selectLayer, toolbar } from './helpers';

/**
Open the selected layer's picker. Its accessible name changes with the fill (colour vs pattern), so
this takes the visible trigger rather than a name.
*/
async function openPicker(page: Page) {
    await toolbar(page).locator('.color-trigger:visible').first().click();
    const popover = page.locator('.color-popover');
    await expect(popover).toBeVisible();
    return popover;
}

async function chooseFill(
    page: Page,
    tab: 'Colour' | 'Pattern' | 'Gradient',
    chip: string
): Promise<void> {
    const popover = await openPicker(page);
    await popover.getByRole('tab', { name: tab }).click();
    await popover.locator(`.color-fill-chip[aria-label="${chip}"]`).click();
    // The popover stays open — a hatch is the start of dressing it — so commit with Escape.
    await expect(popover).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.color-popover')).toHaveCount(0);
}

function colorTriggers(page: Page) {
    return toolbar(page).locator('.color-trigger');
}

test.describe('REQ-07 overrides', () => {
    test('a custom colour paints the layer and becomes data', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        await expect(colorTriggers(page)).toHaveCount(1);

        // Typing a colour is what makes the layer "custom" — there is no separate menu entry.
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

        await chooseFill(page, 'Pattern', 'Diagonal hatch');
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

        await chooseFill(page, 'Gradient', 'Custom gradient');
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');

        // One picker per stop, and no solid-colour picker while the gradient is in play.
        const stops = await page.locator('#pyramid-container #pyr-grad-0 stop').count();
        expect(stops).toBeGreaterThanOrEqual(2);
        await expect(colorTriggers(page).filter({ hasNot: page.locator('[hidden]') })).toHaveCount(
            stops
        );

        await pickColor(page, 'Gradient start', '#010203');
        await expect(page.locator('#pyramid-container #pyr-grad-0 stop').first()).toHaveAttribute(
            'stop-color',
            '#010203'
        );
    });

    test("the gradient tab offers the style's own gradients", async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);

        await chooseFill(page, 'Gradient', 'Gradient 1');

        // Picking a style gradient writes its stops onto the layer, which paints through the def.
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');
        const hash = await page.evaluate(() => globalThis.location.hash);
        expect(hash).toContain('p=');
    });

    test('style default removes the override', async ({ page }) => {
        await gotoApp(page, { hash: '#s=bartosz' });
        await selectLayer(page, 0);
        const paletteFill = await layerFills(page).first().getAttribute('fill');

        await pickColor(page, 'Layer colour', '#00ff00');
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#00ff00');

        const popover = await openPicker(page);
        await popover.locator('.color-fill-default').click();
        await expect(popover).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);
        await expect(layerFills(page).first()).toHaveAttribute('fill', paletteFill ?? '');
    });

    test('choosing a hatch leaves the popover open and applies on close', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectLayer(page, 0);
        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Pattern' }).click();

        await popover.locator('.color-fill-chip[aria-label="Cross hatch"]').click();

        // The canvas repaints immediately, and the popover stays open so the hatch can be tinted.
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-pat-0)');
        await expect(popover).toBeVisible();
        await expect(popover.locator('input[aria-label="Hue"]')).toBeVisible();

        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-pat-0)');
    });

    test('a fill tab always leaves its own kind applied', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);
        const popover = await openPicker(page);

        // Each tab applies its own kind as soon as it is chosen; nothing waits for a commit.
        await popover.getByRole('tab', { name: 'Pattern' }).click();
        await page.keyboard.press('Escape');
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-pat-0)');

        const again = await openPicker(page);
        await expect(again.getByRole('tab', { name: 'Pattern' })).toHaveAttribute(
            'aria-selected',
            'true'
        );
        await again.getByRole('tab', { name: 'Colour' }).click();
        await page.keyboard.press('Escape');
        await expect(layerFills(page).first()).not.toHaveAttribute('fill', /url\(/u);

        const third = await openPicker(page);
        await third.getByRole('tab', { name: 'Gradient' }).click();
        await page.keyboard.press('Escape');
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');
    });

    test('the pattern tab tints, previews the hatch and can go back to solid', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectLayer(page, 0);
        await chooseFill(page, 'Pattern', 'Diagonal hatch');

        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Pattern' }).click();

        // The colour editor is shared, so the hatch can be tinted without leaving this tab.
        await expect(popover.locator('input[aria-label="Hue"]')).toBeVisible();
        // And the preview shows the hatch rather than a solid block: the pattern is a mask built
        // from the same tile the canvas paints, applied to the swatch's paint layer.
        const previewMask = await popover
            .locator('.color-preview-swatch')
            .evaluate((element) =>
                getComputedStyle(element, '::after').getPropertyValue('mask-image')
            );
        expect(previewMask).toContain('data:image/svg');

        // Tint changes must not flatten it back to a solid block: the Pattern tab always previews a
        // pattern.
        await popover.locator('input[aria-label="Hue"]').fill('120');
        const tintedMask = await popover
            .locator('.color-preview-swatch')
            .evaluate((element) =>
                getComputedStyle(element, '::after').getPropertyValue('mask-image')
            );
        expect(tintedMask).toContain('data:image/svg');

        // The Colour tab's one chip is the way back to a solid fill; closing commits.
        await popover.getByRole('tab', { name: 'Colour' }).click();
        await popover.locator('.color-fill-chip[aria-label="Custom color"]').click();
        await expect(popover).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);
        await expect(layerFills(page).first()).not.toHaveAttribute('fill', /url\(/u);
    });
});
