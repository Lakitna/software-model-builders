/**
 * REQ-06 — inline WYSIWYG text editing.
 *
 * The overlay is `input.inline-editor` (or a `textarea` for multi-line fields), the same class and
 * the same keyboard contract as the graph's: `Enter` commits a single line, `Enter` is a line break
 * in a multi-line field and `Ctrl`/`Cmd` + `Enter` commits it, `Escape` cancels, blur commits.
 */
import { type Page, expect, test } from '@playwright/test';

import {
    applyPreset,
    currentHash,
    gotoApp,
    layerBody,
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

test.describe('REQ-06 inline editing', () => {
    test('opens a label editor on a single click', async ({ page }) => {
        await gotoApp(page);

        await clickElement(page, '[data-edit-field="label"][data-layer-index="1"]');

        const editor = page.locator(INLINE_EDITOR);
        await expect(editor).toHaveCount(1);
        await expect(editor).toHaveValue('Single application');
    });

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

    test('Escape cancels and restores the previous text', async ({ page }) => {
        await gotoApp(page);

        await clickElement(page, '[data-edit-field="label"][data-layer-index="1"]');
        await page.locator(INLINE_EDITOR).fill('Discarded');
        await page.locator(INLINE_EDITOR).press('Escape');

        await expect(page.locator(INLINE_EDITOR)).toHaveCount(0);
        await expect(
            page.locator('#pyramid-container [data-edit-field="label"]').nth(1)
        ).toHaveText('Single application');
    });

    test('commits when focus moves away', async ({ page }) => {
        await gotoApp(page);

        await clickElement(page, '[data-edit-field="label"][data-layer-index="1"]');
        await page.locator(INLINE_EDITOR).fill('Blurred');
        await page.locator('header .app-title').click();

        await expect(page.locator(INLINE_EDITOR)).toHaveCount(0);
        await expect(
            page.locator('#pyramid-container [data-edit-field="label"]').nth(1)
        ).toHaveText('Blurred');
    });

    test('Enter inserts a line and Ctrl+Enter commits', async ({ page }) => {
        await gotoApp(page);
        await waitForHashContaining(page, '#p=');

        await clickElement(page, '[data-edit-field="notes"][data-layer-index="0"]');
        const editor = page.locator(INLINE_EDITOR);
        await expect(editor).toHaveCount(1);
        await editor.fill('first');
        // A plain Enter is a line break in a multi-line field, not a commit.
        await editor.press('Enter');
        await expect(editor).toBeVisible();
        await editor.pressSequentially('second');
        await editor.press('Control+Enter');
        await expect(editor).toHaveCount(0);

        const hash = await waitForHashContaining(page, '#p=');
        await gotoApp(page, { hash });

        // Explicit newlines become one <text> per line.
        await expect(
            page.locator('#pyramid-container [data-edit-field="notes"][data-layer-index="0"] text')
        ).toHaveCount(2);
    });

    test('edits the title in place', async ({ page }) => {
        await gotoApp(page);

        await clickElement(page, '[data-edit-field="title"]');
        await page.locator(INLINE_EDITOR).fill('My own pyramid');
        await page.locator(INLINE_EDITOR).press('Enter');

        await expect(
            page.locator('#pyramid-container [data-edit-field="title"]').first()
        ).toContainText('My own pyramid');
    });

    test('edits the descriptor in place', async ({ page }) => {
        await gotoApp(page);

        await clickElement(page, '[data-edit-field="descriptor"]');
        await page.locator(INLINE_EDITOR).fill('Credited to nobody');
        // The descriptor is multi-line, so committing takes Ctrl/Cmd + Enter.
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
