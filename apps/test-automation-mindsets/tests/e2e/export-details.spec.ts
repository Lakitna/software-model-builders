/**
REQ-app-tam-16 — the downloaded SVG is standalone and carries no editing overlay.
*
 * The file is read from Playwright's download, which is Chromium-only here (`crossEngineSpecs` is the
 * visual suite); Firefox drops that event often enough that the graph's suite captures downloads a
 * different way. What is asserted is the exporter's own promise, not the transport.
*/
import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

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
