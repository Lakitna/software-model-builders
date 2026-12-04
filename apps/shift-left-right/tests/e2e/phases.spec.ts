import { expect, test } from '@playwright/test';

import { applyPreset, clickRevealedBadge, dragElement, gotoApp, mouseClick } from './helpers';

test.describe('RISK-app-slr-21 phase editing', () => {
    test('adds a phase at the end of the axis', async ({ page }) => {
        await gotoApp(page);
        await expect(page.locator('.phase-label')).toHaveCount(4);

        await mouseClick(page, '[data-phase-add]');

        await expect(page.locator('.phase-label')).toHaveCount(5);
    });

    test('removes a phase from its hover badge', async ({ page }) => {
        await gotoApp(page);
        await clickRevealedBadge(page, '.phase-label', '[data-phase-remove="0"]');
        await expect(page.locator('.phase-label')).toHaveCount(3);
    });

    test('never removes the last phase', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Empty');
        await expect(page.locator('.phase-label')).toHaveCount(2);

        await clickRevealedBadge(page, '.phase-label', '[data-phase-remove="0"]');
        await expect(page.locator('.phase-label')).toHaveCount(1);

        // Whatever remains must not be removable.
        if ((await page.locator('[data-phase-remove]').count()) > 0) {
            await clickRevealedBadge(page, '.phase-label', '[data-phase-remove="0"]');
        }
        await expect(page.locator('.phase-label')).toHaveCount(1);
    });

    test('renames a phase in place', async ({ page }) => {
        await gotoApp(page);
        await mouseClick(page, 'text[data-phase-index="0"]');

        const editor = page.locator('.inline-editor');
        await expect(editor).toBeVisible();
        await editor.fill('Discovery');
        await editor.press('Enter');

        await expect(page.locator('text[data-phase-index="0"]')).toHaveText('Discovery');
    });

    test('dragging a phase label below the row removes it', async ({ page }) => {
        await gotoApp(page);
        const firstBefore = await page.locator('text[data-phase-index="0"]').textContent();

        await dragElement(page, 'text[data-phase-index="0"]', { x: 0, y: 120 });

        await expect(page.locator('.phase-label')).toHaveCount(3);
        await expect(page.locator('text[data-phase-index="0"]')).not.toHaveText(
            String(firstBefore)
        );
    });

    test('reorders phases by dragging a label onto another tick', async ({ page }) => {
        await gotoApp(page);
        const firstBefore = await page.locator('text[data-phase-index="0"]').textContent();
        // The tick a phase label sits on is its text box's centre; the nearest one to the release
        // point is the target index. Measured in viewport pixels, the same space the drag uses.
        const tickCentres = await page.locator('.phase-label').evaluateAll((labels) =>
            labels.map((label) => {
                const box = label.getBoundingClientRect();
                return box.x + box.width / 2;
            })
        );
        const releaseX = tickCentres[0] + 320;
        let targetIndex = 0;
        for (const [index, centre] of tickCentres.entries()) {
            if (Math.abs(centre - releaseX) < Math.abs(tickCentres[targetIndex] - releaseX)) {
                targetIndex = index;
            }
        }

        await dragElement(page, 'text[data-phase-index="0"]', { x: 320, y: 0 });

        // A same-row drag must reorder, never remove: the count stays and the label moves to the
        // tick nearest the release point.
        await expect(page.locator('.phase-label')).toHaveCount(4);
        await expect(page.locator(`text[data-phase-index="${String(targetIndex)}"]`)).toHaveText(
            String(firstBefore)
        );
    });

    test('draws a separator on each internal phase boundary only', async ({ page }) => {
        await gotoApp(page);
        const separators = page.locator('#graph-container g.grid > *');
        // Four bands have three internal edges; the plot edges are not separators.
        await expect(separators).toHaveCount(3);

        await applyPreset(page, 'Empty');
        await clickRevealedBadge(page, '.phase-label', '[data-phase-remove="0"]');
        await expect(page.locator('.phase-label')).toHaveCount(1);
        // A single band has no internal edge at all.
        await expect(separators).toHaveCount(0);
    });
});
