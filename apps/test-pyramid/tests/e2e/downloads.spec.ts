/**
 * RISK-app-pyr-18 — the files the dialogs actually produce.
 *
 * The assertions read the exact bytes the app handed the browser instead of waiting for
 * Playwright's `download` event, which Firefox drops often enough to red a run while the app is
 * provably correct: `captureDownloads` records the anchor click and reads the object URL back.
 */
import { type Page, expect, test } from '@playwright/test';

import { groupOf } from '@repo/e2e-support';

import { getStyle } from '../../src/styles';
import {
    type CapturedDownload,
    applyPreset,
    captureDownloads,
    chooseStyle,
    downloadTriggered,
    gotoApp,
    parseSizeHint,
    pngSize,
    selectLayer,
} from './helpers';

async function downloadFrom(page: Page, selector: string): Promise<CapturedDownload> {
    const download = await downloadTriggered(page, async () => {
        await page.locator(selector).click();
    });
    return download;
}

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

/**
The ground `rect` an opaque export paints behind the whole sheet, matched by its size and colour.

Matching the full-sheet rect rather than any `fill` of that colour matters: classic's label chips are
the same white as its light ground, so an "any `fill` equals the background" check would red a
correct transparent export.
*/
function groundRect(svg: string, background: string): string | undefined {
    const viewBox = /viewBox="0 0 (?<width>[\d.]+) (?<height>[\d.]+)"/u.exec(svg);
    const groups = viewBox === null ? undefined : viewBox.groups;
    const width = groups === undefined ? undefined : groups.width;
    const height = groups === undefined ? undefined : groups.height;
    if (width === undefined || height === undefined) {
        throw new Error('The exported SVG has no numeric viewBox');
    }
    const match = new RegExp(
        String.raw`<rect\b(?=[^>]*\sx="0")(?=[^>]*\sy="0")(?=[^>]*\swidth="${width}")(?=[^>]*\sheight="${height}")(?=[^>]*\sfill="${background}")[^>]*>`,
        'u'
    ).exec(svg);
    return match === null ? undefined : match[0];
}

test.describe('RISK-app-pyr-18 downloads', () => {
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
        expect(pngSize(download.bytes).width).toBe(600);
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

        // The builder credit travels with the file: one caption, drawn by `appendAttribution`.
        const attributions = svg.match(/https:\/\/share\.lakitna\.nl\/test-pyramid-builder/gu);
        expect((attributions ?? []).length).toBe(1);
        // ...and only in the export: the live canvas never shows the attribution.
        await expect(page.locator('#pyramid-container')).not.toContainText('share.lakitna.nl');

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
            const family = groupOf(tag, /font-family="(?<family>[^"]*)"/u, 'family') ?? '';
            expect(family.split(',', 1)[0].trim()).toBe("'Patrick Hand'");
        }
        // No editing affordances leak into the export.
        expect(svg).not.toContain('editing-ui');
        expect(svg).not.toContain('width-handle');
        expect(svg).not.toContain('selection-outline');
    });

    test('the downloaded file honours the colour mode', async ({ page }) => {
        await gotoApp(page);
        await openSvgDialog(page);
        const light = await downloadFrom(page, '#svg-download');
        const lightSvg = light.bytes.toString('utf8');

        await openSvgDialog(page);
        await page.locator('#svg-theme-dark').check();
        const dark = await downloadFrom(page, '#svg-download');
        const darkSvg = dark.bytes.toString('utf8');

        const { canvas } = getStyle('classic');
        expect(lightSvg).toContain(`fill="${canvas.light.background}"`);
        expect(darkSvg).toContain(`fill="${canvas.dark.background}"`);
        expect(darkSvg).not.toContain(`fill="${canvas.light.background}"`);
    });

    test('the downloaded file honours the transparent background', async ({ page }) => {
        await gotoApp(page);
        await openSvgDialog(page);
        await page.locator('#svg-transparent').check();
        const transparent = await downloadFrom(page, '#svg-download');
        const transparentSvg = transparent.bytes.toString('utf8');

        const { canvas } = getStyle('classic');
        expect(groundRect(transparentSvg, canvas.light.background)).toBeUndefined();
        expect(groundRect(transparentSvg, canvas.dark.background)).toBeUndefined();
        // Still a sheet, not an empty file.
        expect(transparentSvg).toContain('data-layer-index="0"');
        expect(transparentSvg).toContain('data-edit-field="label"');

        await openSvgDialog(page);
        await page.locator('#svg-transparent').uncheck();
        const opaque = await downloadFrom(page, '#svg-download');
        const opaqueSvg = opaque.bytes.toString('utf8');
        expect(groundRect(opaqueSvg, canvas.light.background)).toBeDefined();
    });

    test('RISK-app-pyr-19 an export with a layer selected carries no editing chrome', async ({
        page,
    }) => {
        await gotoApp(page);
        await selectLayer(page, 0);

        // The chrome is painted on the live canvas, so the absence checks below are not vacuous.
        await expect(page.locator('#pyramid-container .editing-ui')).toHaveCount(1);
        await expect(page.locator('#pyramid-container .selection-outline')).toHaveCount(1);
        await expect(page.locator('#pyramid-container .width-handle')).toHaveCount(4);
        await expect(page.locator('#pyramid-container .add-layer')).toHaveCount(2);

        await page.locator('#btn-share').click();
        await page.locator('#btn-export-svg').click();
        await expect(page.locator('#svg-dialog')).toBeVisible();

        const download = await downloadFrom(page, '#svg-download');
        const svg = download.bytes.toString('utf8');

        expect(svg).not.toContain('editing-ui');
        expect(svg).not.toContain('width-handle');
        expect(svg).not.toContain('selection-outline');
        expect(svg).not.toContain('add-layer');
    });

    test('the size hint matches the produced PNG at a high width', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Empty');
        await openPngDialog(page);
        await page.locator('#png-width').fill('8000');

        const hint = await page.locator('#png-size-hint').textContent();
        const promised = parseSizeHint(hint ?? '');
        // The sheet is only ~600 px wide, so the 10× raster cap bites at the top of the range.
        expect(promised.width).toBeLessThan(8000);

        const download = await downloadFrom(page, '#png-download');

        const actual = pngSize(download.bytes);
        expect(actual.width).toBe(promised.width);
        expect(actual.height).toBe(promised.height);
    });
});
