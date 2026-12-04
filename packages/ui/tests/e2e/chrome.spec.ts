/**
 * The shared chrome contract (`RISK-pkg-ui-07`): the dropdown disclosure and the copy-link dance.
 *
 * Both builders re-asserted these — the style menu and the share menu were the same code in two
 * apps — and the copy half is the one that went wrong before: a failed copy that looked identical to
 * one still in progress. `prepare` ordering matters too: the copied link must be the *current* model,
 * so the app's flush has to land before the clipboard write.
 */
import { expect, test } from '@playwright/test';

import { harness, logLines, useHarnessPage } from './harness-kit';

const PAGE = '/chrome.html';
const STYLE_BUTTON = '#btn-style';
const STYLE_MENU = '#style-menu';
const SHARE_BUTTON = '#btn-share';
const SHARE_MENU = '#share-menu';
const COPY = '#btn-copy-link';

useHarnessPage(PAGE, {
    afterReset: async (page) => {
        await expect(page.locator('#fail-copy')).not.toBeChecked();
    },
});

/**
Drains the flash that a test ended in the middle of, so it cannot rewrite the copy button's label or
enabled state under a later assertion.

`afterEach` runs while the last test's flash is still live — the button still reads `Copied!` /
`Copy failed` and is disabled — so this poll cannot pass until `flashButton`'s 1200 ms restore has
fired; a test that ended already restored passes it instantly. A poll after the `#reset` click would
drain nothing: the handler writes `Copy link` and re-enables in the same task, so the poll would be
satisfied by the reset itself while the old timer was still pending. `chrome-harness.ts` cannot host
the poll at all — its handler is synchronous page code and can never await. It is unconditional
because both assertions describe the state every test starts from, so a quiescent test costs nothing
and the hook cannot drift out of step with which tests flash; `the button is usable again after the
flash` already waits for the restore, so the hook is a no-op there.
*/
test.afterEach(async () => {
    const page = harness();
    await expect(page.locator(COPY)).toHaveText('Copy link');
    await expect(page.locator(COPY)).toBeEnabled();
});

test.describe('RISK-pkg-ui-07 chrome', () => {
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

    test('RISK-pkg-ui-20 copying prepares the URL before it writes, then reports success', async () => {
        const page = harness();

        await page.locator(SHARE_BUTTON).click();
        await page.locator(COPY).click();

        await expect(page.locator(SHARE_MENU)).toBeHidden();
        const lines = await logLines();
        // Exactly this order: the flush must land before the URL is read into the clipboard.
        expect(lines[0]).toBe('prepare');
        expect(lines[1]).toMatch(/^write http/u);
        // The label itself expires on a timer; the log line the harness records does not.
        await expect(page.locator('#events')).toContainText('label:Copied!');
    });

    test('a rejected clipboard write reads as a failure, never as success', async () => {
        const page = harness();

        await page.locator('#fail-copy').check();
        await page.locator(SHARE_BUTTON).click();
        await page.locator(COPY).click();

        await expect(page.locator('#events')).toContainText('label:Copy failed');
        // A failure must never look like success, however short the flash was.
        expect(await logLines()).not.toContain('label:Copied!');
        // The menu closes either way: the button is what reports the outcome.
        await expect(page.locator(SHARE_MENU)).toBeHidden();
    });

    test('the button is usable again after the flash', async () => {
        const page = harness();

        await page.locator(SHARE_BUTTON).click();
        await page.locator(COPY).click();
        // The flash label expires; the log line it leaves behind does not.
        await expect(page.locator('#events')).toContainText('label:Copied!');

        // `flashButton` restores the label and re-enables the control; a second copy must work.
        // Both are live state and waiting for a late restore is the safe direction.
        await expect(page.locator(COPY)).toHaveText('Copy link');
        await expect(page.locator(COPY)).toBeEnabled();

        await page.locator(SHARE_BUTTON).click();
        await page.locator(COPY).click();
        // Two flashes in the log is the "usable again" proof, and no timer can take a line back.
        await expect
            .poll(async () => {
                const lines = await logLines();
                return lines.filter((line) => line === 'label:Copied!').length;
            })
            .toBe(2);
    });
});
