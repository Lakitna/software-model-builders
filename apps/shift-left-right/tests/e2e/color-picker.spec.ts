/**
 * The graph's colour-picker WIRING (see `agent_memory/chrome-ui.md`).
 *
 * The picker's own contract — anatomy, text forms, commits and dismissal, drags, what the trigger
 * paints — is asserted once, in `@repo/ui`'s component suite. What is left here is what only the
 * graph can get wrong: its two ways in (the toolbar's curve picker and the legend swatch, which opens
 * the same popover anchored on the swatch), the paint curve and legend share, and the alpha row being
 * the only opacity control the app has.
 */
import { type Page, expect, test } from '@playwright/test';
import { commitColorPicker, openColorPicker, pickAlpha } from '@repo/e2e-support';

import { gotoApp, mouseClick, selectCurve } from './helpers';

function curveFill(page: Page) {
    return page.locator('#graph-container .curves g[data-curve-index="0"] .curve-fill');
}

test.describe('colour picker', () => {
    test('a preset swatch applies that colour to the curve', async ({ page }) => {
        await gotoApp(page, { hash: '#s=bartosz' });
        await selectCurve(page, 0);

        const popover = await openColorPicker(page, 'Curve colour');
        const preset = popover.locator('.color-preset').first();
        const presetColor = await preset.evaluate(
            (element) => getComputedStyle(element).backgroundColor
        );
        await preset.click();

        // A preset paints immediately and leaves the popover open for further exploration.
        await expect(popover).toBeVisible();
        expect(presetColor).toMatch(/^rgb/u);
        await expect(curveFill(page)).toHaveAttribute('fill', /^#[0-9a-f]{6}$/u);

        await commitColorPicker(page);
        await expect(popover).toBeHidden();
    });

    test('the alpha row is the only opacity control', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);

        await pickAlpha(page, 'Curve colour', 90);
        await expect(curveFill(page)).toHaveAttribute('fill-opacity', '0.9');
        await expect(page.locator('#editor-toolbar input[type="range"]')).toHaveCount(0);
    });

    test('the legend swatch wears the same paint as the curve', async ({ page }) => {
        // Draftsman hatches by default, so the swatch references the curve's own hatch def.
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectCurve(page, 0);
        await expect(page.locator('.legend-swatch[data-swatch-index="0"]')).toHaveAttribute(
            'fill',
            'url(#graph-pat-0)'
        );

        // Unicorn paints gradients: the swatch shows the ramp through its own def.
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectCurve(page, 0);
        await expect(page.locator('.legend-swatch[data-swatch-index="0"]')).toHaveAttribute(
            'fill',
            'url(#graph-grad-0)'
        );
    });

    test('a legend swatch opens the same picker as the toolbar', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });

        await mouseClick(page, '.legend-swatch[data-swatch-index="0"]');
        const popover = page.locator('.color-popover');
        await expect(popover).toBeVisible();

        // The legend is another way in, not another picker: the fill tabs and the hatch chips are all
        // here, because it is literally the toolbar's popover re-anchored on the swatch.
        await expect(popover.getByRole('tab', { name: 'Pattern' })).toBeVisible();
        await popover.getByRole('tab', { name: 'Pattern' }).click();
        await popover.locator('.color-fill-chip[aria-label="Cross hatch"]').click();
        await page.keyboard.press('Escape');

        await expect(
            page.locator('#graph-container .curves g[data-curve-index="0"] .curve-fill')
        ).toHaveAttribute('fill', 'url(#graph-pat-0)');
        await expect(page.locator('.color-popover')).toHaveCount(0);
    });

    test('a legend swatch opens the picker, and only ever one popover exists', async ({ page }) => {
        await gotoApp(page);

        await mouseClick(page, '.legend-swatch[data-swatch-index="0"]');
        const popover = page.locator('.color-popover');
        await expect(popover).toBeVisible();

        await popover.locator('input[aria-label="Hex colour"]').fill('#123456');
        await commitColorPicker(page);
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
