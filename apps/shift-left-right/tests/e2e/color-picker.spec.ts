/**
 * The app's own colour picker (see `agent_memory/chrome-ui.md`) — the graph's copy of the shared
 * contract.
 *
 * The graph has two entry points the pyramid does not: the toolbar's curve picker and the legend
 * swatch, which opens the same popover anchored on the swatch itself.
 */
import { type Page, expect, test } from '@playwright/test';
import { commitColorPicker, openColorPicker, pickAlpha, pickColor } from '@repo/e2e-support';

import { gotoApp, mouseClick, selectCurve } from './helpers';

function curveFill(page: Page) {
    return page.locator('#graph-container .curves g[data-curve-index="0"] .curve-fill');
}

test.describe('colour picker', () => {
    test('opens a themed popover with presets, alpha and a text field', async ({ page }) => {
        await gotoApp(page, { hash: '#s=bartosz' });
        await selectCurve(page, 0);

        const popover = await openColorPicker(page, 'Curve colour');

        await expect(popover.locator('.color-preset')).not.toHaveCount(0);
        // HSL is the default model, so its hue row is the one on show.
        await expect(popover.locator('input[aria-label="Hue"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Alpha value"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Hex colour"]')).toHaveValue(
            /^#[0-9a-f]{6}$/u
        );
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

    test('Escape applies the live preview', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);

        const popover = await openColorPicker(page, 'Curve colour');
        await popover.locator('input[aria-label="Hex colour"]').fill('#ff0000');
        await expect(curveFill(page)).toHaveAttribute('fill', '#ff0000');

        // Escape dismisses the popover; it does not undo the colour.
        await page.keyboard.press('Escape');
        await expect(popover).toBeHidden();
        await expect(curveFill(page)).toHaveAttribute('fill', '#ff0000');
    });

    test('an outside click commits', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);

        const popover = await openColorPicker(page, 'Curve colour');
        await popover.locator('input[aria-label="Hex colour"]').fill('#00ff00');
        await page.locator('.app-header').click({ position: { x: 4, y: 4 } });

        await expect(popover).toBeHidden();
        await expect(curveFill(page)).toHaveAttribute('fill', '#00ff00');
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

    test('a gradient keeps one swatch, and its alpha is the shape opacity', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectCurve(page, 0);
        const gradient = await openColorPicker(page, 'Curve colour');
        // The Gradient tab guarantees a gradient, so this applies the style's own stops and stays open.
        await gradient.getByRole('tab', { name: 'Gradient' }).click();
        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);

        // Still one swatch — the stops are edited inside the popover — and the alpha row stays
        // enabled because it writes the shape's opacity, which a single stop cannot carry.
        await expect(page.locator('#editor-toolbar .color-trigger:visible')).toHaveCount(1);
        const picker = await openColorPicker(page, 'Gradient colour');
        await expect(picker.locator('input[aria-label="Alpha value"]')).toBeEnabled();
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

    test('stays at the same viewport position when the page scrolls', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);
        const popover = await openColorPicker(page, 'Curve colour');

        const before = await popover.boundingBox();
        await page.evaluate(() => {
            globalThis.scrollBy(0, 150);
        });
        await page.waitForTimeout(150);
        const after = await popover.boundingBox();

        expect(Math.round(after?.y ?? -1)).toBe(Math.round(before?.y ?? -2));
        await expect(popover).toBeVisible();
    });

    test('a slider drag leaves the popover open', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);
        const popover = await openColorPicker(page, 'Curve colour');

        // Hue is the first row of the default HSL tab.
        const track = await popover.locator('input[aria-label="Hue"]').boundingBox();
        if (track === null) {
            throw new TypeError('the hue slider has no box');
        }
        const y = track.y + track.height / 2;
        await page.mouse.move(track.x + track.width * 0.4, y);
        await page.mouse.down();
        await page.mouse.move(track.x + track.width * 0.15, y, { steps: 3 });
        await page.mouse.up();

        await expect(popover).toBeVisible();
        await commitColorPicker(page);
        await expect(popover).toBeHidden();
    });
});
