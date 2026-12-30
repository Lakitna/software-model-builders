import { deflateRawSync } from 'node:zlib';

import { expect, test } from '@playwright/test';

import { MODEL_VERSION } from '../../src/model';

import {
    RENDER_TIMEOUT_MS,
    applyPreset,
    currentHash,
    gotoApp,
    holdNextEncode,
    openHeaderMenu,
    settledHash,
    spyOnClipboardWrites,
    waitForHashChange,
    waitForHashContaining,
} from './helpers';

const INVALID_HASH_MESSAGE =
    'The model data in the URL is invalid or from an incompatible version. The default model was loaded instead.';

test.describe('RISK-app-slr-01 boot, default model and URL restore', () => {
    test('RISK-tool-e2e-support-02 returns only once the URL is current', async ({ page }) => {
        // Hold the boot's async encode open so the app paints while `data-url-state` is still
        // `pending`: `holdNextEncode` (RISK-tool-e2e-support-12) delays the first `Response.arrayBuffer` —
        // the `CompressionStream` encode inside `encodeHashPayload`. Delaying `history.replaceState`
        // cannot work — `write` does not await it — so this is the honest lever
        // (agent_memory/tests.md: "A gotoApp URL-wait proof delays the encode, not replaceState").
        await holdNextEncode(page, { delayMs: 1500, when: 'before-boot' });

        await gotoApp(page);

        expect(await page.evaluate(() => document.documentElement.dataset.urlState)).toBe(
            'current'
        );
    });

    test('loads the Schematic preset with no hash', async ({ page }) => {
        await gotoApp(page);

        await expect(page.locator('#warning')).toBeHidden();
        await expect(page.locator('#graph-container .curve-fill')).toHaveCount(3);
        await expect(page.locator('.legend-block')).toHaveCount(3);
        await expect(page.locator('text[data-phase-index="0"]')).toHaveText('Pre-merge');
        await expect(page.locator('text[data-event-index="0"]')).toHaveText('Release');
        await expect(page.locator('#editor-toolbar select[aria-label="Use preset"]')).toHaveValue(
            ''
        );
    });

    test('restores a shared model from #p=', async ({ page }) => {
        await gotoApp(page);
        // Let the write for the freshly loaded default model land first, so the value captured
        // below cannot be that one.
        await waitForHashContaining(page, '#p=');
        const before = await currentHash(page);

        await applyPreset(page, 'Detailed');
        const hash = await waitForHashChange(page, before);
        expect(hash).toContain('#p=');

        // A page-local marker proves the restore below is a real boot, not a same-document
        // fragment navigation left over from the live page. Only a new document discards it.
        // `configurable: true` keeps a second run in the same page from throwing on the define.
        // Guards the same-document trap in `gotoApp`, not the app — see `agent_memory/tests.md`
        // ("The SLR `#p=` restore case proves a real boot with a page-local marker").
        await page.evaluate(() => {
            Object.defineProperty(globalThis, '__bootedBefore', {
                value: true,
                configurable: true,
            });
        });

        await gotoApp(page, { hash });

        expect(
            await page.evaluate(() => {
                const bootedBefore: unknown = Reflect.get(globalThis, '__bootedBefore');
                return bootedBefore;
            }),
            'gotoApp did not reload the document'
        ).toBeUndefined();

        await expect(page.locator('.phase-label')).toHaveCount(6);
        await expect(page.locator('text[data-phase-index="0"]')).toHaveText('Plan');
        await expect(page.locator('#warning')).toBeHidden();
    });

    test('shows the banner and the default model for an invalid hash', async ({ page }) => {
        await gotoApp(page, { hash: '#p=this-is-not-a-valid-payload' });

        await expect(page.locator('#warning')).toBeVisible();
        await expect(page.locator('#warning')).toHaveText(INVALID_HASH_MESSAGE);
        // Never a partially applied model: the default one is loaded instead.
        await expect(page.locator('text[data-phase-index="0"]')).toHaveText('Pre-merge');
        await expect(page.locator('.curve-fill')).toHaveCount(3);
    });

    test('shows the banner and the default model for a corrupt model payload', async ({ page }) => {
        // A payload that inflates and meets the wire shape, but whose model is invalid (no title, so
        // `parseModel` rejects it). The invalid-hash path must reject it whole and fall back to the
        // Schematic default, never hand a partially sanitized model to the canvas.
        const wire = {
            version: MODEL_VERSION,
            yAxisTitle: '',
            phases: ['Only'],
            events: [],
            curves: [
                {
                    label: 'Curve',
                    color: '#123456',
                    points: [
                        [0, 0],
                        [100, 0],
                    ],
                },
            ],
        };
        const encoded = deflateRawSync(Buffer.from(JSON.stringify(wire), 'utf8')).toString(
            'base64url'
        );

        await gotoApp(page, { hash: `#p=${encoded}` });

        await expect(page.locator('#warning')).toBeVisible();
        await expect(page.locator('#warning')).toHaveText(INVALID_HASH_MESSAGE);
        await expect(page.locator('text[data-phase-index="0"]')).toHaveText('Pre-merge');
        await expect(page.locator('.curve-fill')).toHaveCount(3);
    });

    test('shows no banner when the hash carries no model', async ({ page }) => {
        await gotoApp(page, { hash: '#s=toon' });
        await expect(page.locator('#warning')).toBeHidden();
    });

    test('reloads the model when the hash changes without a page reload', async ({ page }) => {
        await gotoApp(page);
        await waitForHashContaining(page, '#p=');
        const before = await currentHash(page);

        await applyPreset(page, 'Detailed');
        const detailedHash = await waitForHashChange(page, before);

        await page.evaluate(() => {
            globalThis.location.hash = '';
        });
        // A hash change triggers a full model load + re-render, gated on font loading — allow for
        // that under load rather than the default assertion budget.
        await expect(page.locator('.phase-label')).toHaveCount(4, { timeout: RENDER_TIMEOUT_MS });
        // Let the sync for the default model land, so it cannot be written on top of the hash this
        // test is about to set.
        await waitForHashContaining(page, '#p=');

        await page.evaluate((value) => {
            globalThis.location.hash = value;
        }, detailedHash);
        await expect(page.locator('.phase-label')).toHaveCount(6, { timeout: RENDER_TIMEOUT_MS });
    });

    test('applies a shared style from #s=', async ({ page }) => {
        await gotoApp(page, { hash: '#s=toon' });
        await expect(page.locator('html')).toHaveAttribute('data-style', 'toon');
        await expect(page.locator('#btn-style')).toContainText('Cartoon');
    });
});

