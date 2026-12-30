import { type Page, expect, test } from '@playwright/test';

import { groupOf } from '@repo/e2e-support';

import { getStyle } from '../../src/styles';

import {
    type CapturedDownload,
    STORAGE_KEYS,
    captureDownloads,
    capturedDownloadCount,
    downloadTriggered,
    gotoApp,
    openHeaderMenu,
    parseSizeHint,
    pngSize,
    selectCurve,
} from './helpers';

/**
 * RISK-app-slr-28 — PNG / SVG export.
 *
 * The assertions read the **real exported bytes** — the exact blob the app hands the browser — not a
 * mocked blob: the SVG must be standalone with its fonts embedded and no editing overlays, and the
 * PNG's `IHDR` must match the size the dialog promised in its size hint. They deliberately do not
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
    const download = await downloadTriggered(page, async () => {
        await page.locator(`#${kind}-download`).click();
    });
    return download;
}

function downloadedText(download: CapturedDownload): string {
    return download.bytes.toString('utf8');
}

/**
The builder's URL: an export caption only, never drawn on the editing canvas.
*/
const ATTRIBUTION = 'https://share.lakitna.nl/shift-left-right-builder';

/**
The height of an exported SVG's `viewBox`, in user units.
*/
function viewBoxHeight(svg: string): number {
    const height = groupOf(svg, /viewBox="0 0 [\d.]+ (?<height>[\d.]+)"/u, 'height');
    if (height === undefined) {
        throw new Error('exported SVG has no viewBox');
    }
    return Number(height);
}

/**
The full-sheet ground rect of an exported SVG, if it paints one.
*/
function backgroundRect(svg: string): string | undefined {
    const width = groupOf(svg, /viewBox="0 0 (?<width>[\d.]+) [\d.]+"/u, 'width');
    const height = groupOf(svg, /viewBox="0 0 [\d.]+ (?<height>[\d.]+)"/u, 'height');
    if (width === undefined || height === undefined) {
        return undefined;
    }
    const pattern = new RegExp(`<rect\\b[^>]*width="${width}"[^>]*height="${height}"[^>]*>`, 'u');
    const match = pattern.exec(svg);
    return match === null ? undefined : match[0];
}

/**
Assert the given controls are visible, in the listed order from the top of the dialog down.
*/
async function expectRowsTopToBottom(page: Page, selectors: readonly string[]): Promise<void> {
    const tops: number[] = [];
    for (const selector of selectors) {
        const box = await page.locator(selector).boundingBox();
        if (box === null) {
            throw new Error(`${selector} is not visible`);
        }
        tops.push(box.y);
    }
    for (let index = 1; index < tops.length; index++) {
        expect(tops[index], `${selectors[index]} is below ${selectors[index - 1]}`).toBeGreaterThan(
            tops[index - 1]
        );
    }
}

