/**
 * RISK-app-tam-50 — canvas sizing. A WYSIWYG editor shows the sheet at its own size; the frame scrolls
 * instead of shrinking it, so on-screen text and rules match what the exports produce. The column's
 * one fixed width per app is `RISK-app-tam-51`; this spec proves the half of the rule a baseline
 * cannot: at a window narrower than the column, the drawing keeps its intrinsic width. That matters
 * most here, because the sheet is `width: 100%` — it is the card's width that makes it resolve 1:1.
 */
import { expect, test } from '@playwright/test';
import { STORAGE_KEYS } from '@repo/e2e-support';

import { STYLES } from '../../src/styles';
import { gotoApp, sheet } from './helpers';

test.describe('RISK-app-tam-50 canvas sizing', () => {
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

test.describe('RISK-app-tam-09 the frame keeps its padding', () => {
    test('the frame keeps its padding above the title', async ({ page }) => {
        for (const style of STYLES) {
            await gotoApp(page, {
                storage: { [STORAGE_KEYS.style]: style.id, [STORAGE_KEYS.theme]: 'light' },
            });
            await expect(page.locator('html')).toHaveAttribute('data-style', style.id);

            const title = sheet(page).locator('text[data-edit-field="title"]');
            const titleY = Number(await title.getAttribute('y'));
            const titleSize = Number(await title.getAttribute('font-size'));
            expect(Math.abs(titleY - titleSize * 0.7 - 28)).toBeLessThanOrEqual(1);
        }
    });

    test('the frame keeps its padding left of the y name', async ({ page }) => {
        const leftBlanks: { id: string; blank: number }[] = [];
        for (const style of STYLES) {
            await gotoApp(page, {
                storage: { [STORAGE_KEYS.style]: style.id, [STORAGE_KEYS.theme]: 'light' },
            });
            await expect(page.locator('html')).toHaveAttribute('data-style', style.id);

            const yName = sheet(page).locator('text', { hasText: 'Organization scope' });
            const fontSize = Number(await yName.getAttribute('font-size'));
            const transform = (await yName.getAttribute('transform')) ?? '';
            const match = /translate\((?<x>[\d.-]+)/u.exec(transform);
            const groups = match === null ? undefined : match.groups;
            const x = Number(groups === undefined ? undefined : groups.x);
            const blank = x - (fontSize + 6) / 2;
            expect(blank).toBeGreaterThanOrEqual(28);
            leftBlanks.push({ id: style.id, blank });
        }
        // The tightest style sits just on the padding; a 176 px left margin would leave ~47.
        expect(Math.min(...leftBlanks.map((entry) => entry.blank))).toBeLessThan(30);
    });
});
