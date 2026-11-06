/**
REQ-app-tam-10 — markers: place one, type on it, drag it, delete it. The pointer path only; what a
marker *is* is the unit tier's business.
*/
import { expect, test } from '@playwright/test';

import { gotoApp, sheet } from './helpers';

test('REQ-app-tam-10 places, edits, drags and deletes a marker', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    // Press inside the plot, well inside the cherry-pick band.
    await svg.click({ position: { x: 320, y: 500 } });

    const marker = svg.locator('[data-marker]');
    await expect(marker).toHaveCount(1);

    // A freshly placed marker opens in the inline editor.
    const editor = page.locator('.inline-editor');
    await expect(editor).toBeVisible();
    await editor.fill('Smoke suite');
    await editor.press('Enter');
    // A marker stacks its words inside the disc, so each line is its own text run.
    await expect(marker).toContainText('Smoke');
    await expect(marker).toContainText('suite');

    // Drag the body: the disc's centre must move.
    const body = marker.locator('circle[data-marker-body]');
    const before = await body.getAttribute('cx');
    const box = await body.boundingBox();
    if (box === null) {
        throw new Error('the marker disc has no box');
    }
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 - 40, { steps: 6 });
    await page.mouse.up();
    await expect(body).not.toHaveAttribute('cx', before ?? '');

    // The selection survives the drag, so Delete removes it without another click (a click on a
    // selected marker now opens the inline editor, which would swallow the key).
    await page.keyboard.press('Delete');
    await expect(svg.locator('[data-marker]')).toHaveCount(0);
});

test('REQ-app-tam-15 the Simplified preset swaps the mindset parameters', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    // The full model's polygons follow the curves; the simplified ones are rectangles.
    const full = await svg.locator('[data-region]').first().getAttribute('d');
    await page.getByLabel('Use preset').selectOption({ label: 'Simplified' });

    await expect(svg.locator('[data-region]')).toHaveCount(5);
    const simplified = await svg.locator('[data-region]').first().getAttribute('d');
    expect(simplified).not.toBe(full);
    // Four corners and a close: a rectangle.
    expect(simplified?.match(/[ML]/gu)).toHaveLength(4);

    // The simplified geometry has one avoid block where the full one has three. The hatch is off
    // by default, so switch it on to count them.
    await page.getByLabel('Show avoid zones').check();
    await expect(svg.locator('[data-avoid]')).toHaveCount(1);
});

test('REQ-app-tam-10 clicking a selected marker types on it again', async ({ page }) => {
    await gotoApp(page);
    const svg = sheet(page);

    await page.getByRole('button', { name: 'Add marker' }).click();
    await svg.click({ position: { x: 320, y: 500 } });
    const editor = page.locator('.inline-editor');
    await editor.fill('Smoke suite');
    await editor.press('Enter');
    await expect(svg.locator('[data-marker]')).toContainText('Smoke');

    // The marker stays selected after it is placed, so a plain click opens the same field again.
    await svg.locator('circle[data-marker-body]').click();
    await expect(editor).toBeVisible();
    await editor.fill('Contract tests');
    await editor.press('Enter');
    await expect(svg.locator('[data-marker]')).toContainText('Contract');
});

test('REQ-app-tam-21 a region name is editable and survives the round trip', async ({ page }) => {
    await gotoApp(page);
    const label = () =>
        sheet(page).locator('[data-edit-field="region-label"][data-region-id="first-steps"]');

    await expect(label()).toHaveText('First steps');
    // A label belongs to a thing you can select, so the first press selects the region…
    const box = await label().boundingBox();
    if (box === null) {
        throw new Error('the label has no box');
    }
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(sheet(page).locator('[data-selection="region"]')).toHaveCount(1);

    // …and a press on the selected region's label types on it.
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const editor = page.locator('.inline-editor');
    await expect(editor).toBeVisible();
    await editor.fill('Start here');
    await editor.press('Enter');
    await expect(label()).toHaveText('Start here');

    // The name is model data, so the share link carries it.
    await page.waitForTimeout(400);
    await page.reload();
    await expect(label()).toHaveText('Start here');
});
