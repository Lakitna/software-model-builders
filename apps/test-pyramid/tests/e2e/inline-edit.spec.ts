/**
 * RISK-app-pyr-10 — inline WYSIWYG text editing, the pyramid's side of it.
 *
 * The editor's own contract — one input centred and focused, `Enter` / `Ctrl`+`Enter` / `Escape` / blur,
 * and the rule that typing never reaches the canvas — is asserted once in `@repo/ui`'s component suite.
 * What is left here is what only this app can get wrong: that a click resolves to the right model
 * field *after* the click's own repaint, that a commit reaches the URL, that a multi-line value
 * renders one <text> per line, and the double-click path for an unlabelled layer.
 */
import { type Page, expect, test } from '@playwright/test';

import {
    applyPreset,
    currentHash,
    gotoApp,
    layerBody,
    layerLabels,
    waitForHashChange,
    waitForHashContaining,
} from './helpers';

const INLINE_EDITOR = '#pyramid-container .inline-editor';

async function clickElement(page: Page, selector: string): Promise<void> {
    const box = await page.locator(selector).first().boundingBox();
    if (box === null) {
        throw new Error(`${selector} has no box`);
    }
    await page.mouse.click(box.x + 5, box.y + box.height / 2);
}

test.describe('RISK-app-pyr-10 inline editing', () => {
    /**
     * A click that also changes the selection repaints the canvas, so the element the editor was
     * told to sit on can already be detached. Existence cannot see that: the input is in the DOM
     * either way, and off-canvas it is still "visible" to Playwright. It has to be *centred on the
     * text* (a detached node measures 0×0, which parks the input at the canvas origin) and focused
     * (a usable editor takes keystrokes straight away, without the second click).
     */
    for (const field of ['label', 'notes']) {
        test(`one click on a layer ${field} opens a usable editor`, async ({ page }) => {
            await gotoApp(page);
            const fieldSelector = `[data-edit-field="${field}"][data-layer-index="0"]`;
            const fieldBox = await page.locator(fieldSelector).boundingBox();
            if (fieldBox === null) {
                throw new Error(`${fieldSelector} has no box`);
            }

            // Nothing is selected on boot, so this click both selects layer 0 and opens the editor.
            await clickElement(page, fieldSelector);

            const editor = page.locator(INLINE_EDITOR);
            await expect(editor).toBeVisible();
            await expect(editor).toBeFocused();
            const editorBox = await editor.boundingBox();
            if (editorBox === null) {
                throw new Error('the editor has no box');
            }
            // Centred on the text it edits, so the value never appears to jump.
            expect(
                Math.abs(editorBox.x + editorBox.width / 2 - (fieldBox.x + fieldBox.width / 2))
            ).toBeLessThan(3);
            expect(
                Math.abs(editorBox.y + editorBox.height / 2 - (fieldBox.y + fieldBox.height / 2))
            ).toBeLessThan(3);

            await editor.press('ControlOrMeta+a');
            await editor.pressSequentially('Typed straight away');
            await editor.press('Control+Enter');

            await expect(editor).toHaveCount(0);
            await expect(
                page.locator(`#pyramid-container [data-edit-field="${field}"]`).first()
            ).toContainText('Typed straight away');
        });
    }

    test('clicking a second field commits the first and opens the second', async ({ page }) => {
        await gotoApp(page);

        // Open the label editor and type, but commit nothing: the next press must do both.
        await clickElement(page, '[data-edit-field="label"][data-layer-index="0"]');
        await page.locator(INLINE_EDITOR).fill('Typed across');

        // One press on the notes field, no Tab and no Enter.
        await clickElement(page, '[data-edit-field="notes"][data-layer-index="0"]');

        // The label committed and the notes editor replaced it, focused and ready to type.
        await expect(layerLabels(page).first()).toContainText('Typed across');
        const editor = page.locator(INLINE_EDITOR);
        await expect(editor).toHaveCount(1);
        const textarea = page.locator('textarea.inline-editor');
        await expect(textarea).toHaveCount(1);
        await expect(textarea).toBeFocused();
    });

    test('commits on Enter and updates the URL', async ({ page }) => {
        await gotoApp(page);
        await waitForHashContaining(page, '#p=');
        const before = await currentHash(page);

        await clickElement(page, '[data-edit-field="label"][data-layer-index="1"]');
        await page.locator(INLINE_EDITOR).fill('Renamed layer');
        await page.locator(INLINE_EDITOR).press('Enter');

        await expect(page.locator(INLINE_EDITOR)).toHaveCount(0);
        await expect(
            page.locator('#pyramid-container [data-edit-field="label"]').nth(1)
        ).toHaveText('Renamed layer');

        const hash = await waitForHashChange(page, before);
        expect(hash).toContain('#p=');
    });

    test('a multi-line value renders one text line per line', async ({ page }) => {
        await gotoApp(page);

        await clickElement(page, '[data-edit-field="notes"][data-layer-index="0"]');
        const editor = page.locator(INLINE_EDITOR);
        await editor.fill('first');
        // A plain Enter is a line break in a multi-line field, not a commit.
        await editor.press('Enter');
        await editor.pressSequentially('second');
        await editor.press('Control+Enter');
        await expect(editor).toHaveCount(0);

        // Explicit newlines become one <text> per line.
        await expect(
            page.locator('#pyramid-container [data-edit-field="notes"][data-layer-index="0"] text')
        ).toHaveCount(2);
    });

    test('edits the title and the descriptor in place', async ({ page }) => {
        await gotoApp(page);

        await clickElement(page, '[data-edit-field="title"]');
        await page.locator(INLINE_EDITOR).fill('My own pyramid');
        await page.locator(INLINE_EDITOR).press('Enter');
        await expect(
            page.locator('#pyramid-container [data-edit-field="title"]').first()
        ).toContainText('My own pyramid');

        // The descriptor is multi-line, so committing takes Ctrl/Cmd + Enter.
        await clickElement(page, '[data-edit-field="descriptor"]');
        await page.locator(INLINE_EDITOR).fill('Credited to nobody');
        await page.locator(INLINE_EDITOR).press('Control+Enter');
        await expect(
            page.locator('#pyramid-container [data-edit-field="descriptor"]').first()
        ).toContainText('Credited to nobody');
    });

    test('double-clicking an unlabelled layer opens its label editor', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Empty');
        await expect(layerBody(page, 1)).toBeVisible();

        const body = await layerBody(page, 1).boundingBox();
        if (body === null) {
            throw new Error('Layer 1 has no box');
        }
        await page.mouse.dblclick(body.x + body.width / 2, body.y + body.height / 2);

        await expect(page.locator(INLINE_EDITOR)).toHaveCount(1);
    });
});
