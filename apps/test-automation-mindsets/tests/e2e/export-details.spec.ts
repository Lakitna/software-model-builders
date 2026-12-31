/**
RISK-app-tam-21 — the downloaded SVG is standalone and carries no editing overlay.
*
 * The file is read from Playwright's download, which is Chromium-only here (`crossEngineSpecs` is the
 * visual suite); Firefox drops that event often enough that the graph's suite captures downloads a
 * different way. What is asserted is the exporter's own promise, not the transport.
*/
import { readFile } from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';
import { encodeHashPayload } from '@repo/builder';
import {
    captureDownloads,
    downloadTriggered,
    groupOf,
    parseSizeHint,
    patched,
    pngSize,
} from '@repo/e2e-support';

import { createDefaultModel } from '../../src/model';
import { getStyle } from '../../src/styles';
import { gotoApp, sheet } from './helpers';

function matchGroup(match: RegExpExecArray, name: string): string | undefined {
    const { groups } = match;
    return groups === undefined ? undefined : groups[name];
}

test('RISK-app-tam-21 the SVG export is a standalone document', async ({ page }) => {
    await gotoApp(page);

    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await expect(page.locator('#svg-dialog')).toBeVisible();

    const started = page.waitForEvent('download');
    await page.locator('#svg-download').click();
    const download = await started;
    const filePath = await download.path();
    const svg = await readFile(filePath, 'utf8');

    // Standalone: an optional XML declaration, then the sheet's own root element.
    expect(svg.trimStart()).toMatch(/^(?:<\?xml[^>]*\?>\s*)?<svg/u);
    expect(svg).toContain('</svg>');
    // Icons are paths in the file, not characters.
    expect(svg).toContain('<path');
});

test('RISK-app-tam-21 the SVG export carries no editing overlay', async ({ page }) => {
    const encoded = await encodeHashPayload(patched(createDefaultModel(), { descriptor: '' }));
    await gotoApp(page, { hash: `#p=${encoded}` });

    // A blank description keeps its hint on the live editing canvas, and selecting a region adds
    // the selection overlay; both must stay out of the export.
    await expect(sheet(page).locator('.empty-hint')).toBeVisible();
    await sheet(page).locator('[data-region]').first().click();
    await expect(sheet(page).locator('[data-selection="region"]')).toBeVisible();

    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await expect(page.locator('#svg-dialog')).toBeVisible();

    const started = page.waitForEvent('download');
    await page.locator('#svg-download').click();
    const download = await started;
    const svg = await readFile(await download.path(), 'utf8');

    // No editing surface reached the file.
    expect(svg).not.toContain('data-selection');
    expect(svg).not.toContain('inline-editor');
    expect(svg).not.toContain('class="editable-text');
    expect(svg).not.toContain('empty-hint');
});

