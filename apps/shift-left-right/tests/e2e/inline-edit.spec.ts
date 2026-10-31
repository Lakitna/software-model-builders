import { expect, test } from '@playwright/test';

import { gotoApp, mouseClick } from './helpers';

/**
 * REQ-app-slr-07 — every editable text on the canvas is edited in place, the graph's side of it.
 *
 * The editor's own contract — one input centred and focused, Enter / Ctrl+Enter / Escape / blur — is
 * asserted once in `@repo/ui`'s component suite. What is left here is which fields the resolver
 * offers (the title, the y-axis, a curve label on the canvas and a legend row's label + note) and the
 * centring proof for the one click that repaints the SVG on its way to opening the editor.
 */
test.describe('REQ-app-slr-07 inline WYSIWYG text editing', () => {
    test('edits the title and the y-axis title', async ({ page }) => {
        await gotoApp(page);

        await mouseClick(page, '[data-edit-field="title"]');
        const editor = page.locator('.inline-editor');
        await expect(editor).toHaveValue('Shift-Left / Shift-Right');
        await editor.fill('Delivery quality model');
        await editor.press('Enter');
        await expect(page.locator('#graph-container svg')).toContainText('Delivery quality model');

        await mouseClick(page, '[data-edit-field="yaxis"]');
        await expect(page.locator('.inline-editor')).toHaveCount(1);
        await page.locator('.inline-editor').fill('Effort');
        await page.locator('.inline-editor').press('Enter');
        await expect(page.locator('#graph-container svg')).toContainText('Effort');
    });

    /**
     * Clicking a curve label also selects the curve, which repaints the SVG before the editor measures
     * its target. A detached node measures 0×0 and parks the input at the canvas origin, so the
     * centring assertion is what catches that — existence and visibility cannot.
     */
    test('edits a curve label, centred on the text it repainted', async ({ page }) => {
        await gotoApp(page);
        const selector = 'text[data-edit-field="curve-label"]';
        const fieldBox = await page.locator(selector).first().boundingBox();
        if (fieldBox === null) {
            throw new TypeError('the curve label has no box');
        }

        await mouseClick(page, selector);

        const editor = page.locator('.inline-editor');
        await expect(editor).toBeVisible();
        const editorBox = await editor.boundingBox();
        if (editorBox === null) {
            throw new TypeError('the editor has no box');
        }
        expect(
            Math.abs(editorBox.x + editorBox.width / 2 - (fieldBox.x + fieldBox.width / 2))
        ).toBeLessThan(3);
        expect(
            Math.abs(editorBox.y + editorBox.height / 2 - (fieldBox.y + fieldBox.height / 2))
        ).toBeLessThan(3);

        await editor.fill('Quality first');
        await editor.press('Enter');
        await expect(page.locator('#graph-container svg')).toContainText('Quality first');
    });

    test('edits a curve note through its legend row', async ({ page }) => {
        await gotoApp(page);
        await mouseClick(page, '.legend-block[data-curve-index="0"]');

        const editor = page.locator('.inline-editor');
        await expect(editor).toBeVisible();
        // A legend row is multi-line: line one is the label, the remainder is the note.
        await editor.fill('Shift-left\nEarlier feedback loops');
        await editor.press('Control+Enter');

        await expect(
            page.locator('.legend-block').filter({ hasText: 'Earlier feedback loops' })
        ).toHaveCount(1);
    });
});
