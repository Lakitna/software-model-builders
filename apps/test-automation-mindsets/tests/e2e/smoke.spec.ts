/**
REQ-app-tam-01 / -02 / -04 — the app boots and renders, the share link round-trips, and both
exports download the sheet. Deliberately small: it guards the seams; the unit tier guards the
modules.
*/
import { expect, test } from '@playwright/test';
import { RENDER_TIMEOUT_MS, settledHash, spyOnClipboardWrites } from '@repo/e2e-support';

import { gotoApp, sheet } from './helpers';

test('REQ-app-tam-01 boots and renders the sheet', async ({ page }) => {
    await gotoApp(page);
    await expect(sheet(page).locator('text').first()).toHaveText('New builder');
});

test('REQ-app-tam-02 the share link round-trips the model', async ({ page }) => {
    // Firefox cannot grant `clipboard-read`; spying the write is the portable way to see the link.
    const readClipboard = await spyOnClipboardWrites(page);
    await gotoApp(page);

    await page.locator('#btn-share').click();
    await page.locator('#btn-copy-link').click();
    await expect(page.locator('#btn-copy-link')).toHaveText('Copied!');

    const [link] = await readClipboard();
    expect(link).toContain('#p=');

    // The URL is written by a debounced, async encode, so read it once it has settled rather than
    // polling `location.hash` on a timeout.
    expect(await settledHash(page)).toContain('#p=');

    await page.reload();
    await expect(sheet(page).locator('text').first()).toHaveText('New builder');
});

test('REQ-app-tam-04 both exports download the sheet', async ({ page }) => {
    await gotoApp(page);

    for (const kind of ['png', 'svg'] as const) {
        // The export triggers live inside the share disclosure; opening it is part of the contract.
        await page.locator('#btn-share').click();
        await page.locator(`#btn-export-${kind}`).click();
        await expect(page.locator(`#${kind}-dialog`)).toBeVisible();
        // The preview is rendered from a real sheet, so a broken exporter shows up here.
        await expect(page.locator(`#${kind}-preview-img`)).toBeVisible({
            timeout: RENDER_TIMEOUT_MS,
        });

        const download = page.waitForEvent('download');
        await page.locator(`#${kind}-download`).click();
        const file = await download;
        expect(file.suggestedFilename()).toMatch(new RegExp(String.raw`\.${kind}$`, 'u'));
    }
});