test('RISK-app-tam-21 an exported SVG carries no marker affordances', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    // Place a marker and pull a leader with the border band, so the live sheet carries both the
    // arrow control and the handle on the arrow's tip — the two overlays an export must not have.
    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    const plate = svg.locator('[data-marker-body]');
    const box = await plate.boundingBox();
    if (box === null) {
        throw new Error('the marker plate has no box');
    }
    await page.mouse.move(box.x + 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x - 80, box.y + box.height / 2 + 30, { steps: 6 });
    await page.mouse.up();

    // Both affordances are painted on the live sheet: the selected marker's control and, now that
    // the arrow exists, the handle on its tip.
    await expect(svg.locator('[data-marker-arrow-arm]').first()).toBeVisible();
    await expect(svg.locator('[data-marker-leader-grip]')).toBeVisible();

    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await expect(page.locator('#svg-dialog')).toBeVisible();

    const started = page.waitForEvent('download');
    await page.locator('#svg-download').click();
    const download = await started;
    const exported = await readFile(await download.path(), 'utf8');

    // An export passes no selection, so neither affordance reaches the file. (The PNG half of the
    // claim cannot be asserted textually.)
    expect(exported).not.toContain('data-marker-arrow-arm');
    expect(exported).not.toContain('data-marker-leader-grip');

    // The leader itself is part of the sheet, not an affordance, so a file that dropped it would be
    // the regression these absence checks cannot see: the group, its casing and ink lines and its
    // filled arrowhead all reach the export.
    const leader = groupOf(
        exported,
        /<g\b[^>]*\bdata-marker-leader[^>]*>(?<body>.*?)<\/g>/su,
        'body'
    );
    if (leader === undefined) {
        throw new Error('the exported SVG has no marker leader group');
    }
    const lines = leader
        .matchAll(/<line\b[^>]*>/gu)
        .map((match) => match[0])
        .toArray();
    expect(lines).toHaveLength(2);

    // `vocabulary.ts`'s `STROKE.leader` owns the ink shaft's width and `render/markers.ts`'s
    // `ARROW_HALF` half the head's base, 18 px between the wings (2026-11-28).
    const widths = lines.map((tag) =>
        Number(groupOf(tag, /stroke-width="(?<width>[\d.]+)"/u, 'width'))
    );
    expect(Math.min(...widths)).toBe(6);

    const paths = leader
        .matchAll(/<path\b[^>]*>/gu)
        .map((match) => match[0])
        .toArray();
    expect(paths).toHaveLength(1);
    const [headTag] = paths;
    const d = groupOf(headTag, /d="(?<d>[^"]*)"/u, 'd');
    if (d === undefined) {
        throw new Error('the exported arrowhead path has no d');
    }
    const wings = d
        .matchAll(/L(?<x>\S+)\s+(?<y>\S+)/gu)
        .map((match) => ({
            x: Number(matchGroup(match, 'x')),
            y: Number(matchGroup(match, 'y')),
        }))
        .toArray();
    expect(wings).toHaveLength(2);
    const [wingA, wingB] = wings;
    expect(Math.hypot(wingA.x - wingB.x, wingA.y - wingB.y)).toBeCloseTo(18, 3);
});

/**
The builder's URL: an export caption only, never drawn on the editing canvas.
*/
const ATTRIBUTION = 'https://share.lakitna.nl/test-automation-mindsets-builder';

test('RISK-app-tam-22 / RISK-app-tam-27 / RISK-app-tam-36 the export carries its attribution and every text names its face', async ({
    page,
}) => {
    await gotoApp(page);

    // A marker's words are a `<text>` node too; the default model has none, so place one so the
    // all-text sweep covers the marker layer as well as the title, descriptor, axes and labels.
    await page.getByRole('button', { name: 'Add marker' }).click();
    await sheet(page).click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');

    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await expect(page.locator('#svg-dialog')).toBeVisible();

    const started = page.waitForEvent('download');
    await page.locator('#svg-download').click();
    const download = await started;
    const svg = await readFile(await download.path(), 'utf8');

    // The URL reaches the file exactly once, in its caption strip below the frame.
    expect(svg.split(ATTRIBUTION)).toHaveLength(2);

    // The caption sits inside the strip the layout reserved for it: an 18 px strip with the
    // baseline 12 px below the frame, so the file's `viewBox` height minus 6. A strip of zero
    // would push the baseline past the `viewBox`, which the second assertion names.
    const captionMatch =
        /<text\b[^>]*>https:\/\/share\.lakitna\.nl\/test-automation-mindsets-builder</u.exec(svg);
    const captionTag = captionMatch === null ? undefined : captionMatch[0];
    if (captionTag === undefined) {
        throw new Error('the exported SVG has no attribution caption');
    }
    const captionY = Number(groupOf(captionTag, /\by="(?<y>[^"]*)"/u, 'y'));
    expect(captionY).toBe(viewBoxHeight(svg) - 6);
    expect(captionY).toBeLessThan(viewBoxHeight(svg));

    // The placed marker's words reached the file, so the sweep below is not carried by the title
    // alone.
    expect(svg).toContain('Smoke suite');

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
    await expect(page.locator('#test-automation-mindsets-container')).not.toContainText(
        ATTRIBUTION
    );
});

