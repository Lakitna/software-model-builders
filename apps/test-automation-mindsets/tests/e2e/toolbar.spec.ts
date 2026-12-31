/**
RISK-app-tam-34 / RISK-app-tam-56 — the toolbar: history first, in the same place and the same words as the other
builders, and the two view toggles travelling in the payload rather than in the session.
*/
import { expect, test } from '@playwright/test';
import { spyOnClipboardWrites } from '@repo/e2e-support';

import { gotoApp, sheet } from './helpers';

const TOOLBAR = 'Test Automation Mindsets editing tools';

test('RISK-app-tam-56 the toolbar leads with undo and redo', async ({ page }) => {
    await gotoApp(page);
    const buttons = page.getByRole('toolbar', { name: TOOLBAR }).getByRole('button');

    await expect(buttons.nth(0)).toHaveAttribute('title', 'Undo (Ctrl+Z)');
    await expect(buttons.nth(1)).toHaveAttribute('title', 'Redo (Ctrl+Y or Ctrl+Shift+Z)');
    // Then the preset, then the marker controls, then the view toggles.
    await expect(page.getByRole('toolbar', { name: TOOLBAR }).getByRole('combobox')).toBeVisible();
    await expect(buttons.nth(2)).toHaveText('Add marker');
    await expect(buttons.nth(3)).toHaveText('Remove');

    // The preset is a `<select>`, so the button list above cannot see it: moving it in front of
    // the history group leaves every button assertion green. Compare the rendered DOM positions
    // directly — the two history buttons must precede the preset control.
    const historyBeforePreset = await page
        .getByRole('toolbar', { name: TOOLBAR })
        .evaluate((toolbar) => {
            const undo = toolbar.querySelector('button[aria-label="Undo (Ctrl+Z)"]');
            const redo = toolbar.querySelector(
                'button[aria-label="Redo (Ctrl+Y or Ctrl+Shift+Z)"]'
            );
            const preset = toolbar.querySelector('select[aria-label="Use preset"]');
            if (undo === null || redo === null || preset === null) {
                return { undoBeforePreset: false, redoBeforePreset: false };
            }
            const isBefore = (button: Element): boolean =>
                (button.compareDocumentPosition(preset) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
            return {
                undoBeforePreset: isBefore(undo),
                redoBeforePreset: isBefore(redo),
            };
        });
    expect(historyBeforePreset).toEqual({ undoBeforePreset: true, redoBeforePreset: true });
});

test('RISK-app-tam-56 undo and redo are both present and control the history', async ({ page }) => {
    await gotoApp(page);
    const toolbar = page.getByRole('toolbar', { name: TOOLBAR });
    const undo = toolbar.getByRole('button', { name: 'Undo (Ctrl+Z)' });
    const redo = toolbar.getByRole('button', { name: 'Redo (Ctrl+Y or Ctrl+Shift+Z)' });
    await expect(undo).toBeVisible();
    await expect(redo).toBeVisible();

    // A fresh model has nothing to undo.
    await expect(undo).toBeDisabled();
    await expect(redo).toBeDisabled();

    // One toggle is one history step: undo puts it back and redo restores it.
    const avoid = page.getByLabel('Show avoid zones');
    await expect(avoid).not.toBeChecked();
    await avoid.check();
    await expect(sheet(page).locator('[data-avoid]')).toHaveCount(3);
    await expect(undo).toBeEnabled();

    await undo.click();
    await expect(avoid).not.toBeChecked();
    await expect(sheet(page).locator('[data-avoid]')).toHaveCount(0);

    await redo.click();
    await expect(avoid).toBeChecked();
    await expect(sheet(page).locator('[data-avoid]')).toHaveCount(3);
});

test('RISK-app-tam-34 both toggles travel in the share link', async ({ page }) => {
    const readClipboard = await spyOnClipboardWrites(page);
    await gotoApp(page);

    await page.getByLabel('Show avoid zones').check();
    await page.getByLabel('Show region labels').uncheck();
    await expect(sheet(page).locator('[data-avoid]')).toHaveCount(3);
    await expect(sheet(page).locator('text', { hasText: 'Enterprise' })).toHaveCount(0);

    await page.locator('#btn-share').click();
    await page.locator('#btn-copy-link').click();
    // The write is async; the button flipping is the app's own signal that it landed.
    await expect(page.locator('#btn-copy-link')).toHaveText('Copied!');
    const [link] = await readClipboard();
    expect(link).toContain('#p=');

    // Reloading the same link reproduces the view, not the defaults.
    await page.reload();
    await expect(page.getByLabel('Show avoid zones')).toBeChecked();
    await expect(page.getByLabel('Show region labels')).not.toBeChecked();
    await expect(sheet(page).locator('[data-avoid]')).toHaveCount(3);
});
