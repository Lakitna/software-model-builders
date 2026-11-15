/**
 * REQ-08 — canvas sizing. A WYSIWYG editor shows the sheet at its own size; the frame scrolls
 * instead of shrinking it, so on-screen text and rules match what the exports produce. The column's
 * one fixed width per app is `REQ-pkg-styles-02`; this spec proves the half of the rule a baseline
 * cannot: at a window narrower than the column, the drawing keeps its intrinsic width. That matters
 * most here, because the sheet is `width: 100%` — it is the card's width that makes it resolve 1:1.
 */
import { expect, test } from '@playwright/test';

import { gotoApp, sheet } from './helpers';

test.describe('REQ-08 canvas sizing', () => {
    test('shows the sheet at its intrinsic size and scrolls instead of scaling', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 600, height: 800 });
        await gotoApp(page);

        const size = await sheet(page).evaluate((element) => ({
            rendered: element.getBoundingClientRect().width,
            viewBox: element instanceof SVGSVGElement ? element.viewBox.baseVal.width : 0,
            attribute: Number(element.getAttribute('width')),
        }));

        // The sheet is wider than the viewport here, which is exactly the case that used to scale.
        expect(size.viewBox).toBeGreaterThan(600);
        expect(Math.abs(size.rendered - size.viewBox)).toBeLessThan(1);
        expect(Math.abs(size.rendered - size.attribute)).toBeLessThan(1);

        // The column keeps its fixed width, so the frame around it — not the card — scrolls.
        const hasOverflow = await page
            .locator('.layout')
            .evaluate((element) => element.scrollWidth > element.clientWidth);
        expect(hasOverflow).toBe(true);
    });
});