test('RISK-app-tam-26 the PNG is exactly the size the dialog promised', async ({ page }) => {
    // Must precede the first navigation; a no-op once the reused page already has the capture.
    await captureDownloads(page);
    await gotoApp(page);

    await page.locator('#btn-share').click();
    await page.locator('#btn-export-png').click();
    await expect(page.locator('#png-dialog')).toBeVisible();
    await expect(page.locator('#png-size-hint')).toContainText('Exports at about');

    const promised = parseSizeHint((await page.locator('#png-size-hint').textContent()) ?? '');
    const download = await downloadTriggered(page, async () => {
        await page.locator('#png-download').click();
    });

    const actual = pngSize(download.bytes);
    expect(actual.width).toBe(promised.width);
    expect(actual.height).toBe(promised.height);
});

/**
The ground `rect` an opaque export paints behind the whole sheet, matched by its size and colour.

Matching the full-sheet rect rather than any `fill` of that colour matters: a region label's chip is
the same paper as the light ground, so an "any `fill` equals the background" check would red a
correct transparent export. (The pyramid's `downloads.spec.ts` records the same trap.)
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

test('RISK-app-tam-23 / RISK-app-tam-24 the downloaded file honours the colour mode and the transparent background', async ({
    page,
}) => {
    // Must precede the first navigation: the export is read back from the anchor, not the event.
    await captureDownloads(page);
    await gotoApp(page);

    const openSvgDialog = async (): Promise<void> => {
        await page.locator('#btn-share').click();
        await page.locator('#btn-export-svg').click();
        await expect(page.locator('#svg-dialog')).toBeVisible();
    };
    const downloadSvg = async (): Promise<string> => {
        const download = await downloadTriggered(page, async () => {
            await page.locator('#svg-download').click();
        });
        return download.bytes.toString('utf8');
    };

    await openSvgDialog();
    const lightSvg = await downloadSvg();

    // Dark is a dialog choice, independent of the app theme, and it reaches the file.
    await openSvgDialog();
    await page.locator('#svg-theme-dark').check();
    const darkSvg = await downloadSvg();

    const { canvas } = getStyle('classic');
    expect(lightSvg).toContain(`fill="${canvas.light.background}"`);
    expect(darkSvg).toContain(`fill="${canvas.dark.background}"`);
    expect(darkSvg).not.toContain(`fill="${canvas.light.background}"`);
    expect(darkSvg).not.toBe(lightSvg);

    // A transparent export drops the ground the stored colour mode paints, and keeps the sheet.
    await openSvgDialog();
    await page.locator('#svg-transparent').check();
    const transparentSvg = await downloadSvg();
    expect(groundRect(transparentSvg, canvas.light.background)).toBeUndefined();
    expect(groundRect(transparentSvg, canvas.dark.background)).toBeUndefined();
    expect(transparentSvg).toContain('data-region');
    expect(transparentSvg).toContain('data-edit-field="region-label"');

    // Unchecking it paints the ground again; dark is still the stored colour mode.
    await openSvgDialog();
    await page.locator('#svg-transparent').uncheck();
    const opaqueSvg = await downloadSvg();
    expect(groundRect(opaqueSvg, canvas.dark.background)).toBeDefined();
});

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
The real bytes behind one dialog's Download button.
*/
async function downloaded(page: Page, button: string): Promise<Buffer> {
    const started = page.waitForEvent('download');
    await page.locator(button).click();
    const download = await started;
    return readFile(await download.path());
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

test('RISK-app-tam-25 both dialogs offer title and description defaults in order', async ({
    page,
}) => {
    await gotoApp(page);

    // PNG: both boxes on by default, and the rows read title, description, transparent.
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-png').click();
    await expect(page.locator('#png-dialog')).toBeVisible();
    await expect(page.locator('#png-title')).toBeChecked();
    await expect(page.locator('#png-description')).toBeChecked();
    // No legend control at all: the app ships no legend entry.
    await expect(page.locator('#png-legend')).toHaveCount(0);
    await expectRowsTopToBottom(page, ['#png-title', '#png-description', '#png-transparent']);
    await page.locator('#png-cancel').click();

    // The same defaults and order in the SVG dialog.
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await expect(page.locator('#svg-dialog')).toBeVisible();
    await expect(page.locator('#svg-title')).toBeChecked();
    await expect(page.locator('#svg-description')).toBeChecked();
    await expect(page.locator('#svg-legend')).toHaveCount(0);
    await expectRowsTopToBottom(page, ['#svg-title', '#svg-description', '#svg-transparent']);
    await page.locator('#svg-cancel').click();
});

test('RISK-app-tam-25 hiding the description drops its band from the SVG export', async ({
    page,
}) => {
    await gotoApp(page);

    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    const bothBytes = await downloaded(page, '#svg-download');
    const both = bothBytes.toString('utf8');
    expect(both).toContain('data-edit-field="title"');
    expect(both).toContain('data-edit-field="descriptor"');

    // Only the description hidden: its band goes and the sheet shortens, while the title stays.
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await page.locator('#svg-description').uncheck();
    const withoutDescriptionBytes = await downloaded(page, '#svg-download');
    const withoutDescription = withoutDescriptionBytes.toString('utf8');
    expect(withoutDescription).toContain('data-edit-field="title"');
    expect(withoutDescription).not.toContain('data-edit-field="descriptor"');
    expect(viewBoxHeight(withoutDescription)).toBeLessThan(viewBoxHeight(both));

    // The editing canvas keeps both fields.
    await expect(sheet(page).locator('[data-edit-field="title"]')).toBeVisible();
    await expect(sheet(page).locator('[data-edit-field="descriptor"]')).toBeVisible();

    // The stored SVG choice survives a reopen.
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await expect(page.locator('#svg-title')).toBeChecked();
    await expect(page.locator('#svg-description')).not.toBeChecked();
    await page.locator('#svg-cancel').click();
});

test('RISK-app-tam-25 hiding the title drops it from the SVG and PNG exports', async ({ page }) => {
    await gotoApp(page);

    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    const bothBytes = await downloaded(page, '#svg-download');
    const both = bothBytes.toString('utf8');
    expect(both).toContain('data-edit-field="title"');
    expect(both).toContain('data-edit-field="descriptor"');

    // Only the title hidden: the title goes and the sheet shortens, while the description stays.
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await page.locator('#svg-title').uncheck();
    const withoutTitleBytes = await downloaded(page, '#svg-download');
    const withoutTitleSvg = withoutTitleBytes.toString('utf8');
    expect(withoutTitleSvg).not.toContain('data-edit-field="title"');
    expect(withoutTitleSvg).toContain('data-edit-field="descriptor"');
    expect(viewBoxHeight(withoutTitleSvg)).toBeLessThan(viewBoxHeight(both));

    // The editing canvas keeps both fields.
    await expect(sheet(page).locator('[data-edit-field="title"]')).toBeVisible();
    await expect(sheet(page).locator('[data-edit-field="descriptor"]')).toBeVisible();

    // The stored SVG choice survives a reopen.
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await expect(page.locator('#svg-title')).not.toBeChecked();
    await expect(page.locator('#svg-description')).toBeChecked();
    await page.locator('#svg-cancel').click();

    // PNG: dropping the title shortens the raster; the width is held, so the IHDR height tracks.
    await page.locator('#btn-share').click();
    await page.locator('#btn-export-png').click();
    await expect(page.locator('#png-title')).toBeChecked();
    const withTitle = pngSize(await downloaded(page, '#png-download'));

    await page.locator('#btn-share').click();
    await page.locator('#btn-export-png').click();
    await page.locator('#png-title').uncheck();
    const withoutTitle = pngSize(await downloaded(page, '#png-download'));
    expect(withoutTitle.height).toBeLessThan(withTitle.height);
});
