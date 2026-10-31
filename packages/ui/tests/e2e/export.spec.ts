/**
 * The shared export dialog's contract (`REQ-pkg-ui-13`).
 *
 * Both builders wire the same dialog twice (PNG and SVG), so what is asserted here is the part that
 * was copied between them: the settings it shows on open, the order of the open hooks, what a
 * download persists and reports, the file-name fallback, and that Cancel, a backdrop press and a
 * download all close and release the preview.
 *
 * The sheet, the exporter and the preview build are absent on purpose — this page is only the
 * dialog.
 */
import { type Page, expect, test } from '@playwright/test';

const PAGE = '/export.html';
const DIALOG = '#png-dialog';
const FILENAME = '#png-filename';

/**
The one page this file drives, behind a holder and an accessor rather than a module-level `let`:
assigning a top-level variable from inside a function trips
`unicorn/no-top-level-assignment-in-function`.
*/
const shared: { page?: Page } = {};

function harness(): Page {
    if (shared.page === undefined) {
        throw new TypeError('the harness page is not open yet');
    }
    return shared.page;
}

test.beforeAll(async ({ browser, baseURL }) => {
    shared.page = await browser.newPage({ baseURL });
    await shared.page.goto(PAGE);
});

test.afterAll(async () => {
    await shared.page?.close();
});

test.beforeEach(async () => {
    const page = harness();
    // Escape first: a modal left open by the previous test would swallow the reset click.
    await page.keyboard.press('Escape');
    await page.locator('#reset').click();
    await expect(page.locator('#events')).toHaveText('');
});

async function openDialog(): Promise<void> {
    const page = harness();
    await page.locator('#open').click();
    await expect(page.locator(DIALOG)).toBeVisible();
}

async function logLines(): Promise<string[]> {
    const text = await harness().locator('#events').textContent();
    return (text ?? '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '');
}

test.describe('REQ-pkg-ui-13 export dialog', () => {
    test('opens showing the stored settings, with the file name focused and selected', async () => {
        const page = harness();

        await openDialog();

        await expect(page.locator(FILENAME)).toHaveValue('sheet.png');
        await expect(page.locator('#png-theme-light')).toBeChecked();
        await expect(page.locator('#png-transparent')).not.toBeChecked();
        await expect(page.locator('#png-legend')).toBeChecked();

        const state = await page.locator(FILENAME).evaluate((element) => {
            if (!(element instanceof HTMLInputElement)) {
                throw new TypeError('the file name field is not an input');
            }
            return {
                focused: document.activeElement === element,
                start: element.selectionStart,
                end: element.selectionEnd,
            };
        });
        // Focused and fully selected, so typing replaces the suggested name.
        expect(state.focused).toBe(true);
        expect(state.start).toBe(0);
        expect(state.end).toBe('sheet.png'.length);
    });

    test('runs the extra-settings hook, then the before-open hook, then asks for a preview', async () => {
        await openDialog();

        expect(await logLines()).toEqual(['extra 1500', 'before-open', 'options']);
    });

    test('a download saves the settings, closes the dialog, and reports them', async () => {
        const page = harness();

        await openDialog();
        await page.locator(FILENAME).fill('chart');
        await expect(page.locator('#png-transparent')).not.toBeChecked();
        await page.locator('#png-transparent').check();
        await page.locator('#png-download').click();

        await expect(page.locator(DIALOG)).toBeHidden();
        const lines = await logLines();
        expect(lines.slice(-2)).toEqual(['save', 'download chart.png light true']);

        const stored = await page.evaluate(() => localStorage.getItem('harness:png-export'));
        expect(stored).toContain('"filename":"chart.png"');
        expect(stored).toContain('"isTransparent":true');
    });

    test('reopening shows what the last download saved', async () => {
        const page = harness();

        await openDialog();
        await page.locator(FILENAME).fill('first');
        await page.locator('#png-theme-dark').check();
        await page.locator('#png-download').click();
        await expect(page.locator(DIALOG)).toBeHidden();

        await openDialog();

        await expect(page.locator(FILENAME)).toHaveValue('first.png');
        await expect(page.locator('#png-theme-dark')).toBeChecked();
    });

    test("a blank file name leaves the caller's fallback name untouched", async () => {
        const page = harness();

        await openDialog();
        await page.locator(FILENAME).fill(' '.repeat(3));
        await page.locator('#png-download').click();

        // The fallback arrives complete (`base.png`); the dialog does not append anything to it.
        const lines = await logLines();
        expect(lines.at(-1)).toBe('download sheet.png light false');
    });

    test('strips path characters and keeps an extension that is already there', async () => {
        const page = harness();

        await openDialog();
        await page.locator(FILENAME).fill('a/b:c*?.PNG');
        await page.locator('#png-download').click();

        // Reserved characters go, and an existing extension is recognised case-insensitively.
        const lines = await logLines();
        expect(lines.at(-1)).toBe('download abc.PNG light false');
    });

    test('a shown preview is released when the dialog closes', async () => {
        const page = harness();
        const preview = page.locator('#png-preview-img');

        await openDialog();
        // The apps show a preview when their async build lands — there is no such click for a user,
        // and a modal makes page controls inert, so the harness is driven the way the app drives it.
        await page.evaluate(() => {
            document.querySelector<HTMLButtonElement>('#set-preview')?.click();
        });
        await expect(preview).toBeVisible();
        await expect(preview).toHaveAttribute('src', 'blob:harness-preview');

        await page.locator('#png-cancel').click();

        // No bytes and no URL survive the close.
        await expect(page.locator(DIALOG)).toBeHidden();
        await expect(preview).toBeHidden();
        expect(await preview.getAttribute('src')).toBeNull();
    });

    test('Cancel closes without saving or downloading', async () => {
        const page = harness();

        await openDialog();
        await page.locator(FILENAME).fill('discarded');
        await page.locator('#png-cancel').click();

        await expect(page.locator(DIALOG)).toBeHidden();
        const lines = await logLines();
        expect(lines.includes('save')).toBe(false);
        expect(lines.some((line) => line.startsWith('download '))).toBe(false);
    });

    test('a backdrop press closes without saving', async () => {
        const page = harness();

        await openDialog();
        // The viewport corner is outside the centred modal, so this lands on its backdrop.
        await page.mouse.click(2, 2);

        await expect(page.locator(DIALOG)).toBeHidden();
        const lines = await logLines();
        expect(lines.includes('save')).toBe(false);
    });

    test('changing an option asks for a new preview', async () => {
        const page = harness();

        await openDialog();
        const opened = await logLines();
        const before = opened.length;

        await page.locator('#png-theme-dark').check();

        const lines = await logLines();
        expect(lines.length).toBeGreaterThan(before);
        expect(lines.at(-1)).toBe('options');
    });
});
