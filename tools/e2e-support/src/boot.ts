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
    const read = async () => {
        const writes = await page.evaluate(() => {
            const candidate: unknown = Reflect.get(globalThis, '__clipboardWrites');
            return Array.isArray(candidate)
                ? candidate.filter((text): text is string => typeof text === 'string')
                : [];
        });
        return writes;
    };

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
            await original(text);
        };
    });

    return read;
}

/**
How many consecutive animation frames an element's box must hold still before it counts as settled.

Three, not two: two is what Playwright's own element-stability check requires, so two would leave
the box free to move again on the very next frame — which is exactly how a screenshot ends up
spending its whole budget "waiting for element to be stable".
*/
const SETTLED_FRAMES = 3;

/**
Wait until an element's box has stopped moving and no font is still in flight.

The box of a *content-sized* canvas is not a constant: the page frame above it reflows when a face
arrives, and a builder's style supplies the chrome font as a token (`--font-ui`), which the app writes
onto the root before it paints — so the canvas shifts *after* its first paint when that face lands.
A screenshot clipped to the canvas then starts on a moving target, and Playwright reports the
symptom ("waiting for element to be stable") rather than the cause.

`document.fonts.ready` alone is not enough: it resolves for the loads already requested, and the
frame loop below re-checks `document.fonts.status` for the width of the settle window, so a face
requested by the settled layout cannot slip in behind it.

The budget is `RENDER_TIMEOUT_MS`, like every other render wait here — this is "wait for something
to happen", not a timing constant.
*/
export async function waitForSettled(page: Page, selector: string): Promise<void> {
    await page.evaluate(
        async ({ target, frames, budget }) => {
            await document.fonts.ready;
            const element = document.querySelector(target);
            if (element === null) {
                throw new Error(`waitForSettled: nothing matches '${target}'`);
            }
            await new Promise<void>((resolve, reject) => {
                let signature = '';
                let held = 0;
                const deadline = globalThis.performance.now() + budget;
                const tick = (): void => {
                    const box = element.getBoundingClientRect();
                    const next = [box.x, box.y, box.width, box.height].join('|');
                    const isStill = next === signature && document.fonts.status === 'loaded';
                    held = isStill ? held + 1 : 0;
                    signature = next;
                    if (held >= frames) {
                        resolve();
                        return;
                    }
                    if (globalThis.performance.now() > deadline) {
                        reject(
                            new Error(
                                `waitForSettled: '${target}' never held still (${next}, ${document.fonts.status})`
                            )
                        );
                        return;
                    }
                    globalThis.requestAnimationFrame(tick);
                };
                globalThis.requestAnimationFrame(tick);
            });
        },
        { target: selector, frames: SETTLED_FRAMES, budget: RENDER_TIMEOUT_MS }
    );
}

/**
What the page was doing when a boot wait expired.

`frames` is the discriminator between the two explanations a re-run cannot separate: a live renderer
services roughly 15 callbacks in the window, a stalled one services none while `readyState` and
`fonts` still read plausibly.
*/
interface BootState {
    readonly readyState: string;
    readonly fonts: string;
    readonly urlState: string | undefined;
    readonly frames: number;
}

/**
A probe that never answers is itself the classification, so it is bounded on both sides: the page
resolves on a `setTimeout` even if it services no frame, and Node stops waiting after a second. A
blocked renderer blocks `page.evaluate` too, which is why the second bound exists.
*/
const BOOT_FRAME_WINDOW_MS = 250;
const BOOT_PROBE_TIMEOUT_MS = 1000;

