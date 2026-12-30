import { expect, test } from '@playwright/test';

import { gotoApp, mouseClick, toolbarCheck } from './helpers';

/**
 * RISK-app-slr-32 — every editable text on the canvas is edited in place, the graph's side of it.
 *
 * The editor's own contract — one input centred and focused, Enter / Ctrl+Enter / Escape / blur — is
 * asserted once in `@repo/ui`'s component suite. What is left here is which fields the resolver
 * offers (the title, the y-axis, a curve label on the canvas and a legend row's label + note) and the
 * centring proof for the one click that repaints the SVG on its way to opening the editor.
 */
test.describe('RISK-app-slr-32 inline WYSIWYG text editing', () => {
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

    test('opens the next field centred after committing the open editor on the press', async ({
        page,
    }) => {
        await gotoApp(page);
        await mouseClick(page, '[data-edit-field="title"]');
        const titleEditor = page.locator('.inline-editor');
        await expect(titleEditor).toBeVisible();
        await titleEditor.fill('Delivery quality model');

        const yAxisSelector = '[data-edit-field="yaxis"]';
        const yAxisBox = await page.locator(yAxisSelector).boundingBox();
        if (yAxisBox === null) {
            throw new TypeError('the y-axis title has no box');
        }

        // The press commits the title editor, which rebuilds the SVG; the y-axis editor must measure
        // the fresh element rather than the detached pre-repaint node (which would park at the origin).
        await mouseClick(page, yAxisSelector);
        const yEditor = page.locator('.inline-editor');
        await expect(yEditor).toHaveValue('Test volume');
        const editorBox = await yEditor.boundingBox();
        if (editorBox === null) {
            throw new TypeError('the editor has no box');
        }
        expect(
            Math.abs(editorBox.x + editorBox.width / 2 - (yAxisBox.x + yAxisBox.width / 2))
        ).toBeLessThan(3);
        expect(
            Math.abs(editorBox.y + editorBox.height / 2 - (yAxisBox.y + yAxisBox.height / 2))
        ).toBeLessThan(3);

        await expect(page.locator('#graph-container svg')).toContainText('Delivery quality model');
        await yEditor.fill('Effort');
        await yEditor.press('Enter');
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

    /**
     * RISK-app-slr-33 — the sheet is a drawing, so a press on its own `<text>` moves or selects what
     * it grabbed and paints no native selection, while the inline editor (a sibling of the svg)
     * keeps its text selectable. The numeric axis is the only state that puts un-hooked `<text>` on
     * the sheet, and a tick label carries no `data-edit-field`, so the press is a press on the
     * sheet rather than on a field.
     */
    test('dragging on the sheet never paints a native text selection', async ({ page }) => {
        // Both tick labels have to be inside the viewport, or the pointer lands outside the page.
        await page.setViewportSize({ width: 1400, height: 1200 });
        await gotoApp(page);
        await toolbarCheck(page, 'Numeric axis').check();

        const svg = page.locator('#graph-container svg.graph-svg');
        await expect(svg).toHaveCSS('user-select', 'none');

        const tickCentre = async (value: string) => {
            const box = await svg
                .locator('text')
                .filter({ hasText: new RegExp(`^${value}$`, 'u') })
                .first()
                .boundingBox();
            if (box === null) {
                throw new TypeError(`the ${value} tick label has no box`);
            }
            return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        };
        // Sweep *down* the tick row: an upward drag from `0` collapses to a caret in Chromium even
        // without the rule, so it would prove nothing.
        const start = await tickCentre('100');
        const end = await tickCentre('0');

        await page.mouse.move(start.x, start.y);
        await page.mouse.down();
        await page.mouse.move(end.x, end.y, { steps: 10 });
        await page.mouse.up();

        expect(
            await page.evaluate(() => {
                const selection = globalThis.getSelection();
                return selection === null ? '' : selection.toString();
            })
        ).toBe('');
    });
});
