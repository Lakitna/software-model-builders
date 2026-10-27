/**
 * Shared setup for the GUI suite.
 *
 * Facts about this app that drive every helper here:
 *
 * 1. **First paint is gated on fonts.** `loadFromHash` awaits `loadStyleFonts` before the first
 *    render because layout measures text with canvas metrics. "App is up" means the fonts report
 *    loaded *and* layer paths exist.
 * 2. **The canvas SVG is rebuilt on every render**, so a locator captured before an action may
 *    already be detached afterwards — always re-query.
 * 3. **`pointerdown` triggers a re-render.** Playwright's element `click()` can then time out on a
 *    detached element; `page.mouse` sends real trusted input and has no actionability post-checks.
 * 4. **The URL write is debounced by ~250 ms** and only ever replaces history.
 * 5. **The context is reused across tests** (`reuseContext` in `playwright.config.ts`): tearing a
 *    headed Firefox window down for every test is what stalls on Windows, so the suite keeps one
 *    window per worker and Playwright resets it between tests (`about:blank` plus cleared storage
 *    for every visited origin). That reset is what makes `localStorage` start empty; seeding must
 *    therefore happen after boot, never through an init script — a page-level init script outlives
 *    the test that registered it.
 */
import { type Locator, type Page, expect } from '@playwright/test';

/**
Wait until the element has a box and return it.
Every canvas element is replaced by the next render, and a style switch renders twice (once
immediately, once the new fonts are loaded), so a single `boundingBox()` call can land between two
renders and see nothing. Poll instead of guessing at a delay.
*/
async function visibleBox(locator: Locator, label: string) {
    await expect
        .poll(async () => (await locator.boundingBox()) !== null, {
            message: `${label} never received a bounding box`,
            timeout: 5000,
        })
        .toBe(true);

    const box = await locator.boundingBox();
    if (box === null) {
        throw new Error(`${label} has no bounding box`);
    }
    return box;
}

export const STORAGE_KEYS = {
    theme: 'model-builders:theme',
    style: 'model-builders:style',
    pngExport: 'model-builders:png-export',
    svgExport: 'model-builders:svg-export',
} as const;

/**
Fonts + layout can take a while under parallel workers; every wait here is "wait for something
to happen", so a generous budget hides nothing.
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
Pages whose spy init script is already installed. The page is reused across tests, so installing it
more than once would stack wrappers and throw on the second `defineProperty` of a non-configurable
global; its body still runs in every new document, which is what gives each test a fresh log.
*/
const revokedBlobSpies = new WeakSet<Page>();
const clipboardSpies = new WeakSet<Page>();

/**
Replace `localStorage` with `entries` so the next boot reads them.

This cannot be an init script any more: the page is reused, so a seeder registered by one test
would stay installed and win for every later test. Seeding after the first boot and reloading is
the equivalent of the old "install before the app starts" — and it keeps the persistence specs
honest, because a reload inside a test does not come through here and must observe what the app
itself wrote.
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
Record the blob URLs the app revokes, mirroring `spyOnClipboardWrites`.
*/
export async function spyOnRevokedBlobs(page: Page): Promise<() => Promise<string[]>> {
    // Installed once per page: the page is reused, and a second registration would both duplicate
    // the wrapper and throw on the second `defineProperty` of a non-configurable global.
    if (!revokedBlobSpies.has(page)) {
        revokedBlobSpies.add(page);
        await page.addInitScript(() => {
            const revoked: string[] = [];
            Object.defineProperty(globalThis, '__revokedBlobs', { value: revoked });

            const original = URL.revokeObjectURL.bind(URL);
            URL.revokeObjectURL = (url: string) => {
                revoked.push(url);
                original(url);
            };
        });
    }

    return async () =>
        page.evaluate(() => {
            const blobs: unknown = Reflect.get(globalThis, '__revokedBlobs');
            return Array.isArray(blobs)
                ? blobs.filter((url): url is string => typeof url === 'string')
                : [];
        });
}

