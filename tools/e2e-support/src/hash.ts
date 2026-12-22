/**
The URL handshake, read from the outside.

The shell mirrors `createUrlSync` onto `<html data-url-state>`: `pending` from the moment a write is
scheduled or starts, `current` once the URL holds the model. That is the only honest signal — a hash
that has not moved yet cannot distinguish "the write is still coming" from "the write never
happened", which is what made waiting on `location.hash` alone intermittently red. Every helper here
gates on that attribute, and no spec may poll `location.hash` directly.
*/

import { type Page, expect } from '@playwright/test';

const HASH_SYNC_TIMEOUT_MS = 15_000;

export async function currentHash(page: Page): Promise<string> {
    const hash = await page.evaluate(() => globalThis.location.hash);
    return hash;
}

/**
Whether the app has finished writing its model into the URL.
*/
async function isUrlCurrent(page: Page): Promise<boolean> {
    return (await page.locator('html').getAttribute('data-url-state')) === 'current';
}

/**
Wait until the app says its URL is current.
*/
export async function waitForUrlCurrent(page: Page): Promise<void> {
    await expect(page.locator('html')).toHaveAttribute('data-url-state', 'current', {
        timeout: HASH_SYNC_TIMEOUT_MS,
    });
}

/**
Read the hash once the app has finished writing it — never a value the next write will replace.
*/
export async function settledHash(page: Page): Promise<string> {
    await waitForUrlCurrent(page);
    return currentHash(page);
}

/**
Wait until the URL is current and matches `isMatch`, and return it.

Gated on the app's own state, not just on the text: the write a test just caused must have landed, so
a value left over from an earlier render cannot satisfy this.
*/
export async function waitForHash(page: Page, isMatch: (hash: string) => boolean): Promise<string> {
    let matched = '';

    await expect
        .poll(
            async () => {
                if (!(await isUrlCurrent(page))) {
                    return false;
                }
                const hash = await currentHash(page);
                if (!isMatch(hash)) {
                    return false;
                }
                matched = hash;
                return true;
            },
            { timeout: HASH_SYNC_TIMEOUT_MS }
        )
        .toBe(true);

    return matched;
}

export async function waitForHashContaining(page: Page, fragment: string): Promise<string> {
    const hash = await waitForHash(page, (candidate) => candidate.includes(fragment));
    return hash;
}

/**
Wait until the URL is current and differs from `previous`, and return the new value.

Boot always schedules a URL write for the default model, so `waitForHashContaining` can be satisfied
by that write rather than the one a test just triggered. Reading the hash *before* an action and
waiting for it to change is the only way to be sure the value belongs to the action. (There is only
ever one pending write: `syncUrl` cancels the previous timer.)
*/
export async function waitForHashChange(page: Page, previous: string): Promise<string> {
    let changed = previous;

    await expect
        .poll(
            async () => {
                if (!(await isUrlCurrent(page))) {
                    return false;
                }
                const hash = await currentHash(page);
                if (hash === '' || hash === previous) {
                    return false;
                }
                changed = hash;
                return true;
            },
            { timeout: HASH_SYNC_TIMEOUT_MS }
        )
        .toBe(true);

    return changed;
}
