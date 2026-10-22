/**
 * REQ-09 — sharing via the URL.
 */
import { expect, test } from '@playwright/test';

import {
    applyPreset,
    gotoApp,
    layerFills,
    spyOnClipboardWrites,
    waitForHashContaining,
} from './helpers';

test.describe('REQ-09 URL sharing', () => {
    test('replaces the history entry instead of pushing new ones', async ({ page }) => {
        await gotoApp(page);
        await waitForHashContaining(page, '#p=');
        const before = await page.evaluate(() => globalThis.history.length);

        await applyPreset(page, 'Original trophy');
        await applyPreset(page, 'Empty');
        await expect(layerFills(page)).toHaveCount(3);

        expect(await page.evaluate(() => globalThis.history.length)).toBe(before);
    });

    test('copies a link that reproduces the current pyramid', async ({ page }) => {
        const readClipboardWrites = await spyOnClipboardWrites(page);
        await gotoApp(page);

        await applyPreset(page, 'Original trophy');
        await page.locator('#btn-share').click();
        await page.locator('#btn-copy-link').click();

        await expect(page.locator('#btn-copy-link')).toHaveText('Copied!');
        await expect(page.locator('#share-menu')).toBeHidden();

        const writes = await readClipboardWrites();
        expect(writes).toHaveLength(1);
        expect(writes[0]).toContain('#p=');

        const copied = new URL(writes[0]);
        await gotoApp(page, { hash: copied.hash });
        await expect(layerFills(page)).toHaveCount(4);
    });

    test('closes the share menu on an outside click', async ({ page }) => {
        await gotoApp(page);

        await page.locator('#btn-share').click();
        await expect(page.locator('#share-menu')).toBeVisible();

        await page.mouse.click(5, 320);

        await expect(page.locator('#share-menu')).toBeHidden();
    });
});
