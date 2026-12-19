/**
RISK-app-tam-45 — the theme is chrome: the toggle repaints the sheet with that theme's ground and
never reaches the model or the URL.
*/
import { expect, test } from '@playwright/test';
import { STORAGE_KEYS } from '@repo/e2e-support';

import { gotoApp, sheet } from './helpers';

test('RISK-app-tam-45 the theme toggle repaints the sheet and stays out of the payload', async ({
    page,
}) => {
    await gotoApp(page, { storage: { [STORAGE_KEYS.theme]: 'light' } });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    const ground = async (): Promise<string | null> => {
        const fill = await sheet(page).locator('rect').first().getAttribute('fill');
        return fill;
    };
    const light = await ground();
    // The URL is written by a debounced encode; let it settle before taking a baseline.
    await page.waitForTimeout(300);
    const hashBefore = await page.evaluate(() => globalThis.location.hash);

    await page.locator('#btn-theme').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const dark = await ground();
    expect(dark).not.toBe(light);
    // Classic's converged ground: the pyramid's white / blue-slate, shared by every builder.
    expect(dark).toBe('#1e232b');
    expect(light).toBe('#ffffff');

    expect(await page.evaluate(() => globalThis.location.hash)).toBe(hashBefore);
});
