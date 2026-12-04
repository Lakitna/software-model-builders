/**
 * RISK-app-pyr-57 — sharing via the URL.
 */
import { expect, test } from '@playwright/test';

import {
    applyPreset,
    gotoApp,
    layerFills,
    spyOnClipboardWrites,
    waitForHashContaining,
} from './helpers';

test.describe('RISK-app-pyr-57 URL sharing', () => {
    test('copies a link that reproduces the current pyramid', async ({ page }) => {
        const readClipboardWrites = await spyOnClipboardWrites(page);
        await gotoApp(page);

        await applyPreset(page, 'Original trophy');
        // What the copy must reproduce: the URL once the preset's own write has landed. Waiting for
        // `#p=` alone can be satisfied by the boot write, while the edit's write is still pending.
        const expected = await waitForHashContaining(page, '#p=');

        await page.locator('#btn-share').click();
        await page.locator('#btn-copy-link').click();

        await expect(page.locator('#btn-copy-link')).toHaveText('Copied!');
        await expect(page.locator('#share-menu')).toBeHidden();

        const writes = await readClipboardWrites();
        expect(writes).toHaveLength(1);
        expect(writes[0].endsWith(expected), `copied ${writes[0]}`).toBe(true);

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
