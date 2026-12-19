import { expect, test } from '@playwright/test';
import { pickColor } from '@repo/e2e-support';

import { applyPreset, gotoApp, selectCurve, toolbarButton, toolbarCheck } from './helpers';

test.describe('RISK-app-slr-13 toolbar, presets and history', () => {
    test('applies each preset in one step and resets the picker', async ({ page }) => {
        await gotoApp(page);
        const picker = page.locator('#editor-toolbar select[aria-label="Use preset"]');

        await picker.selectOption({ label: 'Detailed' });
        await expect(page.locator('.phase-label')).toHaveCount(6);
        await expect(page.locator('#graph-container .curve-fill')).toHaveCount(3);

        await picker.selectOption({ label: 'Empty' });
        await expect(page.locator('.phase-label')).toHaveCount(2);
        await expect(page.locator('#graph-container .curve-fill')).toHaveCount(1);

        await picker.selectOption({ label: 'Schematic' });
        await expect(page.locator('.phase-label')).toHaveCount(4);

        await expect(picker).toHaveValue('');
    });

    test('applying a preset clears the selection', async ({ page }) => {
        await gotoApp(page);
        await selectCurve(page);
        await expect(page.locator('.point-handle').first()).toBeAttached();

        await applyPreset(page, 'Detailed');

        await expect(page.locator('.point-handle')).toHaveCount(0);
    });

    test('reapplying a preset after an edit returns the shipped model', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Schematic');
        await selectCurve(page, 0);

        // Capture what the preset paints rather than hard-coding its palette hex.
        const fill = page.locator('#graph-container g[data-curve-index="0"] .curve-fill');
        const shipped = await fill.getAttribute('fill');

        await pickColor(page, 'Curve colour', '#123456');
        await expect(fill).toHaveAttribute('fill', '#123456');

        // A second application must clone the static preset, not return the curve edited above.
        await applyPreset(page, 'Schematic');
        await expect(fill).toHaveAttribute('fill', shipped ?? '');
    });

    test('undo and redo reflect what is available', async ({ page }) => {
        await gotoApp(page);
        const undo = toolbarButton(page, 'Undo (Ctrl+Z)');
        const redo = toolbarButton(page, 'Redo (Ctrl+Y or Ctrl+Shift+Z)');

        // A freshly loaded model is the only state in the history.
        await expect(undo).toBeDisabled();
        await expect(redo).toBeDisabled();

        await applyPreset(page, 'Detailed');
        await expect(undo).toBeEnabled();
        await expect(redo).toBeDisabled();

        await undo.click();
        await expect(page.locator('.phase-label')).toHaveCount(4);
        await expect(redo).toBeEnabled();

        await redo.click();
        await expect(page.locator('.phase-label')).toHaveCount(6);
        await expect(redo).toBeDisabled();
    });

    test('the snap-to-phases toggle is available and toggles', async ({ page }) => {
        await gotoApp(page);
        const snap = toolbarCheck(page, 'Snap to phases');

        await expect(snap).not.toBeChecked();
        await snap.check();
        await expect(snap).toBeChecked();
    });

    test('the numeric axis toggle adds gridlines', async ({ page }) => {
        await gotoApp(page);
        const grid = page.locator('#graph-container g.grid > *');
        const before = await grid.count();

        await toolbarCheck(page, 'Numeric axis').check();

        await expect
            .poll(async () => {
                const count = await grid.count();
                return count;
            })
            .toBeGreaterThan(before);
    });
});
