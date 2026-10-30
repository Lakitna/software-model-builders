/**
 * The shared inline text editor's contract — the keyboard, focus and centring rules that both
 * builders' suites used to assert separately.
 *
 * What is app-specific (which `data-edit-field` maps to which model field, what a commit does to the
 * URL or history, how a multi-line value is drawn, the double-click path) deliberately stays in each
 * app's suite.
 */
import { type Locator, type Page, expect, test } from '@playwright/test';

const PAGE = '/inline.html';
const EDITOR = '.inline-editor';
const LABEL = '[data-field="label"]';
const NOTES = '[data-field="notes"]';
const LOCKED = '#locked';

const LABEL_TEXT = 'Single application';
const NOTES_TEXT = 'First line\nSecond line';

async function boxOf(locator: Locator) {
    const box = await locator.boundingBox();
    if (box === null) {
        throw new TypeError('the element has no box');
    }
    return box;
}

/**
Open the editor over `selector` and hand it back. The press is what an app's canvas does in its own
hit-testing; everything after it is the component's.
*/
async function openEditor(page: Page, selector: string): Promise<Locator> {
    await page.locator(selector).click();
    const editor = page.locator(EDITOR);
    await expect(editor).toHaveCount(1);
    return editor;
}

/**
The editor is centred on the text it edits, so the value never appears to jump. A detached or
zero-sized target measures 0×0 and parks the input at the canvas origin, so only the box can see it.
*/
async function expectCentredOnLabel(page: Page): Promise<void> {
    const target = await boxOf(page.locator(LABEL).first());
    const editor = await boxOf(page.locator(EDITOR));
    expect(Math.abs(editor.x + editor.width / 2 - (target.x + target.width / 2))).toBeLessThan(3);
    expect(Math.abs(editor.y + editor.height / 2 - (target.y + target.height / 2))).toBeLessThan(3);
}

function events(page: Page): Locator {
    return page.locator('#events');
}

test.describe('opening it', () => {
    test('an input centred on the text, pre-filled, focused, with its value selected', async ({
        page,
    }) => {
        await page.goto(PAGE);
        const editor = await openEditor(page, LABEL);

        expect(await editor.evaluate((element) => element.tagName)).toBe('INPUT');
        await expect(editor).toHaveValue(LABEL_TEXT);
        await expect(editor).toBeFocused();
        await expectCentredOnLabel(page);

        // A label is short and usually replaced wholesale, so the whole value starts selected.
        const selection = await editor.evaluate((element) => {
            if (!(element instanceof HTMLInputElement)) {
                throw new TypeError('the editor is not an input');
            }
            return [element.selectionStart, element.selectionEnd];
        });
        expect(selection).toEqual([0, LABEL_TEXT.length]);
    });

    test('a textarea for a multi-line field, with the caret at the end', async ({ page }) => {
        await page.goto(PAGE);
        const editor = await openEditor(page, NOTES);

        expect(await editor.evaluate((element) => element.tagName)).toBe('TEXTAREA');
        await expect(editor).toHaveClass(/multiline/u);
        await expect(editor).toHaveValue(NOTES_TEXT);

        const state = await editor.evaluate((element) => {
            if (!(element instanceof HTMLTextAreaElement)) {
                throw new TypeError('the editor is not a textarea');
            }
            return { start: element.selectionStart, end: element.selectionEnd, rows: element.rows };
        });
        // The reader clicked to append, not to replace the block.
        expect(state.start).toBe(NOTES_TEXT.length);
        expect(state.end).toBe(state.start);
        expect(state.rows).toBeGreaterThanOrEqual(2);
    });

    test('nothing for an element it cannot resolve', async ({ page }) => {
        await page.goto(PAGE);
        await page.locator(LOCKED).click();

        await expect(page.locator(EDITOR)).toHaveCount(0);
    });

    test('stays centred when the canvas is scrolled', async ({ page }) => {
        await page.goto(PAGE);
        // `left`/`top` are content coordinates, so scrolling the canvas must not move the editor.
        await page.locator('#canvas').evaluate((element) => {
            element.scrollLeft = 120;
        });

        await openEditor(page, LABEL);
        await expectCentredOnLabel(page);
    });
});

test.describe('finishing an edit', () => {
    test('typing replaces the selection, never reaches the canvas, and Enter commits', async ({
        page,
    }) => {
        await page.goto(PAGE);
        const editor = await openEditor(page, LABEL);

        await editor.pressSequentially('Renamed');
        await editor.press('Enter');

        await expect(page.locator(EDITOR)).toHaveCount(0);
        await expect(page.locator(LABEL)).toHaveText('Renamed');
        // The canvas listens for shortcuts in the apps; typing must not reach it, Enter included.
        await expect(events(page)).toHaveText('commit:1 render:0 keys:0');
    });

    test('Enter is a line break in a multi-line field, and Ctrl+Enter commits', async ({
        page,
    }) => {
        await page.goto(PAGE);
        const editor = await openEditor(page, NOTES);

        await editor.fill('first');
        await editor.press('Enter');
        await expect(editor).toBeVisible();
        await editor.pressSequentially('second');
        await expect(editor).toHaveValue('first\nsecond');

        await editor.press('Control+Enter');
        await expect(page.locator(EDITOR)).toHaveCount(0);
        // Newlines are the app's to draw; the editor only reports the value back.
        await expect(page.locator(NOTES)).toHaveText('first / second');
    });

    test('Escape cancels: no write, and the app is asked to repaint', async ({ page }) => {
        await page.goto(PAGE);
        const editor = await openEditor(page, LABEL);

        await editor.fill('Discarded');
        await editor.press('Escape');

        await expect(page.locator(EDITOR)).toHaveCount(0);
        await expect(page.locator(LABEL)).toHaveText(LABEL_TEXT);
        await expect(events(page)).toHaveText('commit:0 render:1 keys:0');
    });

    test('losing focus commits instead of dropping the edit', async ({ page }) => {
        await page.goto(PAGE);
        const editor = await openEditor(page, LABEL);

        await editor.fill('Blurred');
        await page.locator('#outside').click();

        await expect(page.locator(EDITOR)).toHaveCount(0);
        await expect(page.locator(LABEL)).toHaveText('Blurred');
        await expect(events(page)).toHaveText('commit:1 render:0 keys:0');
    });
});
