import { expect, test } from '@playwright/test';
import { STORAGE_KEYS } from '@repo/e2e-support';

import { gotoApp } from './helpers';

/**
 * REQ-app-tam-11 — visual regression baseline.
 *
 * These snapshots describe **the build as it exists today**: a characterization baseline, not a
 * statement of desired behaviour. When a change intentionally alters rendering, re-seed them
 * deliberately with `npm run test:e2e:update` — never by hand.
 *
 * The theme is seeded into localStorage rather than clicked for the first shot, so a snapshot never
 * depends on menu interaction; the toggle inside the test is fine (it swaps CSS custom properties and
 * re-renders) and lets one test cover both themes from a single boot.
 */

test.use({ viewport: { width: 1400, height: 1000 } });

const CANVAS = '#test-automation-mindsets-container';

const PRESETS = ['Full', 'Simplified'] as const;

for (const preset of PRESETS) {
    test(`REQ-app-tam-11 preset ${preset} in light and dark`, async ({ page }) => {
        await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

        if (preset !== 'Full') {
            await page.getByLabel('Use preset').selectOption({ label: preset });
        }

        await expect(page.locator(CANVAS)).toHaveScreenshot(
            `preset-${preset.toLowerCase()}-light.png`
        );

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(page.locator(CANVAS)).toHaveScreenshot(
            `preset-${preset.toLowerCase()}-dark.png`
        );
    });
}

for (const style of [
    { id: 'toon', name: 'Toon' },
    { id: 'draftsman', name: 'Draftsman' },
] as const) {
    test(`REQ-app-tam-12 style ${style.name} in light`, async ({ page }) => {
        await gotoApp(page, {
            storage: { [STORAGE_KEYS.style]: style.id, [STORAGE_KEYS.theme]: 'light' },
        });
        await expect(page.locator('html')).toHaveAttribute('data-style', style.id);
        await expect(page.locator(CANVAS)).toHaveScreenshot(`style-${style.id}-light.png`);
    });
}

/**
 * The shell's own sheet, not just the canvas.
 *
 * These assertions exist because the canvas baseline cannot see the page around it: the sheet was
 * shipped once with this app's stylesheet missing the shared frame, so every control rendered as a
 * bare browser widget while the canvas screenshots stayed perfect. Computed styles are used rather
 * than more pixels — deterministic, no network, and they name what broke.
 */
test('REQ-app-tam-11 the shared shell chrome is applied', async ({ page }) => {
    await gotoApp(page);

    const shell = await page.evaluate(() => {
        const style = (selector: string) => {
            const element = document.querySelector(selector);
            return element === null ? undefined : getComputedStyle(element);
        };
        return {
            bodyMargin: getComputedStyle(document.body).margin,
            headerDisplay: style('.app-header')?.display,
            headerBackground: style('.app-header')?.backgroundColor,
            columnMaxWidth: style('.canvas-column')?.maxWidth,
            shareRadius: style('#btn-share')?.borderRadius,
            toolbarDisplay: style('#editor-toolbar')?.display,
        };
    });

    expect(shell.bodyMargin).toBe('0px');
    expect(shell.headerDisplay).toBe('flex');
    expect(shell.headerBackground).not.toBe('rgba(0, 0, 0, 0)');
    expect(shell.columnMaxWidth).toBe('1240px');
    expect(shell.shareRadius).toBe('8px');
    expect(shell.toolbarDisplay).toBe('flex');
});
