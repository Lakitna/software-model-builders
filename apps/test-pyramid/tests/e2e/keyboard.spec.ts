/**
 * RISK-app-pyr-58 — keyboard shortcuts and their precedence.
 */
import { expect, test } from '@playwright/test';

import { applyPreset, gotoApp, layerFills, selectLayer, selection, toolbar } from './helpers';

function undoButton(page: Parameters<typeof toolbar>[0]) {
    return toolbar(page).locator('button[title="Undo (Ctrl+Z)"]');
}

test.describe('RISK-app-pyr-33 history shortcuts', () => {
    test('Ctrl+Z undoes, Ctrl+Shift+Z and Ctrl+Y redo', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Empty');
        await expect(layerFills(page)).toHaveCount(3);

        await page.keyboard.press('Control+z');
        await expect(layerFills(page)).toHaveCount(5);

        await page.keyboard.press('Control+Shift+z');
        await expect(layerFills(page)).toHaveCount(3);

        await page.keyboard.press('Control+z');
        await expect(layerFills(page)).toHaveCount(5);

        await page.keyboard.press('Control+y');
        await expect(layerFills(page)).toHaveCount(3);
    });

    test('Delete and Backspace remove the selected layer', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 1);
        await page.keyboard.press('Delete');
        await expect(layerFills(page)).toHaveCount(4);
        await expect(selection(page)).toHaveCount(1);

        await page.keyboard.press('Backspace');
        await expect(layerFills(page)).toHaveCount(3);
    });
});

test.describe('RISK-app-pyr-58 Escape precedence', () => {
    test('closes the style menu, then the share menu, then the selection', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 1);

        await page.locator('#btn-style').click();
        await expect(page.locator('#style-menu')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('#style-menu')).toBeHidden();
        await expect(selection(page)).toHaveCount(1);

        await page.locator('#btn-share').click();
        await expect(page.locator('#share-menu')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('#share-menu')).toBeHidden();
        await expect(selection(page)).toHaveCount(1);

        await page.keyboard.press('Escape');
        await expect(selection(page)).toHaveCount(0);
    });
});

test.describe('RISK-app-pyr-58 guards', () => {
    test('does nothing while typing in a field', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Empty');
        await selectLayer(page, 0);

        const field = toolbar(page).locator('input[data-width-edge]').first();
        await field.focus();

        await page.keyboard.press('Control+z');
        await page.keyboard.press('Delete');

        await expect(layerFills(page)).toHaveCount(3);
        await expect(undoButton(page)).toBeEnabled();
    });

    test('does nothing while an export dialog is open', async ({ page }) => {
        await gotoApp(page);
        await selectLayer(page, 1);

        await page.locator('#btn-share').click();
        await page.locator('#btn-export-png').click();
        await expect(page.locator('#png-dialog')).toBeVisible();

        await page.keyboard.press('Delete');

        await expect(layerFills(page)).toHaveCount(5);
        await expect(page.locator('#png-dialog')).toBeVisible();
    });
});
