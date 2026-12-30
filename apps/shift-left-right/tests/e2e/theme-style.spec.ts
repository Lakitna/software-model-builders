import { expect, test } from '@playwright/test';

import {
    STORAGE_KEYS,
    currentHash,
    gotoApp,
    openHeaderMenu,
    settledHash,
    waitForGraph,
} from './helpers';

/**
Visible menu labels, in registry order. Style ids are public API and must never be renamed.
*/
const STYLE_NAMES = [
    'Classic',
    'Draftsman',
    'High contrast',
    'Cartoon',
    'De Stijl',
    'Unicorn',
    'Bartosz',
];

test.describe('RISK-app-pyr-60 light/dark theme', () => {
    test('toggles between light and dark', async ({ page }) => {
        await gotoApp(page);
        const root = page.locator('html');

        const before = await root.getAttribute('data-theme');
        expect(['light', 'dark']).toContain(before);

        await page.locator('#btn-theme').click();

        await expect(root).toHaveAttribute('data-theme', before === 'dark' ? 'light' : 'dark');
    });

    test('remembers the theme across a reload and keeps it out of the URL', async ({ page }) => {
        await gotoApp(page);
        await page.locator('#btn-theme').click();
        const chosen = await page.locator('html').getAttribute('data-theme');
        if (chosen === null) {
            throw new Error('the theme toggle recorded no theme');
        }

        await page.reload();
        await waitForGraph(page);

        await expect(page.locator('html')).toHaveAttribute('data-theme', chosen);
        // Theme is chrome, not model data: it must never appear in the hash.
        expect(await currentHash(page)).not.toContain('theme');
    });
});

test.describe('RISK-app-slr-44 visual style system', () => {
    test('opens the style menu with a real click, and Escape closes it', async ({ page }) => {
        await gotoApp(page);
        const button = page.locator('#btn-style');
        const menu = page.locator('#style-menu');

        await expect(button).toHaveAttribute('aria-expanded', 'false');

        await button.click();

        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await expect(menu).toBeVisible();

        await page.keyboard.press('Escape');
        await expect(menu).toBeHidden();
    });
    test('offers all seven styles in the header menu', async ({ page }) => {
        await gotoApp(page);
        await openHeaderMenu(page, 'btn-style');

        const entries = page.locator('#style-menu button');
        await expect(entries).toHaveCount(STYLE_NAMES.length);
        await expect(entries).toHaveText(STYLE_NAMES);

        // Every entry carries one chip row of exactly four swatches; a lost swatch is the failure.
        for (let index = 0; index < STYLE_NAMES.length; index += 1) {
            const swatches = entries.nth(index).locator('.style-swatches .style-swatch');
            await expect(swatches).toHaveCount(4);
        }
    });

    test('marks the active style in the header menu', async ({ page }) => {
        await gotoApp(page, { hash: '#s=toon' });
        await openHeaderMenu(page, 'btn-style');

        const active = page.locator('#style-menu button.active');
        await expect(active).toHaveCount(1);
        await expect(active).toContainText('Cartoon');
    });

    test('repaints the graph when a style is chosen', async ({ page }) => {
        await gotoApp(page);
        await openHeaderMenu(page, 'btn-style');
        await page.locator('#style-menu button', { hasText: 'Draftsman' }).click();

        await expect(page.locator('html')).toHaveAttribute('data-style', 'draftsman');
        await expect(page.locator('#btn-style')).toContainText('Draftsman');
    });

    test('travels in the URL, and is omitted for Classic', async ({ page }) => {
        await gotoApp(page);
        await openHeaderMenu(page, 'btn-style');
        await page.locator('#style-menu button', { hasText: 'Cartoon' }).click();

        // The click scheduled a write, so waiting for the app to report the URL current is waiting
        // for exactly that write — not for a hash to look finished.
        expect(await settledHash(page)).toContain('s=toon');

        await openHeaderMenu(page, 'btn-style');
        await page.locator('#style-menu button', { hasText: 'Classic' }).click();

        expect(await settledHash(page)).not.toContain('s=');
    });

    test('remembers the chosen style for the next visit', async ({ page }) => {
        await gotoApp(page);
        await openHeaderMenu(page, 'btn-style');
        await page.locator('#style-menu button', { hasText: 'Unicorn' }).click();

        await expect
            .poll(async () => {
                const value = await page.evaluate(
                    (key) => localStorage.getItem(key),
                    STORAGE_KEYS.style
                );
                return value;
            })
            .toBe('unicorn');

        await page.reload();
        await waitForGraph(page);
        await expect(page.locator('html')).toHaveAttribute('data-style', 'unicorn');
    });
});
