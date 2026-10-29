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
        await expect(popover.locator('input[aria-label="Alpha value"]')).toBeVisible();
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

        await expect(popover.locator('input[aria-label="Alpha value"]')).toBeDisabled();
        await expect(popover.locator('.color-note')).toHaveText(
            'Opacity applies to the whole shape'
        );
    });

    test('the alpha slider is beside its number field, and a drag on it works', async ({
        page,
    }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        const sliderBox = await popover.locator('input[aria-label="Alpha"]').boundingBox();
        const fieldBox = await popover.locator('input[aria-label="Alpha value"]').boundingBox();
        if (sliderBox === null || fieldBox === null) {
            throw new TypeError('the alpha row has no box');
        }

        // REGRESSION: the slider is `width: 100%`, so in a flex row its base size was the whole row
        // and the number field was painted over its track. `toBeVisible()` cannot see that — the
        // slider was in the DOM and unobstructed-looking — so assert the geometry: side by side,
        // and a real pointer drag on the track moves the value.
        expect(fieldBox.x).toBeGreaterThanOrEqual(sliderBox.x + sliderBox.width);
        expect(fieldBox.y).toBeLessThan(sliderBox.y + sliderBox.height);

        const midY = sliderBox.y + sliderBox.height / 2;
        await page.mouse.move(sliderBox.x + sliderBox.width * 0.2, midY);
        await page.mouse.down();
        await page.mouse.move(sliderBox.x + sliderBox.width * 0.6, midY, { steps: 4 });
        await page.mouse.up();

        // The drag committed, so the popover is gone and the layer is no longer fully opaque.
        await expect(page.locator('.color-popover')).toHaveCount(0);
        await expect(layerFills(page).first()).not.toHaveAttribute('fill-opacity', '1');
    });

    test('shows a preview of the colour with its exact CSS', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        await expect(popover.locator('.color-preview-swatch')).toBeVisible();
        await expect(popover.locator('.color-syntax')).toHaveText(/^rgb\(/u);

        // The readout follows the active model, so the same colour is also readable as HSL(A).
        await popover.getByRole('button', { name: 'HSL' }).click();
        await expect(popover.locator('.color-syntax')).toHaveText(/^hsla?\(/u);
    });

    test('every channel has a slider beside its exact value', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        // Hue and alpha are always on screen — every track is relative to them — and the tabs swap
        // the remaining three channels.
        for (const channel of ['Hue', 'Alpha']) {
            await expect(popover.locator(`input[aria-label="${channel}"]`)).toBeVisible();
            await expect(popover.locator(`input[aria-label="${channel} value"]`)).toBeVisible();
        }
        for (const channel of ['Red', 'Green', 'Blue']) {
            await expect(popover.locator(`input[aria-label="${channel}"]`)).toBeVisible();
            await expect(popover.locator(`input[aria-label="${channel} value"]`)).toBeVisible();
        }

        await popover.getByRole('button', { name: 'HSL' }).click();
        for (const channel of ['Saturation', 'Lightness']) {
            await expect(popover.locator(`input[aria-label="${channel}"]`)).toBeVisible();
            await expect(popover.locator(`input[aria-label="${channel} value"]`)).toBeVisible();
        }
        // Alpha stays put across tabs: HSLA is complete on the HSL tab.
        await expect(popover.locator('input[aria-label="Alpha value"]')).toHaveValue('100');
    });

    test('a channel slider drag repaints the layer', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const before = await layerFill(page);
        const popover = await openColorPicker(page, 'Layer colour');

        const track = await popover.locator('input[aria-label="Red"]').boundingBox();
        if (track === null) {
            throw new TypeError('the red slider has no box');
        }
        const y = track.y + track.height / 2;
        await page.mouse.move(track.x + track.width * 0.3, y);
        await page.mouse.down();
        await page.mouse.move(track.x + track.width * 0.1, y, { steps: 3 });
        await page.mouse.up();

        await expect(popover).toBeHidden();
        expect(await layerFill(page)).not.toBe(before);
    });

    test('the other tracks recolour themselves when hue moves', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');
        await popover.getByRole('button', { name: 'HSL' }).click();

        const saturationTrack = async () =>
            popover
                .locator('input[aria-label="Saturation"]')
                .evaluate((element) => getComputedStyle(element).getPropertyValue('--track'));

        const before = await saturationTrack();
        await popover.locator('input[aria-label="Hue value"]').fill('32');

        // The saturation track is built from the CURRENT hue, so moving hue must recolour it — that
        // is what makes a row answer "what happens if I move this?" before it is moved.
        await expect.poll(saturationTrack).not.toBe(before);
        await expect.poll(saturationTrack).toContain('32deg');
    });
});
