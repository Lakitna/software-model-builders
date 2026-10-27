/**
 * Export-artefact capture for the GUI suite.
 *
 * Split out of `helpers.ts` to keep that module inside the repo's file-size budget; the rules it
 * encodes are unchanged and documented on `captureDownloads` below.
 */
import { type Page, expect } from '@playwright/test';

/**
The filename and bytes the app handed to the browser for one export.
*/
export interface CapturedDownload {
    readonly name: string;
    readonly bytes: Buffer;
}

interface CapturedAnchor {
    readonly name: string;
    readonly href: string;
}

const downloadCaptures = new WeakSet<Page>();

/**
Record the synthetic `<a download>` clicks the app makes, so a test can read back what it exported.

The suite deliberately does not wait for Playwright's `download` event: Firefox drops it often enough
to red a full run, and the app is provably not at fault — the anchor click is dispatched inside the
live user gesture and the object URL stays alive for a minute. What the app owes the browser is a
filename and a blob, and that is what the tests assert. The click still runs for real; only the
*notification* is replaced by direct observation. The revoke delay is measured, not guessed:
`triggerDownload` in `@repo/ui` carries the numbers, and shortening it silently cancelled Firefox
downloads.

Install before the first navigation: an init script only applies to documents created after it, so
the wrapper has to be in place before `gotoApp`. The page is reused, which makes later calls no-ops.
*/
export async function captureDownloads(page: Page): Promise<void> {
    if (downloadCaptures.has(page)) {
        return;
    }
    downloadCaptures.add(page);

    await page.addInitScript(() => {
        const captured: { name: string; href: string }[] = [];
        Object.defineProperty(globalThis, '__capturedDownloads', { value: captured });

        // `click` is NOT an own property of `HTMLAnchorElement.prototype` in any engine — it comes
        // from `HTMLElement.prototype`. Reading it off the anchor prototype yielded `undefined`, so
        // the wrapper threw on every export: the app reported "export failed" while the test happily
        // read its capture. Read the method that actually exists.
        const descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'click');
        // The assertion only names the receiver type of the native method; the function itself is
        // already correct, and a direct `prototype.click` read is an unbound method.
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        const originalClick = descriptor?.value as (this: HTMLElement) => void;

        HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement): void {
            // Only the app's export anchors carry `download`; every other link is untouched.
            if (this.download !== '') {
                captured.push({ name: this.download, href: this.href });
            }
            originalClick.call(this);
        };
    });
}

async function capturedAnchors(page: Page): Promise<CapturedAnchor[]> {
    return page.evaluate(() => {
        const captured: unknown = Reflect.get(globalThis, '__capturedDownloads');
        const entries: readonly unknown[] = Array.isArray(captured) ? captured : [];
        return entries.filter(
            (entry): entry is CapturedAnchor =>
                typeof entry === 'object' &&
                entry !== null &&
                'name' in entry &&
                typeof entry.name === 'string' &&
                'href' in entry &&
                typeof entry.href === 'string'
        );
    });
}

/**
How many files the app has handed to the browser so far.
*/
export async function capturedDownloadCount(page: Page): Promise<number> {
    const captured = await capturedAnchors(page);
    return captured.length;
}

/**
Run `trigger` and return the download it produced, failing if it produced none.
*/
export async function downloadTriggered(
    page: Page,
    trigger: () => Promise<void>
): Promise<CapturedDownload> {
    const before = await capturedDownloadCount(page);
    await trigger();
    await expect
        .poll(async () => capturedDownloadCount(page), {
            message: 'the app handed the browser no file',
            timeout: 15_000,
        })
        .toBeGreaterThan(before);

    const captured = await capturedAnchors(page);
    const entry = captured.at(-1);
    if (entry === undefined) {
        throw new Error('the app handed the browser no file');
    }

    // The object URL stays live for a minute, so this reads the exact bytes the browser was handed.
    const base64 = await page.evaluate(async (href) => {
        const response = await globalThis.fetch(href);
        const bytes = new Uint8Array(await response.arrayBuffer());
        const chunk = 32_768;
        let binary = '';
        for (let offset = 0; offset < bytes.length; offset += chunk) {
            binary += String.fromCodePoint(...bytes.subarray(offset, offset + chunk));
        }
        return globalThis.btoa(binary);
    }, entry.href);

    return { name: entry.name, bytes: Buffer.from(base64, 'base64') };
}
