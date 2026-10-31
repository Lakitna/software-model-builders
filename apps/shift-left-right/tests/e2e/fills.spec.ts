/**
 * REQ-app-slr-03 — per-curve fill overrides: hatch, hatch tint, gradients.
 *
 * The pyramid covers the same ground in its own `fills.spec.ts`. Both builders resolve fills with
 * one shared rule (`@repo/styles`), so these tests prove the graph's *controls* are wired to it —
 * the fill menu itself now lives in the colour picker's `Colour` / `Pattern` / `Gradient` tabs.
 */
import { type Locator, type Page, expect, test } from '@playwright/test';
import { pickColor } from '@repo/e2e-support';

import { gotoApp, selectCurve, settledHash } from './helpers';

function curveFills(page: Page): Locator {
    return page.locator('#graph-container .curve-fill');
}

async function openPicker(page: Page) {
    await page.locator('#editor-toolbar .color-trigger:visible').first().click();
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

test.describe('REQ-app-slr-03 curve fills', () => {
    test('the picker offers the fill tabs once a curve is selected', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page, 0);

        const popover = await openPicker(page);
        const labels = await popover
            .locator('.color-fill-tabs button')
            .evaluateAll((buttons) => buttons.map((button) => button.textContent));
        expect(labels).toEqual(['Colour', 'Pattern', 'Gradient']);

        // Every hatch is offered in every style — the tab is a palette, not a list of what this style
        // ships — so even classic, which is data-driven, has patterns to choose from. "Plain (no
        // fill)" is gone: no hatch is expressed through the alpha row, not as a pattern.
        await popover.getByRole('tab', { name: 'Pattern' }).click();
        await expect(
            popover.locator('.color-fill-panel:not([hidden]) .color-fill-chip')
        ).toHaveCount(5);
    });

    test('a hatch fills the curve band and paints a per-curve def', async ({ page }) => {
        // Draftsman is the style that ships hatches.
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectCurve(page, 0);

        await chooseFill(page, 'Pattern', 'Diagonal hatch');

        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');
        await expect(page.locator('#graph-container defs #graph-pat-0')).toHaveCount(1);
    });

    test('choosing a hatch leaves the popover open and applies on close', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectCurve(page, 0);
        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Pattern' }).click();

        await popover.locator('.color-fill-chip[aria-label="Cross hatch"]').click();

        // The canvas repaints immediately, and the popover stays open so the hatch can be tinted.
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');
        await expect(popover).toBeVisible();
        await expect(popover.locator('input[aria-label="Hue"]')).toBeVisible();

        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');
    });

    test('the colour control tints the hatch instead of flattening it', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectCurve(page, 0);

        await chooseFill(page, 'Pattern', 'Diagonal hatch');
        await expect(page.locator('#editor-toolbar .color-trigger:visible')).toHaveCount(1);

        await pickColor(page, 'Pattern colour', '#123456');

        await expect(page.locator('#graph-container #graph-pat-0 path')).toHaveAttribute(
            'stroke',
            '#123456'
        );
        // Still hatched: tinting must not collapse the fill to a solid colour.
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');
    });

    test('a gradient keeps one swatch and is edited inside the popover', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectCurve(page, 0);

        await chooseFill(page, 'Gradient', 'Custom gradient');
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-grad-0)');

        // Seeded from the stops the curve showed, so the look does not jump on switch.
        const stops = await page.locator('#graph-container #graph-grad-0 stop').count();
        expect(stops).toBeGreaterThanOrEqual(2);

        // One swatch, not one per stop: every stop is reachable in the popover.
        await expect(page.locator('#editor-toolbar .color-trigger:visible')).toHaveCount(1);

        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Gradient' }).click();
        await popover.locator('.color-fill-chip[aria-label="Gradient start"]').click();
        await popover.locator('input[aria-label="Hex colour"]').fill('#00ff00');
        await expect(page.locator('#graph-container #graph-grad-0 stop').first()).toHaveAttribute(
            'stop-color',
            '#00ff00'
        );

        // Still a gradient after the edit, and closing commits it once.
        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-grad-0)');
    });

    test('a hatch paints the colour the picker showed', async ({ page }) => {
        // Unicorn paints gradients by default, so the picker's colour is a stop of the style gradient —
        // and the tile the user presses is previewed in exactly that colour.
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectCurve(page, 0);

        const popover = await openPicker(page);
        const shown = await popover.locator('input[aria-label="Hex colour"]').inputValue();
        await popover.getByRole('tab', { name: 'Pattern' }).click();

        await expect(page.locator('#graph-container #graph-pat-0 path')).toHaveAttribute(
            'stroke',
            shown
        );
        await page.keyboard.press('Escape');
        await expect(page.locator('#graph-container #graph-pat-0 path')).toHaveAttribute(
            'stroke',
            shown
        );
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');
    });

    test('a hatch scale changes the tile size and travels in the URL', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectCurve(page, 0);
        await chooseFill(page, 'Pattern', 'Diagonal hatch');

        // Draftsman's tile is 10px, so 200% is a 20px tile.
        const tile = page.locator('#graph-container pattern#graph-pat-0');
        await expect(tile).toHaveAttribute('width', '10');

        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Pattern' }).click();
        await popover.locator('input[aria-label="Pattern scale value"]').fill('200');

        await expect(tile).toHaveAttribute('width', '20');
        await expect(popover).toBeVisible();

        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);

        const hash = await settledHash(page);
        await gotoApp(page, { hash });
        await expect(page.locator('#graph-container pattern#graph-pat-0')).toHaveAttribute(
            'width',
            '20'
        );
    });

    test('a hatch tint repaints the def live, and the edge follows it', async ({ page }) => {
        // Classic has no ink outline, so its curve edge takes the fill's colour.
        await gotoApp(page, { hash: '#s=classic' });
        await selectCurve(page, 0);
        await chooseFill(page, 'Pattern', 'Cross hatch');

        const tile = page.locator('#graph-container pattern#graph-pat-0 path');
        const edge = page.locator('#graph-container .curve-line').first();

        const popover = await openPicker(page);
        await popover.locator('input[aria-label="Hex colour"]').fill('#123456');

        // Live: the popover is still open, and the hatch paint and the edge have both moved.
        await expect(tile).toHaveAttribute('stroke', '#123456');
        await expect(edge).toHaveAttribute('stroke', '#123456');
        await expect(popover).toBeVisible();

        await page.keyboard.press('Escape');
        await expect(tile).toHaveAttribute('stroke', '#123456');
        await expect(edge).toHaveAttribute('stroke', '#123456');
    });

    test('a style with an ink outline keeps its curve edge in ink', async ({ page }) => {
        // Cartoon and de-stijl draw structural edges; tinting the hatch must not repaint them.
        await gotoApp(page, { hash: '#s=toon' });
        await selectCurve(page, 0);
        await chooseFill(page, 'Pattern', 'Cross hatch');

        const popover = await openPicker(page);
        await popover.locator('input[aria-label="Hex colour"]').fill('#123456');
        await expect(page.locator('#graph-container pattern#graph-pat-0 path')).toHaveAttribute(
            'stroke',
            '#123456'
        );
        await expect(page.locator('#graph-container .curve-line').first()).not.toHaveAttribute(
            'stroke',
            '#123456'
        );
    });

    test('a gradient can be given more stops and a direction', async ({ page }) => {
        await gotoApp(page, { hash: '#s=unicorn' });
        await selectCurve(page, 0);
        await chooseFill(page, 'Gradient', 'Custom gradient');

        const ramp = page.locator('#graph-grad-0');
        const stops = page.locator('#graph-grad-0 stop');
        await expect(stops).toHaveCount(3);
        await expect(ramp).toHaveAttribute('x1', '0');
        await expect(ramp).toHaveAttribute('y2', '1');

        const popover = await openPicker(page);
        await popover.getByRole('tab', { name: 'Gradient' }).click();
        await popover.getByRole('button', { name: 'Add a stop after the selected one' }).click();
        await expect(stops).toHaveCount(4);

        await popover.locator('input[aria-label="Gradient angle value"]').fill('90');
        await expect(ramp).toHaveAttribute('y1', '0.5');
        await expect(ramp).toHaveAttribute('y2', '0.5');

        await page.keyboard.press('Escape');
        await expect(page.locator('.color-popover')).toHaveCount(0);

        const hash = await settledHash(page);
        await gotoApp(page, { hash });
        await expect(page.locator('#graph-grad-0 stop')).toHaveCount(4);
        await expect(page.locator('#graph-grad-0')).toHaveAttribute('y2', '0.5');
    });

    test('a hand-picked hatch travels in the URL', async ({ page }) => {
        await gotoApp(page, { hash: '#s=draftsman' });
        await selectCurve(page, 0);

        await chooseFill(page, 'Pattern', 'Diagonal hatch');
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');

        const hash = await settledHash(page);
        await gotoApp(page, { hash });

        // The hatch survived the round trip rather than being dropped by the compact wire form.
        await expect(curveFills(page).first()).toHaveAttribute('fill', 'url(#graph-pat-0)');
        await expect(page.locator('#graph-container defs #graph-pat-0')).toHaveCount(1);
    });
});
