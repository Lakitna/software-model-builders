/**
 * The page harness the component specs share: ONE page per spec file, reset before every test, and
 * the event log they all read.
 *
 * Three suites had written this out identically — the same holder-plus-accessor shape (a module-level
 * `let` reassigned from inside a function trips `unicorn/no-top-level-assignment-in-function`), the
 * same open/close hooks and the same `#reset` click. The harness is the reusable part; the specs keep
 * their own assertions.
 */
import { type Page, expect, test } from '@playwright/test';

export interface HarnessPageOptions {
    /**
    Runs before the harness's own reset click — for a spec whose page can be left in a state the
    reset cannot reach on its own (a modal the last test left open).
    */
    readonly beforeReset?: (page: Page) => Promise<void>;
    /**
    Runs after the standard reset assertions — for a fixture whose own control must also be back in
    its default state before the test starts.
    */
    readonly afterReset?: (page: Page) => Promise<void>;
}

/**
The page this file's tests drive, behind a holder rather than a module-level `let`.
*/
const shared: { page?: Page } = {};

/**
The open harness page. Throws when a spec reaches for it before `useHarnessPage` has opened it.
*/
export function harness(): Page {
    if (shared.page === undefined) {
        throw new TypeError('the harness page is not open yet');
    }
    return shared.page;
}

/**
The harness's `#events` log, one line per callback the component made.
*/
export async function logLines(): Promise<string[]> {
    const text = await harness().locator('#events').textContent();
    return (text ?? '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '');
}

/**
Open `path` once for the whole file, close it at the end, and reset the fixture before each test.
*Must be called at a spec file's top level* — it registers Playwright hooks.
*/
export function useHarnessPage(path: string, options: HarnessPageOptions = {}): void {
    test.beforeAll(async ({ browser, baseURL }) => {
        shared.page = await browser.newPage({ baseURL });
        await shared.page.goto(path);
    });

    test.afterAll(async () => {
        if (shared.page !== undefined) {
            await shared.page.close();
        }
    });

    test.beforeEach(async () => {
        const page = harness();
        if (options.beforeReset !== undefined) {
            await options.beforeReset(page);
        }
        await page.locator('#reset').click();
        await expect(page.locator('#events')).toHaveText('');
        if (options.afterReset !== undefined) {
            await options.afterReset(page);
        }
    });
}
