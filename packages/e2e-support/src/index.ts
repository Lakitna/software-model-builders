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

import { type Locator, type Page, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

export const STORAGE_KEYS = {
    theme: 'model-builders:theme',
    style: 'model-builders:style',
    colorModel: 'model-builders:color-model',
    pngExport: 'model-builders:png-export',
    svgExport: 'model-builders:svg-export',
} as const;

/**
The colour picker's trigger inside the editor toolbar, by its accessible name — `Layer colour`,
`Pattern colour`, `Gradient start`, `Curve colour`, ….

The label is the stable contract (`@repo/ui`'s picker never changes it, only its `title`); both apps
put their toolbar on `#editor-toolbar`.
*/
export function colorTrigger(page: Page, label: string): Locator {
    return page.locator(`#editor-toolbar .color-trigger[aria-label="${label}"]`);
}

/**
Open a picker and wait for its popover. Only one popover exists at a time — it is appended to
`<body>` on open and removed on close — so this locator is unambiguous by construction.
*/
export async function openColorPicker(page: Page, label: string): Promise<Locator> {
    await colorTrigger(page, label).click();
    const popover = page.locator('.color-popover');
    await expect(popover).toBeVisible();
    return popover;
}

/**
Commit the open picker from the keyboard. There is no Done button: `Enter` in either code field (or
in a channel value) commits and closes, and an outside press does the same.
*/
export async function commitColorPicker(page: Page): Promise<void> {
    await page.locator('input[aria-label="Hex colour"]').press('Enter');
    await expect(page.locator('.color-popover')).toHaveCount(0);
}

/**
Type a colour into the open picker and commit. `value` is anything the picker accepts: `#rrggbb`,
`rgb(...)` or `hsl(...)`.
*/
export async function pickColor(page: Page, label: string, value: string): Promise<void> {
    const popover = await openColorPicker(page, label);
    await popover.locator('input[aria-label="Hex colour"]').fill(value);
    await popover.locator('input[aria-label="Hex colour"]').press('Enter');
    await expect(popover).toBeHidden();
}

/**
Set the alpha percentage in the open picker and commit. This is the only opacity control the apps
have, so the helpers name it plainly.
*/
export async function pickAlpha(page: Page, label: string, percent: number): Promise<void> {
    const popover = await openColorPicker(page, label);
    const field = popover.locator('input[aria-label="Alpha value"]');
    await field.fill(String(percent));
    await field.press('Enter');
    await expect(popover).toBeHidden();
}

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

// --- Raw pointer input ------------------------------------------------------
// Playwright's element `click()` re-checks actionability *after* the mousedown, and both builders
// re-render the canvas inside that handler — so the element Playwright is holding detaches mid-click
// and the action times out. `page.mouse` sends real trusted input with no actionability post-checks,
// which is also exactly what a user does. Everything below works in viewport pixels.

/**
Read a numeric SVG attribute off an element.
*/
export async function numberAttribute(page: Page, selector: string, name: string): Promise<number> {
    const raw = await page.locator(selector).first().getAttribute(name);
    if (raw === null) {
        throw new Error(`${selector} has no attribute ${name}`);
    }
    const value = Number(raw);
    if (!Number.isFinite(value)) {
        throw new TypeError(`${selector}@${name} is not a number: ${raw}`);
    }
    return value;
}

/**
Drag an element by a viewport-pixel delta with raw mouse input.
*/
export async function dragElement(
    page: Page,
    selector: string,
    delta: { x: number; y: number }
): Promise<void> {
    await mouseDrag(page, await elementCentre(page, selector), delta);
}

/**
 * Click a badge that CSS only reveals on hover (the ✕ remove badges and the legend drag handle).
 *
 * The badges are always in the DOM in edit mode, but the parent must be hovered first so the browser
 * hit-tests the badge rather than whatever sits beneath it.
 */
export async function clickRevealedBadge(
    page: Page,
    hoverSelector: string,
    badgeSelector: string
): Promise<void> {
    await page.locator(hoverSelector).first().hover();
    await mouseClick(page, badgeSelector);
}

/**
 * Drag a track (a range input, or anything with a horizontal extent) from one fraction of its width
 * to another. Fractions, not pixels, because every slider in the suites is laid out differently.
 */
export async function dragRange(
    page: Page,
    locator: Locator,
    from: number,
    to: number
): Promise<void> {
    const box = await locator.boundingBox();
    if (box === null) {
        throw new Error('dragRange: the track has no bounding box');
    }
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * from, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * to, y, { steps: 4 });
    await page.mouse.up();
}

