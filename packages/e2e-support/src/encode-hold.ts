/**
Make the app's `data-url-state=pending` window observable.

The shell reports `pending` from the moment a URL write is scheduled or starts and `current` once the
URL holds the model (see `hash.ts`). That window is a debounce plus an async `CompressionStream`
encode, so it is ordinarily too short to start a wait inside. Holding the first `Response.arrayBuffer`
open — the read `encodeHashPayload` makes of the compressed stream — widens it without touching
`history.replaceState`, which `write` does not await.
*/

import type { Page } from '@playwright/test';

export interface HoldNextEncodeOptions {
    /**
    How long the first async encode after installation is held open, in milliseconds.
    */
    delayMs: number;
    /**
    Where to install the hold. `before-boot` registers an init script, so it covers the app's boot
    write before the document exists; `live` (the default) patches the current document, so the next
    write after this call is the one held.
    */
    when?: 'before-boot' | 'live';
}

const DEFAULT_HOLD_WHEN: NonNullable<HoldNextEncodeOptions['when']> = 'live';

/**
Runs inside the page. Self-contained because Playwright serialises it: the first encode after
installation is held, every later one passes straight through.
*/
function holdNextEncodeInPage(delayMs: number): void {
    // oxlint-disable-next-line unicorn/consistent-function-scoping -- page.evaluate is serialised, so this helper cannot live outside the callback.
    function isArrayBufferMethod(
        value: unknown
    ): value is (this: Response) => Promise<ArrayBuffer> {
        return typeof value === 'function';
    }

    // Read through `Reflect` so the prototype method is not captured as an unbound member.
    const original = Reflect.get(Response.prototype, 'arrayBuffer') as unknown;
    if (!isArrayBufferMethod(original)) {
        throw new Error('Response.prototype.arrayBuffer is not a function');
    }
    let isFirst = true;
    Response.prototype.arrayBuffer = async function arrayBuffer(this: Response) {
        const shouldDelay = isFirst;
        isFirst = false;
        const buffer = await original.call(this);
        if (!shouldDelay) {
            return buffer;
        }
        await new Promise<void>((resolve) => {
            globalThis.setTimeout(resolve, delayMs);
        });
        return buffer;
    };
}

/**
Hold the first URL encode after installation open, so a spec can start a wait while the app reports
`data-url-state=pending` and prove `waitForHashChange` does not resolve before `current`.
*/
export async function holdNextEncode(page: Page, options: HoldNextEncodeOptions): Promise<void> {
    const { delayMs, when = DEFAULT_HOLD_WHEN } = options;
    if (when === 'before-boot') {
        await page.addInitScript(holdNextEncodeInPage, delayMs);
        return;
    }
    await page.evaluate(holdNextEncodeInPage, delayMs);
}
