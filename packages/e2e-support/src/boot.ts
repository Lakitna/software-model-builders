/**
Booting an app: seed its storage, open it, and wait until it is painted and settled.

Seeding cannot be an init script — the page is reused across tests, so a seeder registered by one
test would stay installed and win for every later test. Seeding after the first boot and reloading
is the equivalent, and it keeps the persistence specs honest: a reload inside a test does not come
through here and must observe what the app itself wrote.
*/

import type { Page } from '@playwright/test';

import { waitForUrlCurrent } from './hash';

/**
Fonts + layout can take a while under parallel workers; every wait here is "wait for something to
happen", so a generous budget hides nothing.
*/
export const RENDER_TIMEOUT_MS = 15_000;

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