/**
 * Fail if a point is outside the viewport.
 *
 * Raw mouse input cannot reach past an edge: a drag that ends outside the viewport makes Firefox
 * scroll the page instead, which silently destroys the gesture's frame of reference — `clientY` goes
 * negative, no `pointerup` is ever delivered, and the drag simply "does nothing". An out-of-bounds
 * drag is a broken test, so it throws rather than mis-reporting the app.
 */
function assertInsideViewport(page: Page, point: { x: number; y: number }, what: string): void {
    const viewport = page.viewportSize();
    if (viewport === null) {
        return;
    }
    if (point.x < 0 || point.y < 0 || point.x > viewport.width || point.y > viewport.height) {
        throw new Error(
            `${what} (${String(Math.round(point.x))}, ${String(Math.round(point.y))}) is outside the ` +
                `${String(viewport.width)}x${String(viewport.height)} viewport`
        );
    }
}

/**
Raw pointer drag over the canvas, in viewport pixels.
*/
export async function mouseDrag(
    page: Page,
    start: { x: number; y: number },
    delta: { x: number; y: number }
): Promise<void> {
    const end = { x: start.x + delta.x, y: start.y + delta.y };
    assertInsideViewport(page, start, 'Drag start');
    assertInsideViewport(page, end, 'Drag end');

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    // Several intermediate moves so the gesture threshold is crossed the way a real drag does.
    await page.mouse.move(end.x, end.y, { steps: 10 });
    await page.mouse.up();
}

/**
Read a box until two consecutive reads agree, so an in-flight scroll animation cannot mislead us.
*/
async function stableBox(
    page: Page,
    locator: Locator
): Promise<{ x: number; y: number; width: number; height: number } | undefined> {
    let box = (await locator.boundingBox()) ?? undefined;
    for (let attempt = 0; attempt < 20; attempt += 1) {
        const next = (await locator.boundingBox()) ?? undefined;
        if (next === undefined) {
            return;
        }
        if (box?.x === next.x && box.y === next.y) {
            return next;
        }
        box = next;
        await page.waitForTimeout(50);
    }
    return box;
}

/**
 * Bring `locator` inside the viewport by scrolling the window.
 *
 * The page is *window*-scrollable: the document is taller than the viewport, and the canvas container
 * itself never scrolls (its content fits). Playwright's `scrollIntoViewIfNeeded` handles that in
 * Chromium, but for SVG graphics elements it is a no-op in Firefox — and `Element.scrollIntoView`
 * does not move the window for them either. Without this step a click is dispatched below the
 * viewport, no event ever reaches the page, and the click merely looks like it "did nothing".
 */
async function scrollIntoViewport(page: Page, locator: Locator): Promise<void> {
    const viewport = page.viewportSize();
    if (viewport === null) {
        return;
    }

    for (let attempt = 0; attempt < 6; attempt += 1) {
        const box = await locator.boundingBox();
        if (box === null) {
            return;
        }

        const centreX = box.x + box.width / 2;
        const centreY = box.y + box.height / 2;
        const dx = centreX < 0 || centreX > viewport.width ? centreX - viewport.width / 2 : 0;
        const dy = centreY < 0 || centreY > viewport.height ? centreY - viewport.height / 2 : 0;
        if (dx === 0 && dy === 0) {
            return;
        }

        await page.evaluate(
            (delta) => {
                window.scrollBy(delta.dx, delta.dy);
            },
            { dx, dy }
        );
        await page.waitForTimeout(50);
    }
}

/**
 * Centre of an element's box in viewport pixels, guaranteed to be inside the viewport.
 *
 * Throws when the point is still unreachable, so a mis-aimed click fails loudly instead of quietly
 * hitting nothing.
 */
