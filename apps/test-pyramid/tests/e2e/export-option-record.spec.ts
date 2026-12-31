/**
 * `RISK-app-pyr-56` at the app boundary. The package component harness wires `createExportDialog`
 * directly, so its own settings store bypasses the panel validators the shipped builders use. The
 * cases seed the id-keyed record and the legacy `shouldIncludeTitle` field separately and drive the
 * real pyramid panels, proving each choice survives the store, a download and a reopen.
 */
import { type Page, expect, test } from '@playwright/test';

import { STORAGE_KEYS, captureDownloads, downloadTriggered, gotoApp } from './helpers';

async function openPngDialog(page: Page): Promise<void> {
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-png').click();
    await expect(page.locator('#png-dialog')).toBeVisible();
}

test('RISK-app-pyr-56 a stored option record survives the app validator, download and reopen', async ({
    page,
}) => {
    await captureDownloads(page);
    await gotoApp(page, {
        storage: {
            [STORAGE_KEYS.pngExport]: JSON.stringify({
                filename: 'test-pyramid.png',
                width: 1500,
                isTransparent: false,
                theme: 'light',
                optionValues: { title: false },
            }),
        },
    });

    await openPngDialog(page);

    // No legacy `shouldIncludeTitle` is stored: only the id-keyed record can open this
    // checked-by-markup box unchecked, so a validator that drops the record is visible here.
    await expect(page.locator('#png-title')).not.toBeChecked();

    await downloadTriggered(page, async () => {
        await page.locator('#png-download').click();
    });

    const stored = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEYS.pngExport);
    expect(stored).toContain('"optionValues"');
    expect(stored).toContain('"title":false');

    await openPngDialog(page);
    await expect(page.locator('#png-title')).not.toBeChecked();
});

test('RISK-app-pyr-56 a stored legacy option field survives the app validator, download and reopen', async ({
    page,
}) => {
    await captureDownloads(page);
    await gotoApp(page, {
        storage: {
            [STORAGE_KEYS.pngExport]: JSON.stringify({
                filename: 'test-pyramid.png',
                width: 1500,
                isTransparent: false,
                theme: 'light',
                shouldIncludeTitle: false,
            }),
        },
    });

    await openPngDialog(page);
    await expect(page.locator('#png-title')).not.toBeChecked();

    await downloadTriggered(page, async () => {
        await page.locator('#png-download').click();
    });

    const stored = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEYS.pngExport);
    expect(stored).toContain('"shouldIncludeTitle":false');

    await openPngDialog(page);
    await expect(page.locator('#png-title')).not.toBeChecked();
});
