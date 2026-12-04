/**
 * RISK-app-slr-39 — canvas sizing. A WYSIWYG editor shows the sheet at its own size; the frame scrolls
 * instead of shrinking it, so on-screen text and rules match what the exports produce. The column's
 * one fixed width per app is `RISK-app-slr-40`; this spec proves the half of the rule a baseline
 * cannot: at a window narrower than the column, the drawing keeps its intrinsic width.
 */
import { expect, test } from '@playwright/test';

import { gotoApp } from './helpers';

/**
 * Headless Playwright hides the scrollbar (`--hide-scrollbars`), which leaves the root scroller a
 * zero-width one — so a gutter a `scrollbar-gutter` rule reserved, and the strip it put beside the
 * header, would not be there to measure. This restores the classic scrollbar a desktop window has.
 * A file-level `launchOptions` replaces the project's, so the project's own 1x raster pin is
 * repeated, and Playwright gives the file its own worker because the options differ from the
 * project's.
 */
test.use({
    launchOptions: {
        args: ['--force-device-scale-factor=1', '--blink-settings=hideScrollbars=false'],
    },
});

test.describe('RISK-app-slr-39 canvas sizing', () => {
    test('shows the sheet at its intrinsic size and scrolls instead of scaling', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 600, height: 800 });
        await gotoApp(page);

        const svg = page.locator('#graph-container svg.graph-svg');
        const size = await svg.evaluate((element) => ({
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

/**
 * RISK-app-slr-39 — the app header reaches the window's left edge. The root used to reserve a
 * scrollbar gutter on both edges (`scrollbar-gutter: stable both-edges`), which put a strip of the
 * page background between the header band and each window edge. With the reservation gone the band
 * starts at the scrollport's left edge; on the right it ends at the classic scrollbar.
 */
test.describe('RISK-app-slr-39 the app header spans the window', () => {
    test.use({ viewport: { width: 1340, height: 600 } });

    test('starts at the left edge and ends at the scrollbar', async ({ page }) => {
        await gotoApp(page);

        const frame = await page.evaluate(() => {
            const header = document.querySelector('.app-header');
            if (!(header instanceof HTMLElement)) {
                throw new TypeError('no .app-header');
            }
            const rect = header.getBoundingClientRect();
            return {
                left: rect.left,
                right: rect.right,
                scrollportWidth: document.documentElement.clientWidth,
                hasPageScrollbar: document.documentElement.scrollHeight > window.innerHeight,
            };
        });

        // The classic scrollbar only exists while the document scrolls, and it is the edge a
        // reserved gutter would have pushed the header away from.
        expect(frame.hasPageScrollbar).toBe(true);
        expect(Math.abs(frame.left)).toBeLessThanOrEqual(1);
        expect(Math.abs(frame.right - frame.scrollportWidth)).toBeLessThanOrEqual(1);
    });

    test('centres the card in the body, so the right gap is the scrollbar wider', async ({
        page,
    }) => {
        await gotoApp(page);

        const card = await page.locator('#graph-container').evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return {
                left: rect.left,
                right: rect.right,
                scrollportWidth: document.documentElement.clientWidth,
            };
        });

        // `.layout`'s `safe center` centres the card in the body, which spans the scrollport. The
        // window is a classic scrollbar's width wider on its right, so the card's right gap to the
        // window exceeds its left by that width; this assertion compares against `clientWidth`,
        // where the body spans the scrollport and the gaps are equal. A restored `both-edges` inset
        // moves the card right by 15 px while `clientWidth` stays, so the left gap then exceeds the
        // right by that width.
        expect(Math.abs(card.left - (card.scrollportWidth - card.right))).toBeLessThanOrEqual(1);
    });
});
