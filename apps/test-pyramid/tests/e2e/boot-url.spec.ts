/**
 * RISK-app-pyr-04 — boot, default pyramid and URL restore.
 */
import { expect, test } from '@playwright/test';

import {
    RENDER_TIMEOUT_MS,
    applyPreset,
    currentHash,
    gotoApp,
    holdNextEncode,
    layerFills,
    layerLabels,
    waitForHashChange,
    waitForHashContaining,
} from './helpers';

const INVALID_HASH_MESSAGE =
    'The pyramid data in the URL is invalid or from an incompatible version. The default pyramid was loaded instead.';

/**
 * How long the next URL write's encode is held open, so `data-url-state=pending` is observable long
 * enough to start a wait inside it. The debounce alone (~250 ms) is a race; `holdNextEncode` holds
 * the async encode open, the same lever the boot-url proof in `shift-left-right` uses.
 */
const PENDING_WRITE_DELAY_MS = 2000;

const DEFAULT_LAYERS = [
    'Multi-application',
    'Single application',
    'Part of application',
    'Unit',
    'Line of code',
];

test.describe('RISK-app-pyr-04 boot, default pyramid and URL restore', () => {
    test('opens the Better pyramid with no hash', async ({ page }) => {
        await gotoApp(page);

        await expect(page.locator('#warning')).toBeHidden();
        await expect(layerFills(page)).toHaveCount(5);
        await expect(layerLabels(page)).toHaveText(DEFAULT_LAYERS);
        await expect(page.locator('#pyramid-container [data-edit-field="title"]')).toContainText(
            'A Better Test Pyramid'
        );
    });

    test('waits for the action write when started before it', async ({ page }) => {
        await gotoApp(page);
        await waitForHashContaining(page, '#p=');
        const before = await currentHash(page);

        // Start the wait while the page is current and still holds `before`, so its first poll reaches
        // the `hash === previous` guard; only that guard keeps it from returning the old hash before
        // the action's write lands.
        const pending = waitForHashChange(page, before);
        await applyPreset(page, 'Original trophy');
        const next = await pending;

        expect(next).not.toBe(before);

        await gotoApp(page, { hash: next });

        await expect(page.locator('#warning')).toBeHidden();
        await expect(layerFills(page)).toHaveCount(4);
        await expect(layerLabels(page)).toHaveText(['End-to-end', 'Integration', 'Unit', 'Static']);
        await expect(page.locator('#pyramid-container [data-edit-field="title"]')).toContainText(
            'The Original Test Trophy'
        );
    });

    test('waits for a pending write before returning an already-changed hash', async ({ page }) => {
        await gotoApp(page);
        await waitForHashContaining(page, '#p=');
        const boot = await currentHash(page);

        // Land one write first, so the hash already differs from `boot` while the next write is
        // pending: only the `isUrlCurrent` half of `waitForHashChange` keeps it from returning that
        // landed hash. The covered-half case starts while `current` with `hash === previous`, so it
        // exercises the other guard only.
        await applyPreset(page, 'Original trophy');
        const landed = await waitForHashChange(page, boot);
        expect(landed).not.toBe(boot);

        // Hold the next write's async encode open so the pending window is long enough to observe:
        // `holdNextEncode` (RISK-pkg-e2e-12) delays the first `Response.arrayBuffer` after this point
        // — the `CompressionStream` encode inside `encodeHashPayload`. `write` does not await
        // `replaceState`, so delaying that proves nothing (agent_memory/tests.md, "A gotoApp URL-wait
        // proof delays the encode, not replaceState").
        await holdNextEncode(page, { delayMs: PENDING_WRITE_DELAY_MS });

        await applyPreset(page, 'Original honeycomb');
        await expect(page.locator('html')).toHaveAttribute('data-url-state', 'pending');
        // The hash on the page while pending is the previously landed one, not the pending write's.
        expect(await currentHash(page)).toBe(landed);

        // `boot` is deliberately older than the hash on the page, so `hash !== previous` is already
        // satisfied during `pending`; the helper must still wait for the app to report `current`.
        const next = await waitForHashChange(page, boot);

        expect(next).not.toBe(landed);
        await expect(page.locator('html')).toHaveAttribute('data-url-state', 'current');
        expect(next).toBe(await currentHash(page));
    });

    test('shows the banner and the default pyramid for an invalid hash', async ({ page }) => {
        await gotoApp(page, { hash: '#p=this-is-not-a-valid-payload' });

        await expect(page.locator('#warning')).toBeVisible();
        await expect(page.locator('#warning')).toHaveText(INVALID_HASH_MESSAGE);
        // Never a partially applied model: the default one is loaded instead.
        await expect(layerFills(page)).toHaveCount(5);
        await expect(layerLabels(page)).toHaveText(DEFAULT_LAYERS);
    });

    test('shows no banner when only a style is shared', async ({ page }) => {
        await gotoApp(page, { hash: '#s=toon' });

        await expect(page.locator('#warning')).toBeHidden();
        await expect(page.locator('html')).toHaveAttribute('data-style', 'toon');
    });

    test('reloads the model when the hash changes, without a page reload', async ({ page }) => {
        await gotoApp(page);
        await waitForHashContaining(page, '#p=');
        const before = await currentHash(page);

        await applyPreset(page, 'Original trophy');
        const trophyHash = await waitForHashChange(page, before);

        // A page-local marker proves the second load is not a navigation.
        await page.evaluate(() => {
            Object.defineProperty(globalThis, '__noReload', { value: true, configurable: true });
        });

        await page.evaluate(() => {
            globalThis.location.hash = '';
        });
        await expect(layerFills(page)).toHaveCount(5, { timeout: RENDER_TIMEOUT_MS });
        await waitForHashContaining(page, '#p=');

        await page.evaluate((hash) => {
            globalThis.location.hash = hash;
        }, trophyHash);
        await expect(layerLabels(page)).toHaveText(
            ['End-to-end', 'Integration', 'Unit', 'Static'],
            { timeout: RENDER_TIMEOUT_MS }
        );

        expect(
            await page.evaluate(() => {
                const noReload: unknown = Reflect.get(globalThis, '__noReload');
                return noReload === true;
            })
        ).toBe(true);
    });
});
