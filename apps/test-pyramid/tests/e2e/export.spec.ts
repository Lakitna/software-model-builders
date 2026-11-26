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

/**
The ids of one dialog's checkboxes, in DOM order — the order the rows paint in.
*/
async function checkboxIds(page: Page, dialog: string): Promise<string[]> {
    return page
        .locator(`${dialog} input[type="checkbox"]`)
        .evaluateAll((inputs) => inputs.map((input) => input.id));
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

    test('draws the width field as a half-width row with its px unit', async ({ page }) => {
        await gotoApp(page);
        await openPngDialog(page);

        const row = page.locator('#png-dialog .field-row');
        const control = page.locator('#png-dialog .field-control');
        await expect(control.locator('.field-unit')).toHaveText('px');
        await expect(page.locator('#png-size-hint')).toHaveCSS('text-align', 'right');

        const rowBox = await row.boundingBox();
        const controlBox = await control.boundingBox();
        const labelBox = await row.locator('.field-label').boundingBox();
        if (rowBox === null || controlBox === null || labelBox === null) {
            throw new Error('the width row must be rendered');
        }
        // About half the row, not the whole dialog body.
        expect(controlBox.width).toBeGreaterThan(rowBox.width * 0.4);
        expect(controlBox.width).toBeLessThan(rowBox.width * 0.6);
        // The label sits beside the control, not above it.
        expect(labelBox.y).toBeLessThan(controlBox.y + controlBox.height);
        expect(labelBox.y + labelBox.height).toBeGreaterThan(controlBox.y);

        // The restructured field is still the hint's input: a width typed here moves the promise.
        await page.locator('#png-width').fill('600');
        await expect(page.locator('#png-width')).toHaveValue('600');
        await expect(page.locator('#png-size-hint')).toHaveText(/^Exports at about 600 × \d+ px$/u);
        expect(parseSizeHint(await page.locator('#png-size-hint').innerText()).width).toBe(600);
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

    test('the downloaded file is exactly the size the hint promised', async ({ page }) => {
        await gotoApp(page);
        await openPngDialog(page);
        await page.locator('#png-width').fill('600');

        const promised = parseSizeHint(await page.locator('#png-size-hint').innerText());
        const download = await downloadTriggered(page, async () =>
            page.locator('#png-download').click()
        );

        const actual = pngSize(download.bytes);
        expect(actual.width).toBe(promised.width);
        expect(actual.height).toBe(promised.height);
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

test.describe('REQ-app-pyr-09 export title and description options', () => {
    test.beforeEach(async ({ page }) => {
        // Must precede the first navigation; a no-op once the reused page has the capture.
        await captureDownloads(page);
    });

    test('lists the four options in the owner order in both dialogs', async ({ page }) => {
        await gotoApp(page);

        await openPngDialog(page);
        expect(await checkboxIds(page, '#png-dialog')).toEqual([
            'png-title',
            'png-description',
            'png-legend',
            'png-transparent',
        ]);
        await page.locator('#png-cancel').click();

        await openSvgDialog(page);
        expect(await checkboxIds(page, '#svg-dialog')).toEqual([
            'svg-title',
            'svg-description',
            'svg-legend',
            'svg-transparent',
        ]);
    });

    test('the SVG dialog drops the title or descriptor and shrinks the sheet', async ({ page }) => {
        await gotoApp(page);
        await openSvgDialog(page);
        await expect(page.locator('#svg-title')).toBeChecked();
        await expect(page.locator('#svg-description')).toBeChecked();

        const both = await downloadTriggered(page, async () =>
            page.locator('#svg-download').click()
        );

        const bothSvg = both.bytes.toString('utf8');
        expect(bothSvg).toContain('A Better Test Pyramid');
        expect(bothSvg).toContain('Created by me');
        const bothHeight = svgViewBoxHeight(bothSvg);

        // Hiding the title drops it; the descriptor keeps exporting, and the canvas keeps both.
        await openSvgDialog(page);
        await page.locator('#svg-title').uncheck();
        await expect(
            page.locator('#pyramid-container svg text', { hasText: 'A Better Test Pyramid' })
        ).toBeVisible();
        const withoutTitle = await downloadTriggered(page, async () =>
            page.locator('#svg-download').click()
        );
        const withoutTitleSvg = withoutTitle.bytes.toString('utf8');
        expect(withoutTitleSvg).not.toContain('A Better Test Pyramid');
        expect(withoutTitleSvg).toContain('Created by me');
        expect(svgViewBoxHeight(withoutTitleSvg)).toBeLessThan(bothHeight);

        // Hiding the descriptor instead drops it; the title keeps exporting, and the canvas still
        // shows both bands.
        await openSvgDialog(page);
        await page.locator('#svg-title').check();
        await page.locator('#svg-description').uncheck();
        await expect(
            page.locator('#pyramid-container svg text', { hasText: 'Created by me' })
        ).toBeVisible();
        const withoutDescription = await downloadTriggered(page, async () =>
            page.locator('#svg-download').click()
        );
        const withoutDescriptionSvg = withoutDescription.bytes.toString('utf8');
        expect(withoutDescriptionSvg).toContain('A Better Test Pyramid');
        expect(withoutDescriptionSvg).not.toContain('Created by me');
        expect(svgViewBoxHeight(withoutDescriptionSvg)).toBeLessThan(bothHeight);

        // Both choices survive a reopen, and both hidden at once survives too.
        await openSvgDialog(page);
        await expect(page.locator('#svg-title')).toBeChecked();
        await expect(page.locator('#svg-description')).not.toBeChecked();
        await page.locator('#svg-title').uncheck();
        await downloadTriggered(page, async () => page.locator('#svg-download').click());

        await openSvgDialog(page);
        await expect(page.locator('#svg-title')).not.toBeChecked();
        await expect(page.locator('#svg-description')).not.toBeChecked();
    });

    test('the PNG dialog shrinks the file for either hidden field and remembers the choice', async ({
        page,
    }) => {
        await gotoApp(page);
        await openPngDialog(page);
        await expect(page.locator('#png-title')).toBeChecked();
        await expect(page.locator('#png-description')).toBeChecked();

        const both = await downloadTriggered(page, async () =>
            page.locator('#png-download').click()
        );
        const bothHeight = pngSize(both.bytes).height;

        await openPngDialog(page);
        await page.locator('#png-title').uncheck();
        const withoutTitle = await downloadTriggered(page, async () =>
            page.locator('#png-download').click()
        );
        expect(pngSize(withoutTitle.bytes).height).toBeLessThan(bothHeight);

        await openPngDialog(page);
        await page.locator('#png-title').check();
        await page.locator('#png-description').uncheck();
        const withoutDescription = await downloadTriggered(page, async () =>
            page.locator('#png-download').click()
        );
        expect(pngSize(withoutDescription.bytes).height).toBeLessThan(bothHeight);

        await openPngDialog(page);
        await expect(page.locator('#png-title')).toBeChecked();
        await expect(page.locator('#png-description')).not.toBeChecked();
    });
});
