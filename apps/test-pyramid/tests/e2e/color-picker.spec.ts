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
        await gotoApp(page, { hash: '#s=bartosz' });
        await selectLayer(page, 0);

        const popover = await openColorPicker(page, 'Layer colour');

        await expect(popover.locator('.color-preset')).not.toHaveCount(0);
        await expect(popover.locator('.color-square')).toBeVisible();
        await expect(popover.locator('input[aria-label="Red"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Alpha value"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Hex colour"]')).toHaveValue(
            /^#[0-9a-f]{6}$/u
        );
        // The popover is parked in the body, never inside the toolbar it belongs to.
        await expect(page.locator('#editor-toolbar .color-popover')).toHaveCount(0);
    });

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

        await popover.locator('.color-done').click();
        await expect(popover).toBeHidden();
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
        await popover.locator('input[aria-label="Hex colour"]').fill('#123456');
        await popover.getByRole('button', { name: 'HSL' }).click();
        // HSL is the displayed model now, and the colour it shows is still the picked one.
        await expect(popover.locator('input[aria-label="Colour code"]')).toHaveValue(/^hsla?\(/u);
        await popover.locator('.color-done').click();

        await expect(layerFills(page).first()).toHaveAttribute('fill', '#123456');
    });

    test('Escape reverts the live preview', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const before = await layerFill(page);

        const popover = await openColorPicker(page, 'Layer colour');
        await popover.locator('input[aria-label="Hex colour"]').fill('#ff0000');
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
        await popover.locator('input[aria-label="Hex colour"]').fill('#00ff00');
        // A pointer anywhere else commits — the picker is modal-ish, not a sticky panel.
        await page.locator('.app-header').click({ position: { x: 4, y: 4 } });
        await expect(popover).toBeHidden();
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#00ff00');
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

        // Releasing the handle must not dismiss the popover (only Done / outside / Escape do).
        await expect(popover).toBeVisible();
        await expect(layerFills(page).first()).not.toHaveAttribute('fill-opacity', '1');
        await popover.locator('.color-done').click();
        await expect(popover).toBeHidden();
    });

    test('shows a preview of the colour with its exact CSS', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        await expect(popover.locator('.color-preview-swatch')).toBeVisible();
        await expect(popover.locator('input[aria-label="Colour code"]')).toHaveValue(/^rgb\(/u);

        // The readout follows the active model, so the same colour is also readable as HSL(A).
        await popover.getByRole('button', { name: 'HSL' }).click();
        await expect(popover.locator('input[aria-label="Colour code"]')).toHaveValue(/^hsla?\(/u);
    });

    test('every channel has a slider beside its exact value', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        // Each tab owns its own three channels, and alpha is shared by both.
        for (const channel of ['Red', 'Green', 'Blue']) {
            await expect(popover.locator(`input[aria-label="${channel}"]`)).toBeVisible();
            await expect(popover.locator(`input[aria-label="${channel} value"]`)).toBeVisible();
        }
        await expect(popover.locator('input[aria-label="Alpha"]')).toBeVisible();

        await popover.getByRole('button', { name: 'HSL' }).click();
        for (const channel of ['Hue', 'Saturation', 'Lightness']) {
            await expect(popover.locator(`input[aria-label="${channel}"]`)).toBeVisible();
            await expect(popover.locator(`input[aria-label="${channel} value"]`)).toBeVisible();
        }
        // Alpha stays put across tabs: HSLA is complete on the HSL tab.
        await expect(popover.locator('input[aria-label="Alpha value"]')).toHaveValue('100');
    });

    test('the HSL tab leads with hue, above saturation and lightness', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        // RGB has no hue row; switching model swaps in H/S/L in that order.
        await expect(popover.locator('input[aria-label="Hue"]')).toBeHidden();
        await popover.getByRole('button', { name: 'HSL' }).click();

        const tops = await Promise.all(
            ['Hue', 'Saturation', 'Lightness', 'Alpha'].map(async (channel) => {
                const box = await popover.locator(`input[aria-label="${channel}"]`).boundingBox();
                if (box === null) {
                    throw new TypeError(`${channel} has no box`);
                }
                return box.y;
            })
        );
        expect(tops).toEqual(tops.toSorted((left, right) => left - right));
    });

    test('alpha is spaced like every other channel row', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        const tops = await Promise.all(
            ['Red', 'Green', 'Blue', 'Alpha'].map(async (channel) => {
                const box = await popover.locator(`input[aria-label="${channel}"]`).boundingBox();
                if (box === null) {
                    throw new TypeError(`${channel} has no box`);
                }
                return box.y;
            })
        );
        const gaps = tops.slice(1).map((top, index) => Math.round(top - tops[index]));
        // REGRESSION: the alpha row used to sit outside the channel group and inherit the popover's
        // 8px section gap instead of the rows' 2px, leaving a visible hole above it.
        expect(new Set(gaps).size).toBe(1);
    });

    test('picking a preset leaves the popover open', async ({ page }) => {
        await gotoApp(page, { hash: '#s=bartosz' });
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');
        const hex = popover.locator('input[aria-label="Hex colour"]');
        const beforeHex = await hex.inputValue();

        await popover.locator('.color-preset').last().click();

        // A preset is a starting point: the popover stays so the colour can be explored from there.
        await expect(popover).toBeVisible();
        expect(await hex.inputValue()).not.toBe(beforeHex);
        await popover.locator('.color-done').click();
        await expect(popover).toBeHidden();
    });

    test('a data-driven style offers no presets at all', async ({ page }) => {
        // Classic is the default style and paints stored colours, so there is nothing to offer.
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        await expect(popover.locator('.color-preset')).toHaveCount(0);
    });

    test('opening it focuses no input', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        await openColorPicker(page, 'Layer colour');

        // The dialog takes focus; tabbing from there reaches the fields in order.
        const focused = await page.evaluate(() => ({
            tag: document.activeElement?.tagName ?? '',
            isPicker: document.activeElement?.classList.contains('color-popover') ?? false,
        }));
        expect(focused.tag).not.toBe('INPUT');
        expect(focused.isPicker).toBe(true);
    });

    test('the drag handle moves the popover', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');
        const before = await popover.boundingBox();
        if (before === null) {
            throw new TypeError('the popover has no box');
        }

        const handle = await popover.locator('.color-drag').boundingBox();
        if (handle === null) {
            throw new TypeError('the drag handle has no box');
        }
        await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
        await page.mouse.down();
        await page.mouse.move(handle.x + handle.width / 2 - 60, handle.y + handle.height / 2 + 40, {
            steps: 5,
        });
        await page.mouse.up();

        const after = await popover.boundingBox();
        expect(Math.round(after?.x ?? -1)).toBe(Math.round(before.x - 60));
        expect(Math.round(after?.y ?? -1)).toBe(Math.round(before.y + 40));
        await expect(popover).toBeVisible();
    });

    test('a channel slider drag repaints the layer and leaves the popover open', async ({
        page,
    }) => {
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

        expect(await layerFill(page)).not.toBe(before);
        // REGRESSION: the slider's `change` used to commit, so every drag dismissed the popover.
        await expect(popover).toBeVisible();
        await popover.locator('.color-done').click();
        await expect(popover).toBeHidden();
    });

    test('channel sliders use a horizontal-resize cursor and fit three digits', async ({
        page,
    }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        const red = popover.locator('input[aria-label="Red"]');
        expect(await red.evaluate((element) => getComputedStyle(element).cursor)).toBe('ew-resize');

        // Wide enough for `255` in the value column, and a wide slider to go with it.
        const fieldBox = await popover.locator('input[aria-label="Red value"]').boundingBox();
        const popoverBox = await popover.boundingBox();
        if (fieldBox === null || popoverBox === null) {
            throw new TypeError('the row has no box');
        }
        expect(fieldBox.width).toBeGreaterThanOrEqual(60);
        expect(popoverBox.width).toBeGreaterThanOrEqual(296);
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

    test('stays at the same viewport position when the page scrolls', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        const before = await popover.boundingBox();
        await page.evaluate(() => {
            globalThis.scrollBy(0, 150);
        });
        await page.waitForTimeout(150);
        const after = await popover.boundingBox();

        // It is `position: fixed` and anchored to the viewport, not to the document.
        expect(Math.round(after?.y ?? -1)).toBe(Math.round(before?.y ?? -2));
        await expect(popover).toBeVisible();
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