test.describe('RISK-app-slr-28 export dialogs', () => {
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
        // Select a curve so the live canvas carries the editing overlays; an export that clones the
        // canvas instead of rendering fresh would leak them into the file.
        await selectCurve(page, 0);
        await expect(page.locator('.editing-ui')).toHaveCount(1);
        await expect(page.locator('.point-handle').first()).toBeAttached();
        await expect(page.locator('.insert-handle').first()).toBeAttached();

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
            const family = groupOf(tag, /font-family="(?<family>[^"]*)"/u, 'family') ?? '';
            expect(family.split(',', 1)[0].trim()).toBe("'Baloo 2'");
        }
    });

    test('the export carries its attribution and every text names its face', async ({ page }) => {
        await gotoApp(page);

        await openDialog(page, 'svg');
        const svg = downloadedText(await downloadFrom(page, 'svg'));

        // The URL reaches the file exactly once, in its caption strip below the frame.
        expect(svg.split(ATTRIBUTION)).toHaveLength(2);

        // Every text node names its face: a file with no page to inherit from never falls to the
        // reader's serif, so a `<text>` with no `font-family` is exactly the reported defect.
        const tags = svg
            .matchAll(/<text\b[^>]*>/gu)
            .map((match) => match[0])
            .toArray();
        expect(tags.length).toBeGreaterThan(0);
        for (const tag of tags) {
            const family = groupOf(tag, /font-family="(?<family>[^"]*)"/u, 'family') ?? '';
            expect(family.trim(), tag).not.toBe('');
        }

        // The editing canvas draws no attribution: the URL is an export caption, not chrome.
        await expect(page.locator('#graph-container')).not.toContainText(ATTRIBUTION);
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

    test('RISK-app-slr-25 / RISK-app-slr-30 offers an on-by-default title option that empties the export', async ({
        page,
    }) => {
        await gotoApp(page);

        // PNG: the box is checked by default and sits above the legend and transparency rows.
        await openDialog(page, 'png');
        await expect(page.locator('#png-title')).toBeChecked();
        await expectRowsTopToBottom(page, ['#png-title', '#png-legend', '#png-transparent']);
        await page.locator('#png-cancel').click();

        // The same default and order in the SVG dialog.
        await openDialog(page, 'svg');
        await expect(page.locator('#svg-title')).toBeChecked();
        await expectRowsTopToBottom(page, ['#svg-title', '#svg-legend', '#svg-transparent']);

        const withTitle = downloadedText(await downloadFrom(page, 'svg'));
        expect(withTitle).toContain('data-edit-field="title"');

        await openDialog(page, 'svg');
        await page.locator('#svg-title').uncheck();
        const withoutTitle = downloadedText(await downloadFrom(page, 'svg'));
        expect(withoutTitle).not.toContain('data-edit-field="title"');
        expect(viewBoxHeight(withoutTitle)).toBeLessThan(viewBoxHeight(withTitle));

        // The editing canvas never passes the export option, so it still shows the title.
        await expect(page.locator('#graph-container [data-edit-field="title"]')).toHaveText(
            'Shift-Left / Shift-Right'
        );

        // PNG: the exported height shrinks with the title band removed. The width is held, so the
        // rasterised height tracks the sheet height exactly.
        await openDialog(page, 'png');
        const withTitleHint = parseSizeHint(
            (await page.locator('#png-size-hint').textContent()) ?? ''
        );
        const withTitleDownload = await downloadFrom(page, 'png');
        const withTitlePng = pngSize(withTitleDownload.bytes);
        // The hint and the download agree while the title is on, so the hint is a real measure.
        expect(withTitlePng.width).toBe(withTitleHint.width);
        expect(withTitlePng.height).toBe(withTitleHint.height);

        await openDialog(page, 'png');
        await page.locator('#png-title').uncheck();
        // The hint comes from `measure`, so it must shrink with the option before the download: a
        // `measure` that ignored the flag would leave the taller hint here.
        await expect
            .poll(
                async () =>
                    parseSizeHint((await page.locator('#png-size-hint').textContent()) ?? '').height
            )
            .toBeLessThan(withTitleHint.height);
        const withoutTitleHint = parseSizeHint(
            (await page.locator('#png-size-hint').textContent()) ?? ''
        );
        const withoutTitleDownload = await downloadFrom(page, 'png');
        const withoutTitlePng = pngSize(withoutTitleDownload.bytes);
        expect(withoutTitlePng.width).toBe(withoutTitleHint.width);
        expect(withoutTitlePng.height).toBe(withoutTitleHint.height);
        expect(withoutTitlePng.height).toBeLessThan(withTitlePng.height);

        // The stored choice survives a reopen.
        await openDialog(page, 'png');
        await expect(page.locator('#png-title')).not.toBeChecked();
    });

    test('honours the colour mode and the transparency option', async ({ page }) => {
        await gotoApp(page);
        const classic = getStyle('classic');

        await openDialog(page, 'svg');
        const light = downloadedText(await downloadFrom(page, 'svg'));
        expect(backgroundRect(light)).toContain(`fill="${classic.canvas.light.background}"`);

        await openDialog(page, 'svg');
        await page.locator('#svg-dialog label.segment', { hasText: 'Dark' }).click();
        const dark = downloadedText(await downloadFrom(page, 'svg'));
        expect(dark).not.toBe(light);
        expect(backgroundRect(dark)).toContain(`fill="${classic.canvas.dark.background}"`);

        await openDialog(page, 'svg');
        await page.locator('#svg-transparent').check();
        const transparent = downloadedText(await downloadFrom(page, 'svg'));
        expect(transparent).not.toBe(dark);
        // Transparent means no sheet ground at all, not the style's background painted opaque.
        expect(backgroundRect(transparent)).toBeUndefined();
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

        const promised = parseSizeHint((await page.locator('#png-size-hint').textContent()) ?? '');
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
