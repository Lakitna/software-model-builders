/**
 * REQ-06 — the files the dialogs actually produce.
 *
 * The assertions read the exact bytes the app handed the browser instead of waiting for
 * Playwright's `download` event, which Firefox drops often enough to red a run while the app is
 * provably correct: `captureDownloads` records the anchor click and reads the object URL back.
 */
import { type Page, expect, test } from '@playwright/test';

import {
    type CapturedDownload,
    applyPreset,
    captureDownloads,
    chooseStyle,
    downloadTriggered,
    gotoApp,
} from './helpers';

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

async function downloadFrom(page: Page, selector: string): Promise<CapturedDownload> {
    return downloadTriggered(page, async () => page.locator(selector).click());
}

async function openPngDialog(page: Page): Promise<void> {
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-png').click();
    await expect(page.locator('#png-dialog')).toBeVisible();
}

test.describe('REQ-06 downloads', () => {
    test.beforeEach(async ({ page }) => {
        // Must precede the first navigation; a no-op once the reused page has the capture.
        await captureDownloads(page);
    });

    test('downloads a PNG at the requested width', async ({ page }) => {
        await gotoApp(page);
        await openPngDialog(page);
        await page.locator('#png-width').fill('600');

        const download = await downloadFrom(page, '#png-download');

        expect(download.name).toBe('test-pyramid.png');
        expect(pngWidth(download.bytes)).toBe(600);
    });

    test('downloads a standalone SVG with the style fonts embedded', async ({ page }) => {
        await gotoApp(page);
        await chooseStyle(page, 'Draftsman');
        await page.locator('#btn-share').click();
        await page.locator('#btn-export-svg').click();
        await expect(page.locator('#svg-dialog')).toBeVisible();

        const download = await downloadFrom(page, '#svg-download');

        expect(download.name).toBe('test-pyramid.svg');
        const svg = download.bytes.toString('utf8');

        expect(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<svg')).toBe(true);
        expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
        expect(svg).toContain('aria-label="Test pyramid"');
        // Fonts travel with the file, as data URIs.
        expect(svg).toContain('@font-face');
        expect(svg).toContain('data:font/woff2');
        // A layer label names the face it is painted in: a file has no page to inherit from.
        const layerLabels = svg
            .matchAll(/<text\b[^>]*>/gu)
            .map((match) => match[0])
            .filter((tag) => tag.includes('data-edit-field="label"'))
            .toArray();
        expect(layerLabels.length).toBeGreaterThan(0);
        for (const tag of layerLabels) {
            const family = /font-family="(?<family>[^"]*)"/u.exec(tag)?.groups?.family ?? '';
            expect(family.split(',', 1)[0].trim()).toBe("'Patrick Hand'");
        }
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

        const download = await downloadFrom(page, '#png-download');

        expect(pngWidth(download.bytes)).toBe(hintWidth);
        expect(pngHeight(download.bytes)).toBe(hintHeight);
    });
});
