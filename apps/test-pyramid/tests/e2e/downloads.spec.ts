/**
 * REQ-10 — the files the dialogs actually produce.
 */
import { readFile } from 'node:fs/promises';

import { type Page, expect, test } from '@playwright/test';

import { applyPreset, chooseStyle, gotoApp } from './helpers';

/**
PNG width and height from the IHDR chunk: 8-byte signature, then the length + type, then the
image header.
*/
function pngWidth(buffer: Buffer): number {
    return buffer.readUInt32BE(16);
}

function pngHeight(buffer: Buffer): number {
    return buffer.readUInt32BE(20);
}

async function readDownload(download: { path(): Promise<string | null> }): Promise<Buffer> {
    const downloadPath = await download.path();
    if (downloadPath === null) {
        throw new Error('Playwright kept no file for this download');
    }
    return readFile(downloadPath);
}

async function openPngDialog(page: Page): Promise<void> {
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-png').click();
    await expect(page.locator('#png-dialog')).toBeVisible();
}

test.describe('REQ-10 downloads', () => {
    test('downloads a PNG at the requested width', async ({ page }) => {
        await gotoApp(page);
        await openPngDialog(page);
        await page.locator('#png-width').fill('600');

        const downloaded = page.waitForEvent('download');
        await page.locator('#png-download').click();
        const download = await downloaded;

        expect(download.suggestedFilename()).toBe('test-pyramid.png');
        expect(pngWidth(await readDownload(download))).toBe(600);
    });

    test('sanitises the typed file name', async ({ page }) => {
        await gotoApp(page);
        await openPngDialog(page);
        await page.locator('#png-filename').fill(String.raw`a/b\c:d*e?f"g<h>i|j`);

        const downloaded = page.waitForEvent('download');
        await page.locator('#png-download').click();
        const download = await downloaded;

        expect(download.suggestedFilename()).toBe('abcdefghij.png');
    });

    test('downloads a standalone SVG with the style fonts embedded', async ({ page }) => {
        await gotoApp(page);
        await chooseStyle(page, 'Draftsman');
        await page.locator('#btn-share').click();
        await page.locator('#btn-export-svg').click();
        await expect(page.locator('#svg-dialog')).toBeVisible();

        const downloaded = page.waitForEvent('download');
        await page.locator('#svg-download').click();
        const download = await downloaded;

        expect(download.suggestedFilename()).toBe('test-pyramid.svg');
        const file = await readDownload(download);
        const svg = file.toString('utf8');

        expect(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<svg')).toBe(true);
        expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
        expect(svg).toContain('aria-label="Test pyramid"');
        // Fonts travel with the file, as data URIs.
        expect(svg).toContain('@font-face');
        expect(svg).toContain('data:font/woff2');
        // No editing affordances leak into the export.
        expect(svg).not.toContain('editing-ui');
        expect(svg).not.toContain('width-handle');
        expect(svg).not.toContain('selection-outline');
    });

    test('the size hint matches the produced PNG at a high width', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Empty');
        await openPngDialog(page);
        await page.locator('#png-width').fill('8000');

        const hint = await page.locator('#png-size-hint').textContent();
        const match = /(?<width>\d+) × (?<height>\d+) px/u.exec(hint ?? '');
        if (match === null) {
            throw new Error(`No dimensions in the hint: ${String(hint)}`);
        }
        const hintWidth = Number(match[1]);
        const hintHeight = Number(match[2]);
        // The sheet is only ~600 px wide, so the 10× raster cap bites at the top of the range.
        expect(hintWidth).toBeLessThan(8000);

        const downloaded = page.waitForEvent('download');
        await page.locator('#png-download').click();
        const buffer = await readDownload(await downloaded);

        expect(pngWidth(buffer)).toBe(hintWidth);
        expect(pngHeight(buffer)).toBe(hintHeight);
    });
});
