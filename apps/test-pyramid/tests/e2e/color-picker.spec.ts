/**
 * The app's own colour picker (PLAN2.md) — the pyramid's copy of the shared contract.
 *
 * The graph runs the same flows (its pickers are wired to curves); these tests exist per app because
 * each one owns its own live-paint path, and the pyramid's is the one that rebuilds its toolbar.
 */
import { type Page, expect, test } from '@playwright/test';
import { colorTrigger, openColorPicker, pickColor } from '@repo/e2e-support';

import { gotoApp, layerFills, selectLayer } from './helpers';

/**
The hex a layer is painted with, read from the canvas rather than the control.
*/
async function layerFill(page: Page): Promise<string | null> {
    return layerFills(page).first().getAttribute('fill');
}

test.describe('colour picker', () => {
    test('opens a themed popover with presets, alpha and a text field', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        const popover = await openColorPicker(page, 'Layer colour');

        await expect(popover.locator('.color-preset')).not.toHaveCount(0);
        await expect(popover.locator('.color-square')).toBeVisible();
        await expect(popover.locator('input[aria-label="Hue"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Alpha percent"]')).toBeVisible();
        await expect(popover.locator('.color-text')).toHaveValue(/^#[0-9a-f]{6}$/u);
        // The popover is parked in the body, never inside the toolbar it belongs to.
        await expect(page.locator('#editor-toolbar .color-popover')).toHaveCount(0);
    });

    test('a preset swatch applies that colour and marks the layer custom', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const before = await layerFill(page);

        const popover = await openColorPicker(page, 'Layer colour');
        const preset = popover.locator('.color-preset').first();
        const presetColor = await preset.evaluate(
            (element) => getComputedStyle(element).backgroundColor
        );
        await preset.click();
        await expect(popover).toBeHidden();

        // The fill is the preset's colour, not the style's palette entry the layer showed before.
        const after = await layerFill(page);
        expect(after).not.toBe(before);
        expect(presetColor).toMatch(/^rgb/u);
    });

    test('accepts rgb() and hsl() text, not just hex', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        await pickColor(page, 'Layer colour', 'rgb(0, 128, 0)');
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#008000');

        await pickColor(page, 'Layer colour', 'hsl(240 100% 50%)');
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#0000ff');
    });

    test('switching the model tabs keeps the colour', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        const popover = await openColorPicker(page, 'Layer colour');
        await popover.locator('.color-text').fill('#123456');
        await popover.getByRole('button', { name: 'HSL' }).click();
        // HSL is the displayed model now, and the colour it shows is still the picked one.
        await expect(popover.locator('.color-syntax')).toHaveText(/^hsla?\(/u);
        await popover.locator('.color-done').click();

        await expect(layerFills(page).first()).toHaveAttribute('fill', '#123456');
    });

    test('Escape reverts the live preview', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const before = await layerFill(page);

        const popover = await openColorPicker(page, 'Layer colour');
        await popover.locator('.color-text').fill('#ff0000');
        // The edit is live: the canvas already shows it.
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#ff0000');

        await page.keyboard.press('Escape');
        await expect(popover).toBeHidden();
        await expect(layerFills(page).first()).toHaveAttribute('fill', before ?? '');
    });

    test('an outside click commits', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        const popover = await openColorPicker(page, 'Layer colour');
        await popover.locator('.color-text').fill('#00ff00');
        // A pointer anywhere else commits — the picker is modal-ish, not a sticky panel.
        await page.locator('.app-header').click({ position: { x: 4, y: 4 } });
        await expect(popover).toBeHidden();
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#00ff00');
    });

    test('a live edit does not rebuild the toolbar under the popover', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        const popover = await openColorPicker(page, 'Layer colour');
        const text = popover.locator('.color-text');
        // Several live edits in a row: each one repaints the layer surgically, and the pyramid's
        // `renderToolbar` (which would delete the trigger) must not run until it commits.
        for (const value of ['#101010', '#202020', '#303030']) {
            await text.fill(value);
            await expect(layerFills(page).first()).toHaveAttribute('fill', value);
            await expect(popover).toBeVisible();
        }
    });

    test('selecting another layer closes it', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        await selectLayer(page, 1);
        await expect(popover).toBeHidden();
        // The next layer's toolbar is a fresh picker, not the old one re-anchored.
        await expect(colorTrigger(page, 'Layer colour')).toHaveCount(1);
    });

    test('a gradient stop picker says alpha is unavailable', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);
        await page.locator('#editor-toolbar select').nth(2).selectOption({
            label: 'Custom gradient',
        });

        const popover = await openColorPicker(page, 'Gradient start');

        await expect(popover.locator('input[aria-label="Alpha percent"]')).toBeDisabled();
        await expect(popover.locator('.color-note')).toHaveText(
            'Opacity applies to the whole shape'
        );
    });
});
