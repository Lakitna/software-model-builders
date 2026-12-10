/**
 * RISK-app-pyr-60 light/dark theme and RISK-app-pyr-61 visual styles.
 */
import { expect, test } from '@playwright/test';

import {
    RENDER_TIMEOUT_MS,
    STORAGE_KEYS,
    chooseStyle,
    chromeVariable,
    currentHash,
    gotoApp,
    layerFills,
    settledHash,
    styleMenuItem,
    waitForHash,
    waitForHashContaining,
} from './helpers';

function hashParameter(hash: string, name: string): string | null {
    return new URLSearchParams(hash.replace(/^#/u, '')).get(name);
}

const STYLE_IDS = [
    'classic',
    'draftsman',
    'contrast',
    'toon',
    'de-stijl',
    'unicorn',
    'bartosz',
] as const;

const STYLE_NAMES = [
    'Classic',
    'Draftsman',
    'High contrast',
    'Cartoon',
    'De Stijl',
    'Unicorn',
    'Bartosz',
];

test.describe('RISK-app-pyr-60 theme', () => {
    test.beforeEach(async ({ page }) => {
        await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    });

    test('toggles between light and dark', async ({ page }) => {
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });

    test('repaints the sheet ground with the theme', async ({ page }) => {
        await waitForHashContaining(page, '#p=');

        // The first direct `rect` is the canvas ground `appendBackdrop` paints; re-query every read
        // because a render rebuilds the SVG.
        const ground = () => page.locator('#pyramid-container svg > rect').first();
        const lightFill = await ground().getAttribute('fill');
        expect(lightFill).toBeTruthy();

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

        expect(await ground().getAttribute('fill')).not.toBe(lightFill);
    });

    test('remembers the choice across reloads', async ({ page }) => {
        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    });

    test('never writes the theme to the URL', async ({ page }) => {
        await page.locator('#btn-theme').click();

        const hash = await currentHash(page);

        expect(hash).not.toContain('theme');
        expect(hash).not.toContain('dark');
    });

    test('leaves the model payload untouched', async ({ page }) => {
        await waitForHashContaining(page, '#p=');
        const before = await currentHash(page);

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

        expect(hashParameter(await currentHash(page), 'p')).toBe(hashParameter(before, 'p'));
    });

    test('describes the next action in its accessible name', async ({ page }) => {
        await expect(page.locator('#btn-theme')).toHaveAccessibleName('Switch to dark mode');

        await page.locator('#btn-theme').click();
        await expect(page.locator('#btn-theme')).toHaveAccessibleName('Switch to light mode');
    });
});

test.describe('RISK-app-pyr-61 visual styles', () => {
    test('lists the seven styles in order and refreshes their swatches with the theme', async ({
        page,
    }) => {
        await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
        const swatches = page
            .locator('#style-menu button')
            .filter({ hasText: 'Cartoon' })
            .locator('.style-swatch');
        const readSwatches = async () =>
            swatches.evaluateAll((nodes) =>
                nodes.map((node) => getComputedStyle(node).backgroundColor)
            );

        await page.locator('#btn-style').click();
        // One boot answers both: the menu's contents, and what the palette resolves to in light.
        await expect(page.locator('#style-menu button')).toHaveText(STYLE_NAMES);
        const light = await readSwatches();
        await page.locator('#btn-style').click();

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

        await page.locator('#btn-style').click();
        expect(await readSwatches()).not.toEqual(light);
    });

    test('applies a style from the menu', async ({ page }) => {
        await gotoApp(page);
        await waitForHashContaining(page, '#p=');

        await chooseStyle(page, 'Cartoon');

        await expect(page.locator('html')).toHaveAttribute('data-style', 'toon');
        await expect(page.locator('#btn-style')).toHaveText('Style: Cartoon \u{25BE}');
        await expect(page.locator('#style-menu')).toBeHidden();

        const hash = await waitForHash(page, (value) => hashParameter(value, 's') === 'toon');
        expect(hashParameter(hash, 'p')).toBeTruthy();
    });

    test('a style only changes how the pyramid looks, not what it is', async ({ page }) => {
        await gotoApp(page);
        await waitForHashContaining(page, '#p=');
        const beforePayload = hashParameter(await currentHash(page), 'p');

        await chooseStyle(page, 'Bartosz');
        await expect(page.locator('html')).toHaveAttribute('data-style', 'bartosz');
        await expect(page.locator('#btn-style')).toContainText('Bartosz');

        // Read the URL only once the style change has been written, or this compares two copies of
        // the same pre-style hash.
        expect(hashParameter(await settledHash(page), 'p')).toBe(beforePayload);
    });

    test('restores the stored style when the style parameter is removed', async ({ page }) => {
        await gotoApp(page, {
            hash: '#s=toon',
            storage: { [STORAGE_KEYS.style]: 'classic' },
        });
        await expect(page.locator('html')).toHaveAttribute('data-style', 'toon');
        await waitForHashContaining(page, '#p=');

        // Editing the address bar to drop `s` is symmetric with a link's style applying.
        const hash = await currentHash(page);
        const parameters = new URLSearchParams(hash.replace(/^#/u, ''));
        parameters.delete('s');
        await page.evaluate((value) => {
            globalThis.location.hash = value;
        }, `#${parameters.toString()}`);

        await expect(page.locator('html')).toHaveAttribute('data-style', 'classic');
        await expect(page.locator('#btn-style')).toContainText('Classic');
    });

    test('omits the style parameter for classic', async ({ page }) => {
        await gotoApp(page, { hash: '#s=toon' });
        await expect(page.locator('html')).toHaveAttribute('data-style', 'toon');
        await waitForHashContaining(page, '#p=');

        await chooseStyle(page, 'Classic');

        await expect(page.locator('html')).toHaveAttribute('data-style', 'classic');
        const hash = await waitForHash(page, (value) => hashParameter(value, 's') === null);
        expect(hashParameter(hash, 'p')).toBeTruthy();
    });

    test('every style applies and keeps its structural signature', async ({ page }) => {
        // One boot, then the menu: loading `#s=` per style cost seven full boots (fonts + paint)
        // for assertions about the *applied* style, which a menu pick sets just the same. The
        // `#s=` rules themselves are covered by the tests above.
        await gotoApp(page);

        for (const [index, id] of STYLE_IDS.entries()) {
            await chooseStyle(page, STYLE_NAMES[index]);

            await expect(page.locator('html'), id).toHaveAttribute('data-style', id);
            await expect(page.locator('#btn-style'), id).toContainText(STYLE_NAMES[index]);
            await expect(layerFills(page), id).toHaveCount(5);
            await expect(layerFills(page).first(), id).toHaveAttribute('fill', /.+/u);

            // A style that paints with a definition (hatch or gradient) must emit it per layer.
            await expect(
                page.locator('#pyramid-container #pyr-pat-0'),
                `${id}: per-layer pattern`
            ).toHaveCount(id === 'draftsman' ? 1 : 0);
            await expect(
                page.locator('#pyramid-container #pyr-grad-0'),
                `${id}: per-layer gradient`
            ).toHaveCount(id === 'unicorn' ? 1 : 0);

            // Chrome tokens follow the canvas style. A style switch re-renders after its fonts
            // load, so this is a boot-class wait too: `RENDER_TIMEOUT_MS`, not the 5 s default.
            await expect
                .poll(async () => chromeVariable(page, '--accent'), {
                    timeout: RENDER_TIMEOUT_MS,
                })
                .not.toBe('');
        }
    });

    test('bartosz paints its brand purple instead of the stored layer colour', async ({ page }) => {
        await gotoApp(page, { hash: '#s=bartosz' });

        await expect(layerFills(page).first()).toHaveAttribute('fill', '#5a2cbc');
    });

    test('the style menu marks the active entry', async ({ page }) => {
        await gotoApp(page, { hash: '#s=deliberately-unknown' });
        await expect(page.locator('html')).toHaveAttribute('data-style', 'classic');

        await page.locator('#btn-style').click();
        await expect(styleMenuItem(page, 'Classic')).toHaveClass(/active/u);
        await expect(styleMenuItem(page, 'Cartoon')).not.toHaveClass(/active/u);
    });
});