/**
Read the facts a boot expiry can be classified from, in one `page.evaluate`.

Nothing here names a style, an app or a selector: every builder's suite boots through the same gate,
so the probe may only report engine- and app-agnostic facts.
*/
async function bootState(page: Page): Promise<BootState | { readonly unreachable: true }> {
    const probe = page.evaluate(
        async ({ frameWindowMs }) => {
            const state = await new Promise<BootState>((resolve) => {
                let frames = 0;
                let isFinished = false;
                const finish = (): void => {
                    if (isFinished) {
                        return;
                    }
                    isFinished = true;
                    resolve({
                        readyState: document.readyState,
                        fonts: document.fonts.status,
                        urlState: document.documentElement.dataset.urlState,
                        frames,
                    });
                };

                // A renderer that services no frame never reaches the next callback, so this timer is
                // what lets a stalled page report `frames: 0` instead of hanging the probe.
                globalThis.setTimeout(finish, frameWindowMs);
                const countFrame = (): void => {
                    if (isFinished) {
                        return;
                    }
                    frames += 1;
                    globalThis.requestAnimationFrame(countFrame);
                };
                globalThis.requestAnimationFrame(countFrame);
            });
            return state;
        },
        { frameWindowMs: BOOT_FRAME_WINDOW_MS }
    );

    let timer: ReturnType<typeof setTimeout> | undefined;
    const unreachable = new Promise<{ readonly unreachable: true }>((resolve) => {
        timer = globalThis.setTimeout(() => {
            resolve({ unreachable: true });
        }, BOOT_PROBE_TIMEOUT_MS);
    });

    try {
        return await Promise.race([probe, unreachable]);
    } catch {
        // A page that is gone — closed, crashed — answers nothing either.
        return { unreachable: true };
    } finally {
        globalThis.clearTimeout(timer);
    }
}

/**
Re-throw a failed boot wait with what the page was doing appended.

The original message stays the first line, so a grep for `element(s) not found` still finds the ready
check that timed out, and the original error is kept as `cause`.
*/
async function bootFailure(page: Page, error: unknown): Promise<Error> {
    const state = await bootState(page);
    const message = error instanceof Error ? error.message : String(error);
    const detail =
        'unreachable' in state
            ? 'unreachable'
            : `{ readyState: ${state.readyState}, fonts: ${state.fonts}, urlState: ${String(
                  state.urlState
              )}, frames: ${String(state.frames)} }`;
    return new Error(`${message}\nboot: ${detail}`, { cause: error });
}

/**
Build this app's `gotoApp`.

Opening the app is app-specific in exactly one respect — what "the model has been painted" means —
so that check arrives as `waitForReady`. Settling the URL here is what keeps navigations honest: the
shell debounces its write by 250 ms, so a test that walked away mid-write would leave an async encode
racing the next document.

A target that is the document already displayed is left first, because Chromium would treat the
identical URL — or a fragment-only change — as a same-document navigation and boot nothing. The
comparison ignores the fragment, so a second `gotoApp(page)` boots too.
*/
export function createGotoApp(
    waitForReady: (page: Page) => Promise<void>
): (page: Page, options?: GotoOptions) => Promise<void> {
    return async (page: Page, options: GotoOptions = {}): Promise<void> => {
        const { hash = '', storage } = options;

        // A goto to the document's own URL — or one that differs only in the fragment — is a
        // same-document navigation: Chromium does not load the document, so the hash is never
        // decoded and the boot this call promises never happens. Leave first when origin, pathname
        // and search all match; the ordinary case stays the single `page.goto` below.
        const live = new URL(page.url());
        if (live.protocol === 'http:' || live.protocol === 'https:') {
            const target = new URL(`/${hash}`, live);
            if (
                target.origin === live.origin &&
                target.pathname === live.pathname &&
                target.search === live.search
            ) {
                await page.goto('about:blank', { waitUntil: 'domcontentloaded' });
            }
        }

        // The page is reused, so this first navigation starts from the storage Playwright reset for
        // us — it never carries state over from the previous test.
        await page.goto(`/${hash}`, { waitUntil: 'domcontentloaded' });

        if (storage !== undefined) {
            await seedStorage(page, storage);
            await page.reload({ waitUntil: 'domcontentloaded' });
        }

        // The two waits that can spend `RENDER_TIMEOUT_MS` / `HASH_SYNC_TIMEOUT_MS` are each given
        // the diagnostic: the success path is untouched, so REQ-tool-e2e-support-01 still holds.
        try {
            await waitForReady(page);
        } catch (error) {
            throw await bootFailure(page, error);
        }
        try {
            await waitForUrlCurrent(page);
        } catch (error) {
            throw await bootFailure(page, error);
        }
    };
}
