/**
 * The app's own colour picker (see `agent_memory/chrome-ui.md`) — the pyramid's copy of the shared
 * contract.
 *
 * The graph runs the same flows (its pickers are wired to curves); these tests exist per app because
 * each one owns its own live-paint path, and the pyramid's is the one that rebuilds its toolbar.
 */
import { type Page, expect, test } from '@playwright/test';
import { colorTrigger, commitColorPicker, openColorPicker, pickColor } from '@repo/e2e-support';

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
        // HSL is the default model, so its three rows are the ones on show.
        await expect(popover.locator('input[aria-label="Hue"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Alpha value"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Hex colour"]')).toHaveValue(
            /^#[0-9a-f]{6}$/u
        );
        // The popover is parked in the body, never inside the toolbar it belongs to.
        await expect(page.locator('#editor-toolbar .color-popover')).toHaveCount(0);
    });

    test('sliders and preset swatches share one 30px height', async ({ page }) => {
        await gotoApp(page, { hash: '#s=bartosz' });
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        const slider = await popover.locator('input[aria-label="Hue"]').boundingBox();
        const swatch = await popover.locator('.color-preset').first().boundingBox();
        if (slider === null || swatch === null) {
            throw new TypeError('the picker has no boxes');
        }
        // One size for every pointer target: 30px tracks and 30px preset/recent chips.
        expect(Math.round(slider.height)).toBe(30);
        expect(Math.round(swatch.height)).toBe(30);
        expect(Math.round(swatch.width)).toBe(30);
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

        await commitColorPicker(page);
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
        await popover.getByRole('tab', { name: 'RGB' }).click();
        await expect(popover.locator('input[aria-label="Colour code"]')).toHaveValue(/^rgb\(/u);
        await popover.getByRole('tab', { name: 'HSL' }).click();
        // The colour survives the round trip through another model.
        await expect(popover.locator('input[aria-label="Colour code"]')).toHaveValue(/^hsla?\(/u);
        await expect(popover.locator('input[aria-label="Hex colour"]')).toHaveValue('#123456');
        await commitColorPicker(page);

        await expect(layerFills(page).first()).toHaveAttribute('fill', '#123456');
    });

    test('Escape applies the live preview and remembers it', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        const popover = await openColorPicker(page, 'Layer colour');
        await popover.locator('input[aria-label="Hex colour"]').fill('#ff0000');
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#ff0000');

        // Escape dismisses the popover; it does not undo the colour. Recents are the way back.
        await page.keyboard.press('Escape');
        await expect(popover).toBeHidden();
        await expect(layerFills(page).first()).toHaveAttribute('fill', '#ff0000');

        const reopened = await openColorPicker(page, 'Layer colour');
        await expect(reopened.locator('[aria-label="Recently used #ff0000"]')).toBeVisible();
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

    test('opens on the tab the style paints by default', async ({ page }) => {
        // Draftsman hatches by default, unicorn gradients, classic nothing: the picker follows what
        // the shape paints even before the user has picked a fill of their own.
        const cases = [
            { style: 'draftsman', tab: 'Pattern' },
            { style: 'unicorn', tab: 'Gradient' },
            { style: 'classic', tab: 'Colour' },
        ] as const;

        for (const { style, tab } of cases) {
            await gotoApp(page, { hash: `#s=${style}` });
            await selectLayer(page, 0);
            await page.locator('#editor-toolbar .color-trigger:visible').first().click();
            const popover = page.locator('.color-popover');
            await expect(popover).toBeVisible();

            await expect(popover.getByRole('tab', { name: tab }), style).toHaveAttribute(
                'aria-selected',
                'true'
            );

            await page.keyboard.press('Escape');
            await expect(page.locator('.color-popover')).toHaveCount(0);
        }
    });

    test('the trigger shows the fill it opens with, hatch and gradient included', async ({
        page,
    }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectLayer(page, 0);

        // The trigger's swatch paints through the same variables as the popover's preview, so a
        // hatch shows as the tile the shape paints rather than a solid dot.
        const swatch = page.locator('#editor-toolbar .color-trigger-swatch').first();
        const after = async (property: string): Promise<string> =>
            swatch.evaluate(
                (element, name) => getComputedStyle(element, '::after').getPropertyValue(name),
                property
            );
        expect(await after('mask-image')).toContain('data:image/svg');
        // The swatch itself must paint nothing: a solid background behind the masked fill shows
        // through the hatch's gaps and turns the tile back into a block.
        expect(await swatch.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(
            'rgba(0, 0, 0, 0)'
        );

        // A gradient swaps the tile for the ramp.
        const popover = await openColorPicker(page, 'Pattern colour');
        await popover.getByRole('tab', { name: 'Gradient' }).click();
        await page.keyboard.press('Escape');

        expect(await after('background-image')).toContain('linear-gradient');
        expect(await after('mask-image')).not.toContain('data:image/svg');
    });

    test.describe('on a short viewport', () => {
        test.use({ viewport: { width: 900, height: 380 } });

        test('closing the popover does not scroll the page', async ({ page }) => {
            await gotoApp(page);
            await selectLayer(page, 0);

            const popover = await openColorPicker(page, 'Layer colour');
            // Scroll away from the trigger while the popover is open: closing must not chase it.
            await page.evaluate(() => {
                globalThis.scrollTo(0, 260);
            });
            const before = await page.evaluate(() => globalThis.scrollY);
            expect(before).toBeGreaterThan(0);

            await page.keyboard.press('Escape');
            await expect(popover).toBeHidden();
            await expect.poll(async () => page.evaluate(() => globalThis.scrollY)).toBe(before);
        });
    });

    test('a gradient keeps one swatch, and its alpha is the shape opacity', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);
        const gradient = await openColorPicker(page, 'Layer colour');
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
        await commitColorPicker(page);
        await expect(popover).toBeHidden();
    });

    test('shows a preview of the colour with its exact CSS', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        await expect(popover.locator('.color-preview-swatch')).toBeVisible();
        // HSV leads, and it has no CSS text of its own, so the code field shows rgb().
        await expect(popover.locator('input[aria-label="Colour code"]')).toHaveValue(/^rgb\(/u);

        await popover.getByRole('tab', { name: 'HSL' }).click();
        await expect(popover.locator('input[aria-label="Colour code"]')).toHaveValue(/^hsla?\(/u);
    });

    test('every channel has a slider beside its exact value', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        // HSV leads: the square plus a hue row. Alpha is shared by all three models.
        await expect(popover.locator('input[aria-label="Hue"]')).toBeVisible();
        await expect(popover.locator('input[aria-label="Alpha"]')).toBeVisible();

        await popover.getByRole('tab', { name: 'RGB' }).click();
        for (const channel of ['Red', 'Green', 'Blue']) {
            await expect(popover.locator(`input[aria-label="${channel}"]`)).toBeVisible();
            await expect(popover.locator(`input[aria-label="${channel} value"]`)).toBeVisible();
        }

        await popover.getByRole('tab', { name: 'HSL' }).click();
        for (const channel of ['Hue', 'Saturation', 'Lightness']) {
            await expect(popover.locator(`input[aria-label="${channel}"]`)).toBeVisible();
            await expect(popover.locator(`input[aria-label="${channel} value"]`)).toBeVisible();
        }
        // Alpha stays put across tabs: HSLA is complete on the HSL tab.
        await expect(popover.locator('input[aria-label="Alpha value"]')).toHaveValue('100');
    });

    test('the tabs are ordered HSV, RGB, HSL and HSL leads with hue', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        const labels = await popover
            .locator('.color-tabs:not(.color-fill-tabs) button')
            .evaluateAll((buttons) => buttons.map((button) => button.textContent));
        expect(labels).toEqual(['HSV', 'RGB', 'HSL']);

        await popover.getByRole('tab', { name: 'HSL' }).click();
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

        // RGB has no hue at all: it is the model's own three channels only.
        await popover.getByRole('tab', { name: 'RGB' }).click();
        await expect(popover.locator('input[aria-label="Hue"]')).toBeHidden();
    });

    test('HSV is the default and owns the 2D square', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        // Exactly one input method is on screen at a time, and the square is HSV's.
        await expect(popover.locator('.color-square')).toBeVisible();
        await expect(popover.locator('input[aria-label="Hue"]')).toBeVisible();

        await popover.getByRole('tab', { name: 'HSL' }).click();
        await expect(popover.locator('.color-square')).toBeHidden();
        await expect(popover.locator('input[aria-label="Saturation"]')).toBeVisible();
    });

    test('remembers the chosen model in storage', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        let popover = await openColorPicker(page, 'Layer colour');
        await popover.getByRole('tab', { name: 'RGB' }).click();
        await page.keyboard.press('Escape');
        await expect(popover).toBeHidden();

        expect(await page.evaluate(() => localStorage.getItem('model-builders:color-model'))).toBe(
            'rgb'
        );

        // A fresh boot reads the stored model: reloading proves it is not just this instance.
        await gotoApp(page);
        await selectLayer(page, 0);
        popover = await openColorPicker(page, 'Layer colour');
        await expect(popover.getByRole('tab', { name: 'RGB' })).toHaveAttribute(
            'aria-selected',
            'true'
        );
        await expect(popover.locator('input[aria-label="Red"]')).toBeVisible();
    });

    test('alpha is spaced like every other channel row', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');
        // Four rows at once, so every gap between them can be compared.
        await popover.getByRole('tab', { name: 'RGB' }).click();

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
        await commitColorPicker(page);
        await expect(popover).toBeHidden();
    });

    test('a data-driven style still offers its palette as presets', async ({ page }) => {
        // Classic paints stored colours, so the fill rule ignores its palette — but the palette is
        // exactly what a user wants to pick from, so the preset row uses it anyway.
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');

        await expect(popover.locator('.color-preset')).not.toHaveCount(0);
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

        // Hue lives in the HSL tab, which is the default.
        const track = await popover.locator('input[aria-label="Hue"]').boundingBox();
        if (track === null) {
            throw new TypeError('the hue slider has no box');
        }
        const y = track.y + track.height / 2;
        await page.mouse.move(track.x + track.width * 0.3, y);
        await page.mouse.down();
        await page.mouse.move(track.x + track.width * 0.1, y, { steps: 3 });
        await page.mouse.up();

        expect(await layerFill(page)).not.toBe(before);
        // REGRESSION: the slider's `change` used to commit, so every drag dismissed the popover.
        await expect(popover).toBeVisible();
        await commitColorPicker(page);
        await expect(popover).toBeHidden();
    });

    test('channel sliders use a horizontal-resize cursor and fit three digits', async ({
        page,
    }) => {
        await gotoApp(page);
        await selectLayer(page, 0);
        const popover = await openColorPicker(page, 'Layer colour');
        await popover.getByRole('tab', { name: 'RGB' }).click();

        const red = popover.locator('input[aria-label="Red"]');
        expect(await red.evaluate((element) => getComputedStyle(element).cursor)).toBe('ew-resize');

        // The value column stays narrow but still shows all three digits.
        const field = popover.locator('input[aria-label="Red value"]');
        await field.fill('255');
        const isFitting = await field.evaluate(
            (element) => element.scrollWidth <= element.clientWidth
        );
        const fieldBox = await field.boundingBox();
        const popoverBox = await popover.boundingBox();
        if (fieldBox === null || popoverBox === null) {
            throw new TypeError('the row has no box');
        }
        expect(isFitting).toBe(true);
        expect(fieldBox.width).toBeGreaterThanOrEqual(50);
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
        await popover.getByRole('tab', { name: 'HSL' }).click();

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