export async function elementCentre(
    page: Page,
    selector: string,
    offset?: { x: number; y: number }
): Promise<{ x: number; y: number }> {
    const locator = page.locator(selector).first();

    await locator.scrollIntoViewIfNeeded();
    await scrollIntoViewport(page, locator);

    const box = await stableBox(page, locator);
    if (box === undefined) {
        throw new Error(`No bounding box for ${selector}`);
    }

    const nudge = offset ?? { x: 0, y: 0 };
    const point = {
        x: box.x + box.width / 2 + nudge.x,
        y: box.y + box.height / 2 + nudge.y,
    };
    assertInsideViewport(page, point, `Cannot click ${selector}:`);

    return point;
}

/**
Click an element with raw mouse input (see the note above).
*/
export async function mouseClick(
    page: Page,
    selector: string,
    offset?: { x: number; y: number }
): Promise<void> {
    const point = await elementCentre(page, selector, offset);
    await page.mouse.click(point.x, point.y);
}

/**
One screenshot name's verdict: whether the two engines agree on the size, and how much of the image
moved.
*/
export interface EngineComparison {
    readonly name: string;
    readonly dimensionsMatch: boolean;
    /**
    Fraction of pixels with at least one channel off by more than the threshold.
    */
    readonly ratio: number;
}

export interface CrossEngineComparison {
    /**
    The spec's own baseline root: `new URL('__screenshots__/', import.meta.url)`. Playwright writes
    one folder per engine underneath it.
    */
    readonly baselineDirectory: URL;
    /**
    The spec's own folder name inside it — Playwright's `{testFileName}`, i.e. the spec's file name.
    */
    readonly testFile: string;
    /**
    Every committed baseline the spec produced, by file name.
    */
    readonly names: readonly string[];
    /**
    A channel counts as moved when its value changes by more than this. Default 24.
    */
    readonly channelThreshold?: number;
}

/**
Decode both engines' committed baselines in ONE page and report, per image, how far they drifted.

The comparison itself is file-to-file work, so it needs a page to decode PNGs with a canvas but no
app and no boot. It returns data rather than asserting: the calling spec owns the thresholds and the
failure message, so a red still names the app's own screenshot.
*/
export async function compareEngines(
    page: Page,
    comparison: CrossEngineComparison
): Promise<readonly EngineComparison[]> {
    const { baselineDirectory, testFile, names, channelThreshold = 24 } = comparison;

    const readEngine = async (engine: string): Promise<string[]> =>
        Promise.all(
            names.map(async (name) => {
                const file = await readFile(
                    new URL(`${engine}/${testFile}/${name}`, baselineDirectory)
                );
                return file.toString('base64');
            })
        );

    return page.evaluate(
        async ({ baselineNames, chromiumImages, firefoxImages, threshold }) => {
            // eslint-disable-next-line unicorn/consistent-function-scoping -- page.evaluate is serialised, so this helper cannot live outside the callback.
            const loadImage = async (source: string): Promise<ImageData> => {
                const image = document.createElement('img');
                image.src = `data:image/png;base64,${source}`;
                await image.decode();
                const canvas = document.createElement('canvas');
                canvas.width = image.width;
                canvas.height = image.height;
                const context = canvas.getContext('2d');
                if (context === null) {
                    throw new Error('Canvas 2D context is unavailable.');
                }
                context.drawImage(image, 0, 0);
                return context.getImageData(0, 0, canvas.width, canvas.height);
            };

            const compared: {
                name: string;
                dimensionsMatch: boolean;
                ratio: number;
            }[] = [];
            for (const [index, name] of baselineNames.entries()) {
                const chromium = await loadImage(chromiumImages[index]);
                const firefox = await loadImage(firefoxImages[index]);
                if (chromium.width !== firefox.width || chromium.height !== firefox.height) {
                    compared.push({ name, dimensionsMatch: false, ratio: 1 });
                    continue;
                }
                let differentPixels = 0;
                for (let offset = 0; offset < chromium.data.length; offset += 4) {
                    const isDifferent = [0, 1, 2].some(
                        (channel) =>
                            Math.abs(
                                chromium.data[offset + channel] - firefox.data[offset + channel]
                            ) > threshold
                    );
                    if (isDifferent) {
                        differentPixels += 1;
                    }
                }
                compared.push({
                    name,
                    dimensionsMatch: true,
                    ratio: differentPixels / (chromium.width * chromium.height),
                });
            }
            return compared;
        },
        {
            baselineNames: names,
            chromiumImages: await readEngine('chromium'),
            firefoxImages: await readEngine('firefox'),
            threshold: channelThreshold,
        }
    );
}