test.describe('RISK-app-slr-41 sharing via URL', () => {
    test('tracks the model in the URL as it is edited', async ({ page }) => {
        await gotoApp(page);
        // Capture the boot write's hash first: waiting on `#p=` alone is satisfied by that write,
        // so the edit's own (debounced, async) write would never have to land for the case to pass.
        const bootHash = await settledHash(page);

        await applyPreset(page, 'Empty');
        const postEditHash = await waitForHashChange(page, bootHash);

        // The model travels deflated, so even this small model stays a short hash.
        expect(postEditHash.startsWith('#p=')).toBe(true);
        expect(postEditHash.length).toBeLessThan(1500);

        // Reload what the edit wrote: the Empty preset must come back, not the boot Schematic one.
        // A same-document navigation would keep the live model, so this is the observable the
        // risk's `Red if` names — the URL carries the edited model, not the boot model.
        await gotoApp(page, { hash: postEditHash });
        await expect(page.locator('.phase-label')).toHaveCount(2);
        await expect(page.locator('text[data-phase-index="0"]')).toHaveText('Phase 1');
        await expect(page.locator('#warning')).toBeHidden();
    });

    test('copy link confirms the copy', async ({ page }) => {
        await gotoApp(page);
        await applyPreset(page, 'Detailed');

        await openHeaderMenu(page, 'btn-share');
        await page.locator('#btn-copy-link').click();

        await expect(page.locator('#btn-copy-link')).toHaveText('Copied!');
    });

    test('reports a failed copy when the URL write rejects', async ({ page }) => {
        await gotoApp(page);

        // Rate-limit the history API *before* the edit, so the write this test depends on is still
        // pending when the copy flushes it. Installing the stub after the preset let the debounce
        // land first under load, and the copy then had nothing to reject.
        await page.evaluate(() => {
            history.replaceState = () => {
                throw new Error('simulated history rate limit');
            };
        });
        await applyPreset(page, 'Detailed');

        // Copying flushes that pending URL write. The button used to give no feedback at all — a
        // failed copy looked identical to one still in progress. See `agent_memory/tests.md`
        // ("A failed copy must look failed").
        await openHeaderMenu(page, 'btn-share');
        await page.locator('#btn-copy-link').click();

        await expect(page.locator('#btn-copy-link')).toHaveText('Copy failed');
    });

    test('copy link reproduces the current model', async ({ page, browserName }) => {
        // Capture what the app writes, so this check works where clipboard *read* cannot be granted.
        const readClipboardWrites = await spyOnClipboardWrites(page);

        await gotoApp(page);
        await applyPreset(page, 'Detailed');
        // What the copy must reproduce: the URL once the preset's own write has landed. Waiting for
        // `#p=` alone can be satisfied by the boot write, while the edit's write is still pending.
        const expected = await waitForHashContaining(page, '#p=');

        await openHeaderMenu(page, 'btn-share');
        await page.locator('#btn-copy-link').click();
        await expect(page.locator('#btn-copy-link')).toHaveText('Copied!');

        // Chromium can read the real clipboard back; Firefox cannot be granted `clipboard-read`, so
        // there it is what the app handed to the clipboard API.
        let copied: string;
        if (browserName === 'chromium') {
            copied = await page.evaluate(async () => {
                const text = await navigator.clipboard.readText();
                return text;
            });
        } else {
            const writes = await readClipboardWrites();
            [copied] = writes;
        }

        expect(copied, 'copy link wrote nothing to the clipboard').toBeDefined();
        expect(copied.endsWith(expected), `copied ${copied}, expected ${expected}`).toBe(true);

        await gotoApp(page, { hash: new URL(copied).hash });
        await expect(page.locator('.phase-label')).toHaveCount(6);
        await expect(page.locator('text[data-phase-index="0"]')).toHaveText('Plan');
    });
});
