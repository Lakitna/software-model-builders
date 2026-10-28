/**
 * The Playwright helpers both builders' GUI suites need.
 *
 * These encode the hardest-won facts in the repo — the `data-url-state` handshake, "seed after boot
 * then reload", Firefox's clipboard limitation — so they live once. Two forks of them are a
 * correctness hazard, not just duplication: a suite that waits on `location.hash` directly is
 * intermittently red for reasons that look like app bugs.
 *
 * App-specific locators and gestures (layer/curve handles, toolbar controls) stay in each app's own
 * `tests/e2e/helpers.ts`, which re-exports what is here.
 *
 * Nothing under any app's `src/` may import this package: it is a devDependency of the suites only.
 */

import { type Page, expect } from '@playwright/test';

export const STORAGE_KEYS = {
    theme: 'model-builders:theme',
    style: 'model-builders:style',
    pngExport: 'model-builders:png-export',
    svgExport: 'model-builders:svg-export',
} as const;

/**
Fonts + layout can take a while under parallel workers; every wait here is "wait for something to
happen", so a generous budget hides nothing.
*/
export const RENDER_TIMEOUT_MS = 15_000;
const HASH_SYNC_TIMEOUT_MS = 15_000;

export interface GotoOptions {
    /**
    Hash to open with, including the leading `#`.
    */
    hash?: string;
    /**
    localStorage entries the app must boot with: installed after the first load, then the page
    reloads so the app reads them.
    */
    storage?: Record<string, string>;
}

/**
Pages whose clipboard spy is already installed. The page is reused across tests, so installing it
more than once would stack wrappers and throw on the second `defineProperty` of a non-configurable
global; its body still runs in every new document, which is what gives each test a fresh log.
*/
const clipboardSpies = new WeakSet<Page>();

/**
Replace `localStorage` with `entries` so the next boot reads them.

This cannot be an init script: the page is reused, so a seeder registered by one test would stay
installed and win for every later test. Seeding after the first boot and reloading is the equivalent
of the old "install before the app starts" — and it keeps the persistence specs honest, because a
reload inside a test does not come through here and must observe what the app itself wrote.
*/
async function seedStorage(page: Page, entries: Record<string, string>): Promise<void> {
    await page.evaluate((values: Record<string, string>) => {
        localStorage.clear();
        for (const [name, value] of Object.entries(values)) {
            localStorage.setItem(name, value);
        }
    }, entries);
}

/**
Record what the app hands to the clipboard, without needing clipboard permissions.

Playwright can only grant `clipboard-read` / `clipboard-write` in Chromium, so on Firefox the text
the app passes to `navigator.clipboard.writeText` is captured inside the page instead. That still
proves the app copied the *current* URL — it just cannot prove the OS clipboard accepted it.

Call this before navigating, so the hook is installed before the app boots.
*/
export async function spyOnClipboardWrites(page: Page): Promise<() => Promise<string[]>> {
    const read = async () =>
        page.evaluate(() => {
            const writes: unknown = Reflect.get(globalThis, '__clipboardWrites');
            return Array.isArray(writes)
                ? writes.filter((text): text is string => typeof text === 'string')
                : [];
        });

    if (clipboardSpies.has(page)) {
        return read;
    }
    clipboardSpies.add(page);

    await page.addInitScript(() => {
        const written: string[] = [];
        // Defined rather than assigned: the spy is one named global that a later `evaluate` reads
        // back, and the property it installs is exactly the `written` array the hook keeps pushing
        // into — never a copy, so the reads see the writes.
        Object.defineProperty(globalThis, '__clipboardWrites', { value: written });

        // `navigator.clipboard` is typed as always present, but an insecure origin really has none —
        // the widened type is restored here so the guard below stays meaningful.
        const { clipboard } = navigator as { clipboard?: Clipboard };
        if (clipboard === undefined) {
            return;
        }

        const original = clipboard.writeText.bind(clipboard);
        clipboard.writeText = async (text: string) => {
            written.push(text);
            return original(text);
        };
    });

    return read;
}

/**
Build this app's `gotoApp`.

Opening the app is app-specific in exactly one respect — what "the model has been painted" means —
so that check arrives as `waitForReady`. Settling the URL here is what keeps navigations honest: the
shell debounces its write by 250 ms, so a test that walked away mid-write would leave an async encode
racing the next document.
*/
export function createGotoApp(
    waitForReady: (page: Page) => Promise<void>
): (page: Page, options?: GotoOptions) => Promise<void> {
    return async (page: Page, options: GotoOptions = {}): Promise<void> => {
        const { hash = '', storage } = options;

        // The page is reused, so this first navigation starts from the storage Playwright reset for
        // us — it never carries state over from the previous test.
        await page.goto(`/${hash}`, { waitUntil: 'domcontentloaded' });

        if (storage !== undefined) {
            await seedStorage(page, storage);
            await page.reload({ waitUntil: 'domcontentloaded' });
        }

        await waitForReady(page);
        await waitForUrlCurrent(page);
    };
}

export async function currentHash(page: Page): Promise<string> {
    return page.evaluate(() => globalThis.location.hash);
}

/**
Whether the app has finished writing its model into the URL.

The shell mirrors `createUrlSync` onto `<html data-url-state>`: `pending` from the moment a write is
scheduled or starts, `current` once the URL holds the model. That is the only honest signal — a hash
that has not moved yet cannot distinguish "the write is still coming" from "the write never
happened", which is what made waiting on `location.hash` alone intermittently red.
*/
async function isUrlCurrent(page: Page): Promise<boolean> {
    return (await page.locator('html').getAttribute('data-url-state')) === 'current';
}

/**
Wait until the app says its URL is current.
*/
async function waitForUrlCurrent(page: Page): Promise<void> {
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
    return waitForHash(page, (hash) => hash.includes(fragment));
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
