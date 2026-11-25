/**
 * REQ-06 — export dialogs (behaviour); `downloads.spec.ts` covers the produced files.
 */
import { type Page, expect, test } from '@playwright/test';

import {
    applyPreset,
    captureDownloads,
    downloadTriggered,
    gotoApp,
    parseSizeHint,
    pngSize,
    RENDER_TIMEOUT_MS,
    spyOnRevokedBlobs,
} from './helpers';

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
The first number in an SVG's `viewBox` — its width in CSS pixels.
*/
function svgViewBoxWidth(svg: string): number {
    const match = /viewBox="0 0 (?<width>\d+(?:\.\d+)?) /u.exec(svg);
    const width = match?.groups?.width;
    if (width === undefined) {
        throw new Error('The exported SVG has no numeric viewBox width');
    }
    return Number(width);
}

/**
The `viewBox`'s second dimension — the sheet's height in CSS pixels.
*/
function svgViewBoxHeight(svg: string): number {
    const match = /viewBox="0 0 \d+(?:\.\d+)? (?<height>\d+(?:\.\d+)?)"/u.exec(svg);
    const height = match?.groups?.height;
    if (height === undefined) {
        throw new Error('The exported SVG has no numeric viewBox height');
    }
    return Number(height);
}

test.describe('REQ-06 PNG dialog', () => {
    test('opens with a preview, the default settings and a size hint', async ({ page }) => {
        await gotoApp(page);
        await openPngDialog(page);

        await expect(page.locator('#png-filename')).toHaveValue('test-pyramid.png');
        await expect(page.locator('#png-width')).toHaveValue('1500');
        await expect(page.locator('#png-size-hint')).toHaveText(
            /^Exports at about 1500 × \d+ px$/u
        );
        await expect(page.locator('#png-preview-img')).toBeVisible();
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

    test('releases the preview blob when the dialog closes', async ({ page }) => {
        const revoked = await spyOnRevokedBlobs(page);
        await gotoApp(page);
        await openPngDialog(page);

        const preview = page.locator('#png-preview-img');
        // The preview arrives from the dialog's debounced async build, so this is a render-class
        // wait: `RENDER_TIMEOUT_MS`, not the 5 s assertion default (T6 — under load the image had
        // not landed yet, which read as "the blob was never revoked").
        await expect(preview).toBeVisible({ timeout: RENDER_TIMEOUT_MS });
        const blobUrl = await preview.getAttribute('src');
        if (blobUrl === null) {
            throw new Error('The preview has no blob URL');
        }

        await page.locator('#png-cancel').click();
        await expect(page.locator('#png-dialog')).toBeHidden();
        await expect(preview).not.toHaveAttribute('src');

        // `close` is dispatched as a task *after* the dialog hides, so the revoke can land a tick
        // later — poll for it instead of reading the spy once (T6: a single read went red under load).
        await expect.poll(revoked).toContain(blobUrl);
    });
});

test.describe('REQ-06 SVG dialog', () => {
    test('opens with a preview and no raster-only fields', async ({ page }) => {
        await gotoApp(page);
        await openSvgDialog(page);

        await expect(page.locator('#svg-filename')).toHaveValue('test-pyramid.svg');
        await expect(page.locator('#svg-preview-img')).toBeVisible();
        // Width is a PNG-only setting.
        await expect(page.locator('#svg-dialog input[type="number"]')).toHaveCount(0);
        await expect(page.locator('#svg-transparent')).not.toBeChecked();
    });

    test('releases the preview blob when its dialog closes', async ({ page }) => {
        const revoked = await spyOnRevokedBlobs(page);
        await gotoApp(page);
        await openSvgDialog(page);

        const preview = page.locator('#svg-preview-img');
        // Same async-build wait as the PNG dialog above.
        await expect(preview).toBeVisible({ timeout: RENDER_TIMEOUT_MS });
        const blobUrl = await preview.getAttribute('src');
        if (blobUrl === null) {
            throw new Error('The preview has no blob URL');
        }

        await page.mouse.click(5, 5);
        await expect(page.locator('#svg-dialog')).toBeHidden();

        // Same asynchronous `close` task as the PNG dialog; poll rather than read once.
        await expect.poll(revoked).toContain(blobUrl);
    });
});

test.describe('REQ-app-pyr-07 export legend option', () => {
    test.beforeEach(async ({ page }) => {
        // Must precede the first navigation; a no-op once the reused page has the capture.
        await captureDownloads(page);
    });

    test('drops the legend column from the SVG export when unchecked', async ({ page }) => {
        await gotoApp(page);
        await openSvgDialog(page);
        await expect(page.locator('#svg-legend')).toBeChecked();

        const withLegend = await downloadTriggered(page, async () =>
            page.locator('#svg-download').click()
        );
        const withLegendSvg = withLegend.bytes.toString('utf8');
        expect(withLegendSvg).toContain('data-legend-row');

        await openSvgDialog(page);
        await page.locator('#svg-legend').uncheck();

        const withoutLegend = await downloadTriggered(page, async () =>
            page.locator('#svg-download').click()
        );
        const withoutLegendSvg = withoutLegend.bytes.toString('utf8');
        expect(withoutLegendSvg).not.toContain('data-legend-row');
        expect(svgViewBoxWidth(withoutLegendSvg)).toBeLessThan(svgViewBoxWidth(withLegendSvg));
        // The hidden column reserves no height: wrapping those notes against a zero-width
        // column would put every character on its own line and balloon the sheet.
        expect(svgViewBoxHeight(withoutLegendSvg)).toBeLessThanOrEqual(
            svgViewBoxHeight(withLegendSvg)
        );

        // The choice is remembered: reopening the dialog shows the box still unchecked.
        await openSvgDialog(page);
        await expect(page.locator('#svg-legend')).not.toBeChecked();
    });

    test('disables the legend control in both dialogs when the sheet has no legend', async ({
        page,
    }) => {
        await gotoApp(page);

        // The default model has notes on every layer, so the control is live and on.
        await openPngDialog(page);
        await expect(page.locator('#png-legend')).toBeEnabled();
        await expect(page.locator('#png-legend')).toBeChecked();
        await expect(page.locator('label.field-inline:has(#png-legend)')).not.toHaveCSS(
            'opacity',
            '0.5'
        );
        await page.locator('#png-cancel').click();
        await openSvgDialog(page);
        await expect(page.locator('#svg-legend')).toBeEnabled();
        await expect(page.locator('#svg-legend')).toBeChecked();
        await expect(page.locator('label.field-inline:has(#svg-legend)')).not.toHaveCSS(
            'opacity',
            '0.5'
        );
        await page.locator('#svg-cancel').click();

        // The Empty preset has three layers, all with empty notes: no legend to draw.
        await applyPreset(page, 'Empty');
        await openPngDialog(page);
        await expect(page.locator('#png-legend')).toBeDisabled();
        await expect(page.locator('#png-legend')).toHaveAttribute(
            'title',
            'There is no legend to include'
        );
        // A dead box dims its label's words too, so the whole row reads as disabled.
        await expect(page.locator('label.field-inline:has(#png-legend)')).toHaveCSS(
            'opacity',
            '0.5'
        );
        await page.locator('#png-cancel').click();
        await openSvgDialog(page);
        await expect(page.locator('#svg-legend')).toBeDisabled();
        await expect(page.locator('#svg-legend')).toHaveAttribute(
            'title',
            'There is no legend to include'
        );
        await expect(page.locator('label.field-inline:has(#svg-legend)')).toHaveCSS(
            'opacity',
            '0.5'
        );
        await page.locator('#svg-cancel').click();

        // Adding notes back turns the control on again in both dialogs — and the dimming goes with it.
        await applyPreset(page, 'Better pyramid');
        await openPngDialog(page);
        await expect(page.locator('#png-legend')).toBeEnabled();
        await expect(page.locator('#png-legend')).toBeChecked();
        await expect(page.locator('#png-legend')).not.toHaveAttribute('title');
        await expect(page.locator('label.field-inline:has(#png-legend)')).not.toHaveCSS(
            'opacity',
            '0.5'
        );
        await page.locator('#png-cancel').click();
        await openSvgDialog(page);
        await expect(page.locator('#svg-legend')).toBeEnabled();
        await expect(page.locator('#svg-legend')).toBeChecked();
        await expect(page.locator('#svg-legend')).not.toHaveAttribute('title');
        await expect(page.locator('label.field-inline:has(#svg-legend)')).not.toHaveCSS(
            'opacity',
            '0.5'
        );
        await page.locator('#svg-cancel').click();
    });
});

test.describe('REQ-06 PNG size hint', () => {
    test.beforeEach(async ({ page }) => {
        // Must precede the first navigation; a no-op once the reused page has the capture.
        await captureDownloads(page);
    });

    test('the downloaded file is exactly the width the hint promised', async ({ page }) => {
        await gotoApp(page);
        await openPngDialog(page);
        await page.locator('#png-width').fill('600');

        const promised = parseSizeHint(await page.locator('#png-size-hint').innerText());
        const download = await downloadTriggered(page, async () =>
            page.locator('#png-download').click()
        );

        expect(pngSize(download.bytes).width).toBe(promised.width);
    });

    test('dropping the legend column narrows the file at the raster cap', async ({ page }) => {
        await gotoApp(page);

        // At the 10× cap the file width follows the sheet's own width, so the legend column — which
        // adds horizontal extent — is the only thing that can make one export wider than the other.
        await openPngDialog(page);
        await page.locator('#png-width').fill('8000');
        const withLegend = await downloadTriggered(page, async () =>
            page.locator('#png-download').click()
        );

        await openPngDialog(page);
        await page.locator('#png-width').fill('8000');
        await page.locator('#png-legend').uncheck();
        const withoutLegend = await downloadTriggered(page, async () =>
            page.locator('#png-download').click()
        );

        expect(pngSize(withoutLegend.bytes).width).toBeLessThan(pngSize(withLegend.bytes).width);
    });
});
