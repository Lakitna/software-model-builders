/**
 * The shared export dialog's contract (`RISK-pkg-ui-13`).
 *
 * Every builder wires the same dialog twice (PNG and SVG), so what is asserted here is the part that
 * was copied between them: the settings it shows on open, the order of the open hooks, what a
 * download persists and reports, the file-name fallback, and that Cancel, a backdrop press and a
 * download all close and release the preview.
 *
 * The sheet, the exporter and the preview build are absent on purpose — this page is only the
 * dialog.
 */
import { expect, test } from '@playwright/test';

import { harness, logLines, useHarnessPage } from './harness-kit';

const PAGE = '/export.html';
const DIALOG = '#png-dialog';
const FILENAME = '#png-filename';

useHarnessPage(PAGE, {
    // A modal left open by the previous test would swallow the reset click.
    beforeReset: async (page) => {
        await page.keyboard.press('Escape');
    },
});

async function openDialog(): Promise<void> {
    const page = harness();
    await page.locator('#open').click();
    await expect(page.locator(DIALOG)).toBeVisible();
}

test.describe('RISK-pkg-ui-13 export dialog', () => {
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

        // No bytes and no URL survive the close. `close` is dispatched a task after the dialog
        // hides, so the release is polled rather than sampled once — under load the handler loses
        // that race and a single read sees the stale src.
        await expect(page.locator(DIALOG)).toBeHidden();
        await expect(preview).toBeHidden();
        await expect.poll(async () => preview.getAttribute('src')).toBeNull();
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

test.describe('RISK-pkg-ui-22 export options beyond the legend', () => {
    test('defaults a title option to checked, refreshes on change, and persists the choice', async () => {
        const page = harness();

        await openDialog();
        await expect(page.locator('#png-title')).toBeChecked();

        const opened = await logLines();
        const before = opened.length;
        await page.locator('#png-title').uncheck();

        // A generic option input asks for a new preview exactly as the legend does.
        const changed = await logLines();
        expect(changed.length).toBeGreaterThan(before);
        expect(changed.at(-1)).toBe('options');

        await page.locator('#png-download').click();
        await expect(page.locator(DIALOG)).toBeHidden();
        const stored = await page.evaluate(() => localStorage.getItem('harness:png-export'));
        expect(stored).toContain('"shouldIncludeTitle":false');

        await openDialog();
        await expect(page.locator('#png-title')).not.toBeChecked();
    });

    test('restores a stored choice for an option id it does not know by name', async () => {
        const page = harness();

        // `attribution` is not one of the ids `show()` restores by name, so only the id-keyed record
        // can open this checked-by-markup box unchecked.
        await page.evaluate(() => {
            localStorage.setItem(
                'harness:png-export',
                JSON.stringify({
                    filename: 'sheet.png',
                    width: 1500,
                    isTransparent: false,
                    theme: 'light',
                    optionValues: { attribution: false },
                })
            );
        });

        await openDialog();
        await expect(page.locator('#png-attribution')).not.toBeChecked();

        await page.locator('#png-attribution').check();
        await page.locator('#png-download').click();
        await expect(page.locator(DIALOG)).toBeHidden();

        // The reopen alone cannot prove the write: this box is checked by its markup, so it would
        // also pass if the download never stored the id-keyed record.
        const stored = await page.evaluate(() => localStorage.getItem('harness:png-export'));
        expect(stored).toContain('"attribution":true');

        await openDialog();
        await expect(page.locator('#png-attribution')).toBeChecked();
    });

    test('keeps an option the markup renders unchecked unchecked when nothing is stored', async () => {
        const page = harness();

        await openDialog();
        // The markup default is the fallback, not a literal `true`: the old loop would have opened
        // this `checkedByDefault: false` shape checked.
        await expect(page.locator('#png-opt-out')).not.toBeChecked();
    });
});
