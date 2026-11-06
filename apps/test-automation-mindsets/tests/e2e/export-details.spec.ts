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
