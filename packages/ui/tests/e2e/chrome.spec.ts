/**
 * The shared chrome contract (`REQ-pkg-ui-14`): the dropdown disclosure and the copy-link dance.
 *
 * Both builders re-asserted these — the style menu and the share menu were the same code in two
 * apps — and the copy half is the one that went wrong before: a failed copy that looked identical to
 * one still in progress. `prepare` ordering matters too: the copied link must be the *current* model,
 * so the app's flush has to land before the clipboard write.
 */
import { type Page, expect, test } from '@playwright/test';

const PAGE = '/chrome.html';
const STYLE_BUTTON = '#btn-style';
const STYLE_MENU = '#style-menu';
const SHARE_BUTTON = '#btn-share';
const SHARE_MENU = '#share-menu';
const COPY = '#btn-copy-link';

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
    await page.locator('#reset').click();
    await expect(page.locator('#events')).toHaveText('');
    await expect(page.locator('#fail-copy')).not.toBeChecked();
});

async function logLines(): Promise<string[]> {
    const text = await harness().locator('#events').textContent();
    return (text ?? '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '');
}

test.describe('REQ-pkg-ui-14 chrome', () => {
    test('a trigger toggles its menu and mirrors aria-expanded', async () => {
        const page = harness();

        await expect(page.locator(STYLE_MENU)).toBeHidden();
        await expect(page.locator(STYLE_BUTTON)).toHaveAttribute('aria-expanded', 'false');

        await page.locator(STYLE_BUTTON).click();

        await expect(page.locator(STYLE_MENU)).toBeVisible();
        await expect(page.locator(STYLE_BUTTON)).toHaveAttribute('aria-expanded', 'true');

        await page.locator(STYLE_BUTTON).click();

        await expect(page.locator(STYLE_MENU)).toBeHidden();
        await expect(page.locator(STYLE_BUTTON)).toHaveAttribute('aria-expanded', 'false');
    });

    test('a pointer outside the wrapper closes an open menu', async () => {
        const page = harness();

        await page.locator(STYLE_BUTTON).click();
        await expect(page.locator(STYLE_MENU)).toBeVisible();

        // The body, far from either wrapper.
        await page.mouse.click(400, 300);

        await expect(page.locator(STYLE_MENU)).toBeHidden();
        await expect(page.locator(STYLE_BUTTON)).toHaveAttribute('aria-expanded', 'false');
    });

    test('an outside pointer leaves the other menu alone', async () => {
        const page = harness();

        await page.locator(SHARE_BUTTON).click();
        await expect(page.locator(SHARE_MENU)).toBeVisible();

        // A click inside the *style* wrapper is outside the share wrapper, so share closes.
        await page.locator(STYLE_BUTTON).click();

        await expect(page.locator(SHARE_MENU)).toBeHidden();
        await expect(page.locator(STYLE_MENU)).toBeVisible();
    });

    test('copying prepares the URL before it writes, then reports success', async () => {
        const page = harness();

        await page.locator(SHARE_BUTTON).click();
        await page.locator(COPY).click();

        await expect(page.locator(SHARE_MENU)).toBeHidden();
        const lines = await logLines();
        // Exactly this order: the flush must land before the URL is read into the clipboard.
        expect(lines[0]).toBe('prepare');
        expect(lines[1]).toMatch(/^write http/u);
        await expect(page.locator(COPY)).toHaveText('Copied!');
    });

    test('a rejected clipboard write reads as a failure, never as success', async () => {
        const page = harness();

        await page.locator('#fail-copy').check();
        await page.locator(SHARE_BUTTON).click();
        await page.locator(COPY).click();

        await expect(page.locator(COPY)).toHaveText('Copy failed');
        // The menu closes either way: the button is what reports the outcome.
        await expect(page.locator(SHARE_MENU)).toBeHidden();
    });

    test('the button is usable again after the flash', async () => {
        const page = harness();

        await page.locator(SHARE_BUTTON).click();
        await page.locator(COPY).click();
        await expect(page.locator(COPY)).toHaveText('Copied!');

        // `flashButton` restores the label and re-enables the control; a second copy must work.
        await expect(page.locator(COPY)).toHaveText('Copy link');
        await expect(page.locator(COPY)).toBeEnabled();

        await page.locator(SHARE_BUTTON).click();
        await page.locator(COPY).click();
        await expect(page.locator(COPY)).toHaveText('Copied!');
    });
});
