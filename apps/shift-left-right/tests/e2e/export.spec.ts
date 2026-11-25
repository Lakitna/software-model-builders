import { type Page, expect, test } from '@playwright/test';

import {
    type CapturedDownload,
    STORAGE_KEYS,
    captureDownloads,
    capturedDownloadCount,
    downloadTriggered,
    gotoApp,
    openHeaderMenu,
} from './helpers';

/**
 * REQ-06 — PNG / SVG export.
 *
 * The assertions read the **real exported bytes** — the exact blob the app hands the browser — not a
 * mocked blob: the SVG must be standalone with its fonts embedded and no editing overlays, and the
 * PNG's `IHDR` must match the width the dialog promised in its size hint. They deliberately do not
 * wait for Playwright's `download` event, which Firefox drops often enough to red a full run; see
 * `captureDownloads` in `helpers.ts` for why that event is not the app's contract.
 */

async function openDialog(page: Page, kind: 'png' | 'svg'): Promise<void> {
    await openHeaderMenu(page, 'btn-share');
    await page.locator(`#btn-export-${kind}`).click();
    await expect(page.locator(`#${kind}-dialog`)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
    // Must precede the first navigation; a no-op once the reused page already has the capture.
    await captureDownloads(page);
});

async function downloadFrom(page: Page, kind: 'png' | 'svg'): Promise<CapturedDownload> {
    return downloadTriggered(page, async () => page.locator(`#${kind}-download`).click());
}

function downloadedText(download: CapturedDownload): string {
    return download.bytes.toString('utf8');
}

/**
The two numbers the PNG dialog promises, e.g. from "Exports at about 1500 × 875 px".
*/
function parseSizeHint(text: string): { width: number; height: number } {
    const match = /(?<width>\d+)\s*×\s*(?<height>\d+)/u.exec(text);
    if (match === null) {
        throw new Error(`Could not read a size out of ${JSON.stringify(text)}`);
    }
    return { width: Number(match[1]), height: Number(match[2]) };
}

