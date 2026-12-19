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

import { RENDER_TIMEOUT_MS, createGotoApp } from '@repo/e2e-support';

export {
    RENDER_TIMEOUT_MS,
    STORAGE_KEYS,
    applyPreset,
    captureDownloads,
    currentHash,
    downloadTriggered,
    holdNextEncode,
    parseSizeHint,
    pngSize,
    settledHash,
    spyOnClipboardWrites,
    waitForHash,
    waitForHashChange,
    waitForHashContaining,
    type CapturedDownload,
} from '@repo/e2e-support';

/**
Wait until the element has a box and return it.
Every canvas element is replaced by the next render, and a style switch renders twice (once
immediately, once the new fonts are loaded), so a single `boundingBox()` call can land between two
renders and see nothing. Poll, and return the box that poll accepted, instead of guessing at a delay.

The wait uses `RENDER_TIMEOUT_MS` like every other boot-class wait (owner approved, 2026-10-31): at
the 5 s assertion default a slow first paint surfaced as `Layer 0 never received a bounding box`,
which is a boot-budget failure wearing a geometry error's clothes. It is deliberately **not** a fix
for a real render regression — if it ever fires at 15 s, the render is the problem.
*/
async function visibleBox(locator: Locator, label: string) {
    const deadline = Date.now() + RENDER_TIMEOUT_MS;
    for (;;) {
        const box = await locator.boundingBox();
        if (box !== null) {
            return box;
        }
        if (Date.now() >= deadline) {
            break;
        }
        await new Promise((resolve) => {
            setTimeout(resolve, 100);
        });
    }
    throw new Error(`${label} never received a bounding box`);
}

/**
Pages whose spy init script is already installed. The page is reused across tests, so installing it
more than once would stack wrappers and throw on the second `defineProperty` of a non-configurable
global; its body still runs in every new document, which is what gives each test a fresh log.
*/
const revokedBlobSpies = new WeakSet<Page>();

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

    return async () => {
        const urls = await page.evaluate(() => {
            const blobs: unknown = Reflect.get(globalThis, '__revokedBlobs');
            return Array.isArray(blobs)
                ? blobs.filter((url): url is string => typeof url === 'string')
                : [];
        });
        return urls;
    };
}

/**
Open the app with this builder's ready check, settling the URL the same way every app does. See
`createGotoApp` in `@repo/e2e-support`.
*/
export const gotoApp = createGotoApp(waitForPyramid);

async function waitForPyramid(page: Page): Promise<void> {
    await page.waitForFunction(() => document.fonts.status === 'loaded');
    // `RENDER_TIMEOUT_MS`, not the 5 s assertion default: this is the load-sensitive wait of the
    // whole suite (fonts + first paint), and the URL wait right after it already uses the same
    // budget. Mixing the two made a slow boot surface as a bare "element(s) not found".
    await expect(page.locator('#pyramid-container svg')).toBeVisible({
        timeout: RENDER_TIMEOUT_MS,
    });
    await expect(page.locator('#pyramid-container path.layer-fill').first()).toBeAttached({
        timeout: RENDER_TIMEOUT_MS,
    });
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

/**
Build a `#p=` hash for a model without importing app code — the GUI tier treats the built app as a
black box. Mirrors the legacy branch of `decodeModel()` in `src/model/wire.ts` (base64url of the
UTF-8 JSON).
*/
export function modelHash(model: unknown): string {
    const payload = Buffer.from(JSON.stringify(model), 'utf8').toString('base64url');
    return `#p=${payload}`;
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
    const value = await page.evaluate(
        (property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(),
        name
    );
    return value;
}

/**
Width of a layer's painted body in CSS pixels — the cheapest way to assert silhouette changes.
*/
export async function layerWidth(page: Page, index: number): Promise<number> {
    const box = await visibleBox(layerBody(page, index), `Layer ${String(index)}`);
    return box.width;
}
