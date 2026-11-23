/**
REQ-app-tam-16 — the downloaded SVG is standalone and carries no editing overlay.
*
 * The file is read from Playwright's download, which is Chromium-only here (`crossEngineSpecs` is the
 * visual suite); Firefox drops that event often enough that the graph's suite captures downloads a
 * different way. What is asserted is the exporter's own promise, not the transport.
*/
import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';
import { captureDownloads, downloadTriggered, parseSizeHint, pngSize } from '@repo/e2e-support';

import { gotoApp, sheet } from './helpers';

test('REQ-app-tam-16 the SVG export is standalone with no editing overlay', async ({ page }) => {
    await gotoApp(page);

    // Select a region, so the live sheet carries an overlay the export must not.
    await sheet(page).locator('[data-region]').first().click();
    await expect(sheet(page).locator('[data-selection="region"]')).toBeVisible();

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
    // No editing surface reached the file.
    expect(svg).not.toContain('data-selection');
    expect(svg).not.toContain('inline-editor');
    expect(svg).not.toContain('class="editable-text');
});

test('REQ-app-tam-10 an exported SVG carries no marker affordances', async ({ page }) => {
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
});

/**
The `font-family` of every `<text>` tag in an exported SVG whose attributes contain `fragment`.
*/
function fontFamiliesOf(svg: string, fragment: string): string[] {
    return svg
        .matchAll(/<text\b[^>]*>/gu)
        .map((match) => match[0])
        .filter((tag) => tag.includes(fragment))
        .map((tag) => /font-family="(?<family>[^"]*)"/u.exec(tag)?.groups?.family ?? '')
        .toArray();
}

test('REQ-app-tam-16 region labels name the style face', async ({ page }) => {
    // `#s=` is the public style id; De Stijl sets the region label in Jost 600.
    await gotoApp(page, { hash: '#s=de-stijl' });
    await expect(page.locator('html')).toHaveAttribute('data-style', 'de-stijl');

    await page.locator('#btn-share').click();
    await page.locator('#btn-export-svg').click();
    await expect(page.locator('#svg-dialog')).toBeVisible();

    const started = page.waitForEvent('download');
    await page.locator('#svg-download').click();
    const download = await started;
    const svg = await readFile(await download.path(), 'utf8');

    const families = fontFamiliesOf(svg, 'data-edit-field="region-label"');
    // A label in the file that names no face is exactly the reported defect.
    expect(families.length).toBeGreaterThan(0);
    for (const family of families) {
        expect(family.split(',', 1)[0].trim()).toBe("'Jost'");
    }
});

test('REQ-06 the PNG is exactly the width the dialog promised', async ({ page }) => {
    // Must precede the first navigation; a no-op once the reused page already has the capture.
    await captureDownloads(page);
    await gotoApp(page);

    await page.locator('#btn-share').click();
    await page.locator('#btn-export-png').click();
    await expect(page.locator('#png-dialog')).toBeVisible();
    await expect(page.locator('#png-size-hint')).toContainText('Exports at about');

    const promised = parseSizeHint(await page.locator('#png-size-hint').innerText());
    const download = await downloadTriggered(page, async () =>
        page.locator('#png-download').click()
    );

    expect(pngSize(download.bytes).width).toBe(promised.width);
});
