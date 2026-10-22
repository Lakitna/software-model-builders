/**
 * REQ-10 — export dialogs (behaviour); `downloads.spec.ts` covers the produced files.
 */
import { expect, test, type Page } from '@playwright/test';

import { gotoApp, spyOnRevokedBlobs } from './helpers';

async function openPngDialog(page: Page): Promise<void> {
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-png').click();
    await expect(page.locator('#png-dialog')).toBeVisible();
}

async function openSvgDialog(page: Page): Promise<void> {
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await expect(page.locator('#svg-dialog')).toBeVisible();
}

test.describe('REQ-10 PNG dialog', () => {
    test('opens with a preview, the default settings and a size hint', async ({ page }) => {
        await gotoApp(page);
        await openPngDialog(page);

        await expect(page.locator('#png-filename')).toHaveValue('test-pyramid.png');
        await expect(page.locator('#png-width')).toHaveValue('1500');
        await expect(page.locator('#png-size-hint')).toHaveText(/^Exports at about 1500 × \d+ px$/);
        await expect(page.locator('#png-preview-img')).toBeVisible();
    });

    test('updates the size hint as the width changes', async ({ page }) => {
        await gotoApp(page);
        await openPngDialog(page);

        await page.locator('#png-width').fill('600');

        await expect(page.locator('#png-size-hint')).toHaveText(/^Exports at about 600 × \d+ px$/);
    });

    test('colour mode is independent of the app theme', async ({ page }) => {
        await gotoApp(page, { storage: { 'model-builders:theme': 'light' } });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        await openPngDialog(page);

        await page.locator('#png-theme-dark').check();

        await expect(page.locator('#png-theme-dark')).toBeChecked();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });

    test('remembers the settings after a download, across reloads', async ({ page }) => {
        await gotoApp(page);
        await openPngDialog(page);

        await page.locator('#png-width').fill('600');
        await page.locator('#png-transparent').check();
        await page.locator('#png-theme-dark').check();

        const downloaded = page.waitForEvent('download');
        await page.locator('#png-download').click();
        await downloaded;

        await openPngDialog(page);
        await expect(page.locator('#png-width')).toHaveValue('600');
        await expect(page.locator('#png-transparent')).toBeChecked();
        await expect(page.locator('#png-theme-dark')).toBeChecked();
        await page.locator('#png-cancel').click();

        await page.reload();
        await openPngDialog(page);
        await expect(page.locator('#png-width')).toHaveValue('600');
        await expect(page.locator('#png-transparent')).toBeChecked();
    });

    test('closes on Cancel and on a backdrop click without exporting', async ({ page }) => {
        await gotoApp(page);

        await openPngDialog(page);
        await page.locator('#png-cancel').click();
        await expect(page.locator('#png-dialog')).toBeHidden();

        await openPngDialog(page);
        await page.mouse.click(5, 5);
        await expect(page.locator('#png-dialog')).toBeHidden();
    });

    test('releases the preview blob when the dialog closes', async ({ page }) => {
        const revoked = await spyOnRevokedBlobs(page);
        await gotoApp(page);
        await openPngDialog(page);

        const preview = page.locator('#png-preview-img');
        await expect(preview).toBeVisible();
        const blobUrl = await preview.getAttribute('src');
        if (blobUrl === null) throw new Error('The preview has no blob URL');

        await page.locator('#png-cancel').click();
        await expect(page.locator('#png-dialog')).toBeHidden();
        await expect(preview).not.toHaveAttribute('src');

        expect(await revoked()).toContain(blobUrl);
    });
});

test.describe('REQ-10 SVG dialog', () => {
    test('opens with a preview and no raster-only fields', async ({ page }) => {
        await gotoApp(page);
        await openSvgDialog(page);

        await expect(page.locator('#svg-filename')).toHaveValue('test-pyramid.svg');
        await expect(page.locator('#svg-preview-img')).toBeVisible();
        // Width is a PNG-only setting.
        await expect(page.locator('#svg-dialog input[type="number"]')).toHaveCount(0);
        await expect(page.locator('#svg-transparent')).not.toBeChecked();
    });

    test('closes on a backdrop click', async ({ page }) => {
        await gotoApp(page);
        await openSvgDialog(page);

        await page.mouse.click(5, 5);

        await expect(page.locator('#svg-dialog')).toBeHidden();
    });

    test('releases the preview blob when its dialog closes', async ({ page }) => {
        const revoked = await spyOnRevokedBlobs(page);
        await gotoApp(page);
        await openSvgDialog(page);

        const preview = page.locator('#svg-preview-img');
        await expect(preview).toBeVisible();
        const blobUrl = await preview.getAttribute('src');
        if (blobUrl === null) throw new Error('The preview has no blob URL');

        await page.mouse.click(5, 5);
        await expect(page.locator('#svg-dialog')).toBeHidden();

        expect(await revoked()).toContain(blobUrl);
    });
});