/**
PNG dimensions straight from the IHDR chunk.
*/
function pngSize(bytes: Buffer): { width: number; height: number } {
    expect(bytes.subarray(1, 4).toString('ascii')).toBe('PNG');
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test.describe('REQ-06 export dialogs', () => {
    test('opens both dialogs with a live preview', async ({ page }) => {
        await gotoApp(page);

        await openDialog(page, 'svg');
        await expect(page.locator('#svg-preview-img')).toBeVisible({ timeout: 15_000 });
        await page.locator('#svg-cancel').click();
        await expect(page.locator('#svg-dialog')).toBeHidden();

        await openDialog(page, 'png');
        // The PNG preview is rasterised (debounce + canvas), so it needs a moment.
        await expect(page.locator('#png-preview-img')).toBeVisible({ timeout: 15_000 });
        await expect(page.locator('#png-size-hint')).toContainText('Exports at about');
        await page.locator('#png-cancel').click();
        await expect(page.locator('#png-dialog')).toBeHidden();
    });

    test('cancelling downloads nothing', async ({ page }) => {
        await gotoApp(page);

        await openDialog(page, 'svg');
        await page.locator('#svg-cancel').click();
        await expect(page.locator('#svg-dialog')).toBeHidden();

        // No file was handed to the browser at any point. Reading the capture instead of listening
        // for a download leaves no window for a late arrival to hide in.
        expect(await capturedDownloadCount(page)).toBe(0);
    });

    test('sanitises the filename and forces the extension', async ({ page }) => {
        await gotoApp(page);

        await openDialog(page, 'svg');
        await page.locator('#svg-filename').fill('my/graph?.svg');
        const pathy = await downloadFrom(page, 'svg');
        expect(pathy.name).toBe('mygraph.svg');

        await openDialog(page, 'svg');
        await page.locator('#svg-filename').fill('quarterly model');
        const bare = await downloadFrom(page, 'svg');
        expect(bare.name).toBe('quarterly model.svg');
    });

    test('exports a standalone SVG, free of editing overlays', async ({ page }) => {
        await gotoApp(page);

        await openDialog(page, 'svg');
        const download = await downloadFrom(page, 'svg');
        const svg = downloadedText(download);

        expect(svg.startsWith('<?xml')).toBe(true);
        expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
        expect(svg).toContain('viewBox=');
        // A fresh render, with none of the editor's affordances.
        expect(svg).not.toContain('editing-ui');
        expect(svg).not.toContain('point-handle');
        expect(svg).not.toContain('insert-handle');
        // Classic deliberately ships no faces and relies on the OS stack, so it has nothing to
        // embed — and it resolves the same on the reader's machine.
        expect(svg).toContain('system-ui');
        expect(svg).not.toContain('@font-face');
    });

    test('embeds the bundled fonts when the style brings its own', async ({ page }) => {
        await gotoApp(page, { storage: { [STORAGE_KEYS.style]: 'toon' } });
        await expect(page.locator('html')).toHaveAttribute('data-style', 'toon');

        await openDialog(page, 'svg');
        const svg = downloadedText(await downloadFrom(page, 'svg'));

        // Standalone means self-contained: the style's faces travel as base64 data URIs.
        expect(svg).toContain('@font-face');
        expect(svg).toContain('data:font/woff2;base64,');

        // ...and the label text names the face it is set in, so a viewer with no page to inherit
        // from cannot paint it in the reader's serif.
        const curveLabels = svg
            .matchAll(/<text\b[^>]*>/gu)
            .map((match) => match[0])
            .filter((tag) => tag.includes('data-edit-field="curve-label"'))
            .toArray();
        expect(curveLabels.length).toBeGreaterThan(0);
        for (const tag of curveLabels) {
            const family = /font-family="(?<family>[^"]*)"/u.exec(tag)?.groups?.family ?? '';
            expect(family.split(',', 1)[0].trim()).toBe("'Baloo 2'");
        }
    });

    test('drops the legend only when the option is unchecked', async ({ page }) => {
        await gotoApp(page);

        // This builder supplies no legend-availability rule, so the shared shell must leave its
        // markup-owned control alone. A title the page puts on it is the sentinel: against a shell
        // that writes to every builder's control, opening the dialog erases it.
        await page.evaluate(() => {
            for (const id of ['png-legend', 'svg-legend']) {
                const input = document.querySelector<HTMLInputElement>(`#${id}`);
                if (input === null) {
                    throw new Error(`#${id} is missing`);
                }
                input.setAttribute('title', 'Sentinel title');
            }
        });

        await openDialog(page, 'png');
        await expect(page.locator('#png-legend')).toBeEnabled();
        await expect(page.locator('#png-legend')).toHaveAttribute('title', 'Sentinel title');
        await page.locator('#png-cancel').click();

        await openDialog(page, 'svg');
        await expect(page.locator('#svg-legend')).toBeEnabled();
        await expect(page.locator('#svg-legend')).toHaveAttribute('title', 'Sentinel title');
        const withLegend = downloadedText(await downloadFrom(page, 'svg'));
        expect(withLegend).toContain('legend-block');

        await openDialog(page, 'svg');
        await page.locator('#svg-legend').uncheck();
        const withoutLegend = downloadedText(await downloadFrom(page, 'svg'));
        expect(withoutLegend).not.toContain('legend-block');
    });

    test('honours the colour mode and the transparency option', async ({ page }) => {
        await gotoApp(page);

        await openDialog(page, 'svg');
        const light = downloadedText(await downloadFrom(page, 'svg'));

        await openDialog(page, 'svg');
        await page.locator('#svg-dialog label.segment', { hasText: 'Dark' }).click();
        const dark = downloadedText(await downloadFrom(page, 'svg'));
        expect(dark).not.toBe(light);

        await openDialog(page, 'svg');
        await page.locator('#svg-transparent').check();
        const transparent = downloadedText(await downloadFrom(page, 'svg'));
        expect(transparent).not.toBe(dark);
    });

    test('exports a PNG at the requested width', async ({ page }) => {
        await gotoApp(page);

        await openDialog(page, 'png');
        await page.locator('#png-width').fill('600');

        const download = await downloadFrom(page, 'png');
        expect(download.name).toBe('shift-left-right.png');

        const actual = pngSize(download.bytes);
        expect(actual.width).toBe(600);
    });

    test('exports a PNG of exactly the size the dialog promises', async ({ page }) => {
        await gotoApp(page);
        await openDialog(page, 'png');
        await page.locator('#png-width').fill('600');

        const promised = parseSizeHint(await page.locator('#png-size-hint').innerText());
        const download = await downloadFrom(page, 'png');
        const actual = pngSize(download.bytes);

        expect(actual.width).toBe(promised.width);
        expect(actual.height).toBe(promised.height);
    });

    test('remembers the dialog settings for the next export', async ({ page }) => {
        await gotoApp(page);

        await openDialog(page, 'png');
        await page.locator('#png-filename').fill('my model');
        await page.locator('#png-width').fill('800');
        await downloadFrom(page, 'png');

        await openDialog(page, 'png');
        await expect(page.locator('#png-filename')).toHaveValue('my model.png');
        await expect(page.locator('#png-width')).toHaveValue('800');
    });

    test('keeps the dialog still while the preview arrives', async ({ page }) => {
        await gotoApp(page);

        await openDialog(page, 'png');
        // The button's position at open is the position a click would be aimed at; the preview is
        // debounced and rasterised, so it lands after the dialog is already interactive.
        const buttonAtOpen = await page.locator('#png-download').boundingBox();
        const stripAtOpen = await page.locator('#png-preview').boundingBox();

        await expect(page.locator('#png-preview-img')).toBeVisible({ timeout: 15_000 });

        // A dialog that grows here moves Download and Cancel under the pointer, so the ongoing click
        // hits the backdrop — which dismisses the dialog and silently loses the export (ISSUES D1).
        expect(await page.locator('#png-preview').boundingBox()).toEqual(stripAtOpen);
        expect(await page.locator('#png-download').boundingBox()).toEqual(buttonAtOpen);
    });
});
