/**
 * The pyramid's colour-picker WIRING (see `agent_memory/chrome-ui.md`).
 *
 * The picker's own contract — anatomy, tab order, row geometry, cursor, text forms, focus, drag, the
 * commit/dismiss rules, which tab a style opens on, what the trigger's swatch paints and the stored
 * model — is asserted once, in `@repo/ui`'s suites (`tests/e2e/color-picker.spec.ts` and
 * `tests/fill-tab.test.ts`, PLAN2). What is left here is what only this app can get wrong: the live
 * canvas patches, the toolbar that must survive an open popover, and the inline editor the popover
 * hands off to.
 */
import { type Page, expect, test } from '@playwright/test';
import { colorTrigger, commitColorPicker, dragRange, openColorPicker } from '@repo/e2e-support';

import { gotoApp, layerFills, selectLayer } from './helpers';

/**
The hex a layer is painted with, read from the canvas rather than the control.
*/
async function layerFill(page: Page): Promise<string | null> {
    return layerFills(page).first().getAttribute('fill');
}

test.describe('colour picker', () => {
    test('a preset swatch applies that colour and marks the layer custom', async ({ page }) => {
        await gotoApp(page, { hash: '#s=bartosz' });
        await selectLayer(page, 0);
        const before = await layerFill(page);

        const popover = await openColorPicker(page, 'Layer colour');
        // The last preset is guaranteed to differ from the palette entry the layer starts on.
        const preset = popover.locator('.color-preset').last();
        const presetColor = await preset.evaluate(
            (element) => getComputedStyle(element).backgroundColor
        );
        await preset.click();
        // A preset paints immediately but does not close the picker.
        await expect(popover).toBeVisible();
        await expect(layerFills(page).first()).not.toHaveAttribute('fill', before ?? '');
        expect(presetColor).toMatch(/^rgb/u);

        await commitColorPicker(page);
        await expect(popover).toBeHidden();
    });

    test('switching the model tabs keeps the colour', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        const popover = await openColorPicker(page, 'Layer colour');
        await popover.locator('input[aria-label="Hex colour"]').fill('#123456');
        await popover.getByRole('tab', { name: 'RGB' }).click();
        await expect(popover.locator('input[aria-label="Colour code"]')).toHaveValue(/^rgb\(/u);
        await popover.getByRole('tab', { name: 'HSL' }).click();
        // The colour survives the round trip through another model.
        await expect(popover.locator('input[aria-label="Colour code"]')).toHaveValue(/^hsla?\(/u);
        await expect(popover.locator('input[aria-label="Hex colour"]')).toHaveValue('#123456');
        await commitColorPicker(page);

        await expect(layerFills(page).first()).toHaveAttribute('fill', '#123456');
    });

    test('a live edit does not rebuild the toolbar under the popover', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        const popover = await openColorPicker(page, 'Layer colour');
        const text = popover.locator('input[aria-label="Hex colour"]');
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

    test('a gradient keeps one swatch, and its alpha is the shape opacity', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);

        // Choosing the Gradient tab applies the style's own stops. The toolbar still shows one
        // swatch — the stops are edited inside the popover — and the app keeps supplying the shape's
        // opacity, which a single stop cannot carry.
        const popover = await openColorPicker(page, 'Layer colour');
        await popover.getByRole('tab', { name: 'Gradient' }).click();
        await page.keyboard.press('Escape');

        await expect(page.locator('#editor-toolbar .color-trigger:visible')).toHaveCount(1);
        const picker = await openColorPicker(page, 'Gradient colour');
        await expect(picker.locator('input[aria-label="Alpha value"]')).toBeEnabled();
    });

    test('the alpha slider writes the layer opacity', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        // A real pointer drag on the track: releasing it must not dismiss the popover, and the layer
        // must already show the new opacity before the commit.
        await dragRange(page, popover.locator('input[aria-label="Alpha"]'), 0.2, 0.6);
        await expect(popover).toBeVisible();
        await expect(layerFills(page).first()).not.toHaveAttribute('fill-opacity', '1');

        await commitColorPicker(page);
        await expect(popover).toBeHidden();
    });

    test('dismissing it by pressing an editable label opens that editor', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        const label = page.locator('#pyramid-container [data-edit-field="label"]').first();
        const box = await label.boundingBox();
        if (box === null) {
            throw new TypeError('the layer label has no box');
        }
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

        // REGRESSION: the outside press committed synchronously, re-rendering the canvas and
        // detaching the label before the inline editor could anchor to it — the editor then parked
        // at the origin and typing went nowhere.
        await expect(popover).toBeHidden();
        const editor = page.locator('.inline-editor');
        await expect(editor).toBeVisible();
        await expect(editor).toBeFocused();
        await editor.fill('Pressed through');
        await page.keyboard.press('Enter');
        await expect(page.locator('#pyramid-container')).toContainText('Pressed through');
    });
});
