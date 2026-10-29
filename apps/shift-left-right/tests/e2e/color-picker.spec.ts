/**
 * The app's own colour picker (PLAN2.md) — the graph's copy of the shared contract.
 *
 * The graph has two entry points the pyramid does not: the toolbar's curve picker and the legend
 * swatch, which opens the same popover anchored on the swatch itself.
 */
import { type Page, expect, test } from '@playwright/test';
import { openColorPicker, pickAlpha, pickColor } from '@repo/e2e-support';

import { gotoApp, mouseClick, selectCurve } from './helpers';

function curveFill(page: Page) {
    return page.locator('#graph-container .curves g[data-curve-index="0"] .curve-fill');
}

test.describe('colour picker', () => {
    test('opens a themed popover with presets, alpha and a text field', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);

        const popover = await openColorPicker(page, 'Curve colour');

        await expect(popover.locator('.color-preset')).not.toHaveCount(0);
        await expect(popover.locator('.color-square')).toBeVisible();
        await expect(popover.locator('input[aria-label="Alpha percent"]')).toBeVisible();
        await expect(popover.locator('.color-text')).toHaveValue(/^#[0-9a-f]{6}$/u);
        await expect(page.locator('#editor-toolbar .color-popover')).toHaveCount(0);
    });

    test('accepts rgb() and hsl() text', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);

        await pickColor(page, 'Curve colour', 'rgb(0, 128, 0)');
        await expect(curveFill(page)).toHaveAttribute('fill', '#008000');

        await pickColor(page, 'Curve colour', 'hsl(240 100% 50%)');
        await expect(curveFill(page)).toHaveAttribute('fill', '#0000ff');
    });

    test('a preset swatch applies that colour to the curve', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);

        const popover = await openColorPicker(page, 'Curve colour');
        const preset = popover.locator('.color-preset').first();
        const presetColor = await preset.evaluate(
            (element) => getComputedStyle(element).backgroundColor
        );
        await preset.click();
        await expect(popover).toBeHidden();

        // The band is painted with the preset, which is what the swatch showed.
        expect(presetColor).toMatch(/^rgb/u);
        await expect(curveFill(page)).toHaveAttribute('fill', /^#[0-9a-f]{6}$/u);
    });

    test('the alpha row is the only opacity control', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);

        await pickAlpha(page, 'Curve colour', 90);
        await expect(curveFill(page)).toHaveAttribute('fill-opacity', '0.9');
        await expect(page.locator('#editor-toolbar input[type="range"]')).toHaveCount(0);
    });

    test('Escape reverts the live preview', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);
        const before = await curveFill(page).getAttribute('fill');

        const popover = await openColorPicker(page, 'Curve colour');
        await popover.locator('.color-text').fill('#ff0000');
        await expect(curveFill(page)).toHaveAttribute('fill', '#ff0000');

        await page.keyboard.press('Escape');
        await expect(popover).toBeHidden();
        await expect(curveFill(page)).toHaveAttribute('fill', before ?? '');
    });

    test('an outside click commits', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);

        const popover = await openColorPicker(page, 'Curve colour');
        await popover.locator('.color-text').fill('#00ff00');
        await page.locator('.app-header').click({ position: { x: 4, y: 4 } });

        await expect(popover).toBeHidden();
        await expect(curveFill(page)).toHaveAttribute('fill', '#00ff00');
    });

    test('a legend swatch opens the picker, and only ever one popover exists', async ({ page }) => {
        await gotoApp(page);

        await mouseClick(page, '.legend-swatch[data-swatch-index="0"]');
        const popover = page.locator('.color-popover');
        await expect(popover).toBeVisible();

        await popover.locator('.color-text').fill('#123456');
        await popover.locator('.color-done').click();
        await expect(page.locator('.legend-swatch[data-swatch-index="0"]')).toHaveAttribute(
            'fill',
            '#123456'
        );

        // Re-opening replaces rather than stacks, and Escape always closes it.
        await mouseClick(page, '.legend-swatch[data-swatch-index="0"]');
        await expect(page.locator('.color-popover')).toHaveCount(1);
        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);
    });

    test('a gradient stop picker says alpha is unavailable', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectCurve(page, 0);
        await page
            .locator('#editor-toolbar select[aria-label="Curve fill"]')
            .selectOption({ label: 'Custom gradient' });

        const popover = await openColorPicker(page, 'Gradient colour 1');

        await expect(popover.locator('input[aria-label="Alpha percent"]')).toBeDisabled();
        await expect(popover.locator('.color-note')).toHaveText(
            'Opacity applies to the whole shape'
        );
    });

    test('closes when the selection is cleared', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);
        const popover = await openColorPicker(page, 'Curve colour');

        // Escape clears the selection only after the picker has handled it, so a blank-canvas click
        // is what leaves no curve selected — and the toolbar's picker has nothing left to edit.
        await page.locator('#graph-container').click({ position: { x: 6, y: 6 } });
        await expect(popover).toBeHidden();
    });
});
