/**
 * RISK-app-pyr-42 — canvas sizing. A WYSIWYG editor shows the sheet at its own size; the container scrolls
 * instead of shrinking it, so on-screen text and rules match what the exports produce.
 */
import { expect, test } from '@playwright/test';

import { gotoApp } from './helpers';

test.describe('RISK-app-pyr-42 canvas sizing', () => {
    test('shows the sheet at its intrinsic size and scrolls instead of scaling', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 600, height: 800 });
        await gotoApp(page);

        const svg = page.locator('#pyramid-container svg');
        const size = await svg.evaluate((element) => ({
            rendered: element.getBoundingClientRect().width,
            viewBox: element instanceof SVGSVGElement ? element.viewBox.baseVal.width : 0,
        }));

        // The sheet is wider than the viewport here, which is exactly the case that used to scale.
        expect(size.viewBox).toBeGreaterThan(600);
        expect(Math.abs(size.rendered - size.viewBox)).toBeLessThan(1);

        // The column keeps its fixed width, so the frame around it — not the card — scrolls.
        const hasOverflow = await page
            .locator('.layout')
            .evaluate((element) => element.scrollWidth > element.clientWidth);
        expect(hasOverflow).toBe(true);
    });
});
