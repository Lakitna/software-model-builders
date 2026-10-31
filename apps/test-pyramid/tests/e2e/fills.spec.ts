/**
 * REQ-app-pyr-05 — per-layer fill overrides.
 *
 * The fill menu lives inside the colour picker now (see `agent_memory/chrome-ui.md`):
 * `Colour` / `Pattern` / `Gradient` tabs replace the toolbar's `<select>`. A tab applies its own kind
 * and the popover stays open — a fill choice is the start of dressing it, not the end — and a
 * gradient's stops are chosen and edited in there too, so the toolbar keeps one swatch.
 */
import { type Page, expect, test } from '@playwright/test';
import { pickColor, settledHash } from '@repo/e2e-support';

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

test.describe('REQ-app-pyr-05 overrides', () => {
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

    test('a gradient keeps one swatch and is edited inside the popover', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);

        await chooseFill(page, 'Gradient', 'Custom gradient');
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');

        // Seeded from the stops the layer showed, so the look does not jump on switch.
        const stops = await page.locator('#pyramid-container #pyr-grad-0 stop').count();
        expect(stops).toBeGreaterThanOrEqual(2);

        // One swatch, not one per stop: every stop is reachable in the popover.
        await expect(colorTriggers(page).filter({ hasNot: page.locator('[hidden]') })).toHaveCount(
            1
        );

        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Gradient' }).click();

        // The editor names the stop it edits, and each stop chip points it at another one.
        await popover.locator('.color-fill-chip[aria-label="Gradient start"]').click();
        await expect(popover.locator('.color-editor-heading')).toHaveText('Gradient start');
        await popover.locator('input[aria-label="Hex colour"]').fill('#010203');
        await expect(page.locator('#pyramid-container #pyr-grad-0 stop').first()).toHaveAttribute(
            'stop-color',
            '#010203'
        );

        await popover.locator('.color-fill-chip[aria-label="Gradient end"]').click();
        await expect(popover.locator('.color-editor-heading')).toHaveText('Gradient end');
        await popover.locator('input[aria-label="Hex colour"]').fill('#040506');
        await expect(page.locator('#pyramid-container #pyr-grad-0 stop').last()).toHaveAttribute(
            'stop-color',
            '#040506'
        );

        // Still a gradient, and closing commits the whole edit as one change.
        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');
    });

    test('a style that ships no gradients can still be given one', async ({ page }) => {
        // Classic is solid-only: no palette, no hatches, no gradients. None of that may lock the
        // Gradient tab out — nothing in the picker restricts what can be authored.
        await gotoApp(page, { hash: '#s=classic' });
        await selectLayer(page, 0);

        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Gradient' }).click();

        // The tab applies a gradient on the spot rather than answering with an apology.
        await expect(popover.locator('.color-fill-panel:not([hidden]) .color-note')).toHaveCount(0);
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');

        // And it is a real gradient: two stops, distinguishable, both editable in the popover.
        const stops = popover.locator('.color-stop-chip');
        await expect(stops).toHaveCount(2);
        const colours = await stops.evaluateAll((chips) =>
            chips.map((chip) => getComputedStyle(chip).backgroundColor)
        );
        expect(colours[0]).not.toBe(colours[1]);

        await popover.locator('.color-fill-chip[aria-label="Gradient start"]').click();
        await expect(popover.locator('.color-editor-heading')).toHaveText('Gradient start');
        await page.keyboard.press('Escape');
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');
    });

    test('gradients work in a hatch style too', async ({ page }) => {
        // Draftsman cycles a hatch per layer, so a gradient has to beat the *inherited* hatch rather
        // than only an explicit one.
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectLayer(page, 0);

        await chooseFill(page, 'Gradient', 'Custom gradient');

        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-grad-0)');
        await expect(page.locator('#pyramid-container #pyr-grad-0 stop')).toHaveCount(2);
    });

    test('a hatch paints the colour the picker showed', async ({ page }) => {
        // Unicorn paints gradients by default, so the picker's colour is a stop of the style gradient —
        // and the tile the user presses is previewed in exactly that colour.
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);

        const popover = await openPicker(page);
        const shown = await popover.locator('input[aria-label="Hex colour"]').inputValue();
        await popover.getByRole('tab', { name: 'Pattern' }).click();

        // Picker and model agree before the commit...
        await expect(page.locator('#pyramid-container #pyr-pat-0 path')).toHaveAttribute(
            'stroke',
            shown
        );
        await page.keyboard.press('Escape');
        // ...and after it.
        await expect(page.locator('#pyramid-container #pyr-pat-0 path')).toHaveAttribute(
            'stroke',
            shown
        );
        await expect(layerFills(page).first()).toHaveAttribute('fill', 'url(#pyr-pat-0)');
    });

    test('a style-default hatch opens on the hatch the style paints', async ({ page }) => {
        // Draftsman cycles hatches per layer: layer 1 paints the reverse diagonal, so the picker must
        // mark that chip and preview that colour — it used to mark none and preview the first hatch.
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectLayer(page, 1);

        const popover = await openPicker(page);
        await expect(popover.getByRole('tab', { name: 'Pattern' })).toHaveAttribute(
            'aria-selected',
            'true'
        );
        await expect(
            popover.locator('.color-fill-chip[aria-label="Reverse diagonal hatch"]')
        ).toHaveClass(/is-active/u);

        // The picker's colour is the one the hatch actually paints.
        const shown = await popover.locator('input[aria-label="Hex colour"]').inputValue();
        await expect(page.locator('#pyramid-container #pyr-pat-1 path')).toHaveAttribute(
            'stroke',
            shown
        );
    });

    test('every style tiles its hatches at the same size', async ({ page }) => {
        // Draftsman used to be the only style with a 10px tile. A hatch picked anywhere else now
        // matches it, including in the app's own classic fills block.
        // One boot, then the menu: a style switch repaints with the same tile rule a fresh load
        // would, and seven-style coverage here should not pay for seven boots.
        await gotoApp(page, { hash: '#s=unicorn' });

        for (const style of ['unicorn', 'classic'] as const) {
            if (style === 'classic') {
                await chooseStyle(page, 'Classic');
            }
            await selectLayer(page, 0);
            await chooseFill(page, 'Pattern', 'Cross hatch');
            await expect(
                page.locator('#pyramid-container pattern#pyr-pat-0'),
                style
            ).toHaveAttribute('width', '10');
        }
    });

    test('a hatch scale changes the tile size and travels in the URL', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectLayer(page, 0);
        await chooseFill(page, 'Pattern', 'Diagonal hatch');

        // Draftsman's tile is 10px, so 200% is a 20px tile.
        const tile = page.locator('#pyramid-container pattern#pyr-pat-0');
        await expect(tile).toHaveAttribute('width', '10');

        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Pattern' }).click();
        await expect(popover.locator('.color-editor-heading')).toHaveText('Pattern colour');
        await popover.locator('input[aria-label="Pattern scale value"]').fill('200');

        // Live, with the popover still open: the tile is rebuilt at the new density.
        await expect(tile).toHaveAttribute('width', '20');
        await expect(popover).toBeVisible();

        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);

        const hash = await settledHash(page);
        await gotoApp(page, { hash });
        await expect(page.locator('#pyramid-container pattern#pyr-pat-0')).toHaveAttribute(
            'width',
            '20'
        );

        // Back to the style default: the density goes with the rest of the override.
        await selectLayer(page, 0);
        const again = await openPicker(page);
        await again.locator('.color-fill-default').click();
        await page.keyboard.press('Escape');
        await expect(page.locator('#pyramid-container pattern#pyr-pat-0')).toHaveAttribute(
            'width',
            '10'
        );
    });

    test('a gradient can be given more stops and a direction', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectLayer(page, 0);
        // Start from a custom gradient, seeded from the stops the layer already shows.
        await chooseFill(page, 'Gradient', 'Custom gradient');

        const ramp = page.locator('#pyr-grad-0');
        const stops = page.locator('#pyr-grad-0 stop');
        await expect(stops).toHaveCount(3);
        // The default direction is the historical diagonal.
        await expect(ramp).toHaveAttribute('x1', '0');
        await expect(ramp).toHaveAttribute('y2', '1');

        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Gradient' }).click();

        // A stop is inserted after the selected one, in the midpoint of its neighbours.
        await popover.getByRole('button', { name: 'Add a stop after the selected one' }).click();
        await expect(stops).toHaveCount(4);

        // The direction is a normal channel row.
        await popover.locator('input[aria-label="Gradient angle value"]').fill('90');
        await expect(ramp).toHaveAttribute('x1', '0');
        await expect(ramp).toHaveAttribute('y1', '0.5');
        await expect(ramp).toHaveAttribute('y2', '0.5');
        await expect(popover).toBeVisible();

        await popover.getByRole('button', { name: 'Remove the selected stop' }).click();
        await expect(stops).toHaveCount(3);

        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);

        // Stops and direction both travel in the URL.
        const hash = await settledHash(page);
        await gotoApp(page, { hash });
        await expect(page.locator('#pyr-grad-0 stop')).toHaveCount(3);
        await expect(page.locator('#pyr-grad-0')).toHaveAttribute('y2', '0.5');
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

        // The Colour tab is the way back to a solid fill — a tab applies its own kind — and it holds
        // nothing else: no chip, no heading, just the shared editor.
        await popover.getByRole('tab', { name: 'Colour' }).click();
        await expect(popover.locator('.color-editor-heading')).toBeHidden();
        await expect(popover).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);
        await expect(layerFills(page).first()).not.toHaveAttribute('fill', /url\(/u);
    });
});