/**
Record what the app hands to the clipboard, without needing clipboard permissions.

Firefox cannot grant `clipboard-read`, so the text is captured inside the page; that still proves
the app copied the current URL.
*/
export async function spyOnClipboardWrites(page: Page): Promise<() => Promise<string[]>> {
    if (!clipboardSpies.has(page)) {
        clipboardSpies.add(page);
        await page.addInitScript(() => {
            const written: string[] = [];
            Object.defineProperty(globalThis, '__clipboardWrites', { value: written });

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
    }

    return async () =>
        page.evaluate(() => {
            const writes: unknown = Reflect.get(globalThis, '__clipboardWrites');
            return Array.isArray(writes)
                ? writes.filter((text): text is string => typeof text === 'string')
                : [];
        });
}

/**
Open the app and wait until it has painted a pyramid and written its model into the URL.

Settling the URL here is what keeps navigations honest: the shell debounces its write by 250 ms, so
a test that walked away mid-write would leave an async base64/JSON encode racing the next document.
*/
export async function gotoApp(page: Page, options: GotoOptions = {}): Promise<void> {
    const { hash = '', storage } = options;

    // The page is reused, so this first navigation also starts from the storage Playwright reset
    // for us — it never carries state over from the previous test.
    await page.goto(`/${hash}`, { waitUntil: 'domcontentloaded' });

    if (storage !== undefined) {
        await seedStorage(page, storage);
        await page.reload({ waitUntil: 'domcontentloaded' });
    }

    await waitForGraph(page);
    await waitForUrlCurrent(page);
}

async function waitForGraph(page: Page): Promise<void> {
    await page.waitForFunction(() => document.fonts.status === 'loaded');
    await expect(page.locator('#pyramid-container svg')).toBeVisible();
    await expect(page.locator('#pyramid-container path.layer-fill').first()).toBeAttached();
}

export function layerFills(page: Page): Locator {
    return page.locator('#pyramid-container path.layer-fill');
}

export function layerBody(page: Page, index: number): Locator {
    return page.locator(`#pyramid-container path.layer-fill[data-layer-index="${String(index)}"]`);
}

export function layerLabels(page: Page): Locator {
    return page.locator('#pyramid-container [data-edit-field="label"][data-layer-index]');
}

export function selection(page: Page): Locator {
    return page.locator('#pyramid-container .selection-outline');
}

export function toolbar(page: Page): Locator {
    return page.locator('#editor-toolbar');
}

export function presetSelect(page: Page): Locator {
    return toolbar(page).locator('select').nth(0);
}

export function shapeSelect(page: Page): Locator {
    return toolbar(page).locator('select').nth(1);
}

export async function currentHash(page: Page): Promise<string> {
    return page.evaluate(() => globalThis.location.hash);
}

/**
Whether the app has finished writing its model into the URL.

The shell mirrors `createUrlSync` onto `<html data-url-state>`: `pending` from the moment a write
is scheduled or starts, `current` once the URL holds the model. That is the only honest signal —
a hash that has not moved yet cannot distinguish "the write is still coming" from "the write never
happened".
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
Build a `#p=` hash for a model without importing app code — the GUI tier treats the built app as a
black box. Mirrors `encodeModel()` in `src/url-state.ts` (base64url of the UTF-8 JSON).
*/
export function modelHash(model: unknown): string {
    const payload = Buffer.from(JSON.stringify(model), 'utf8').toString('base64url');
    return `#p=${payload}`;
}

/**
Wait until the URL is current and matches `isMatch`, and return it.

Gated on the app's own state, not just on the text: the write a test just caused must have landed,
so a value left over from an earlier render cannot satisfy this.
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

export async function waitForHashChange(page: Page, before: string): Promise<string> {
    return waitForHash(page, (hash) => hash !== '' && hash !== before);
}

/**
Click a layer body with real input (see fact 3 in the header).

The point is a quarter of the way down the layer: centred horizontally but above the label chip,
so the click selects the layer instead of opening the inline text editor.
*/
async function clickLayer(page: Page, index: number): Promise<void> {
    const box = await visibleBox(layerBody(page, index), `Layer ${String(index)}`);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.25);
}

export async function selectLayer(page: Page, index: number): Promise<void> {
    await clickLayer(page, index);
    await expect(selection(page)).toHaveCount(1);
}

export async function applyPreset(page: Page, name: string): Promise<void> {
    await presetSelect(page).selectOption({ label: name });
}

export async function applyShape(page: Page, name: string): Promise<void> {
    await shapeSelect(page).selectOption({ label: name });
}

export function styleMenuItem(page: Page, name: string): Locator {
    return page.locator('#style-menu button').filter({ hasText: name });
}

export async function chooseStyle(page: Page, name: string): Promise<void> {
    await page.locator('#btn-style').click();
    await styleMenuItem(page, name).click();
}

export async function chromeVariable(page: Page, name: string): Promise<string> {
    return page.evaluate(
        (property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(),
        name
    );
}

/**
Width of a layer's painted body in CSS pixels — the cheapest way to assert silhouette changes.
*/
export async function layerWidth(page: Page, index: number): Promise<number> {
    const box = await visibleBox(layerBody(page, index), `Layer ${String(index)}`);
    return box.width;
}
