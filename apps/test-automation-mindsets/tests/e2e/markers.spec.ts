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

    // The selection survives the drag, so Delete removes it.
    await body.click();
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
    await expect(svg.locator('[data-avoid]')).toHaveCount(1);
    const simplified = await svg.locator('[data-region]').first().getAttribute('d');
    expect(simplified).not.toBe(full);
    // Four corners and a close: a rectangle.
    expect(simplified?.match(/[ML]/gu)).toHaveLength(4);
});
