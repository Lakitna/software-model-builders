/**
 * RISK-app-pyr-04 — boot, default pyramid and URL restore, plus RISK-app-pyr-57's URL tracking.
 */
import { expect, test } from '@playwright/test';

import {
    RENDER_TIMEOUT_MS,
    applyPreset,
    currentHash,
    gotoApp,
    layerFills,
    layerLabels,
    selectLayer,
    waitForHashChange,
    waitForHashContaining,
} from './helpers';

const INVALID_HASH_MESSAGE =
    'The pyramid data in the URL is invalid or from an incompatible version. The default pyramid was loaded instead.';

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

    test('restores a shared model from #p= exactly', async ({ page }) => {
        await gotoApp(page);
        // Let the first write land so the captured value cannot be that one.
        await waitForHashContaining(page, '#p=');
        const before = await currentHash(page);

        await applyPreset(page, 'Original trophy');
        const shared = await waitForHashChange(page, before);

        await gotoApp(page, { hash: shared });

        await expect(page.locator('#warning')).toBeHidden();
        await expect(layerFills(page)).toHaveCount(4);
        await expect(layerLabels(page)).toHaveText(['End-to-end', 'Integration', 'Unit', 'Static']);
        // The whole model comes back, not only the labels: title, descriptor, a phrase from the
        // top layer's notes and the last layer's non-default edge widths. The fill overrides stay
        // in the unit case — Classic paints the stored `color`, so `colorCustom` is invisible here.
        await expect(page.locator('#pyramid-container [data-edit-field="title"]')).toContainText(
            'The Original Test Trophy'
        );
        await expect(
            page.locator('#pyramid-container [data-edit-field="descriptor"]')
        ).toContainText('Kent C. Dodds');
        await expect(page.locator('#pyramid-container')).toContainText('A helper robot');

        await selectLayer(page, 3);
        await expect(page.locator('input[data-width-edge="3"]')).toHaveValue('25');
        await expect(page.locator('input[data-width-edge="4"]')).toHaveValue('50');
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

test.describe('RISK-app-pyr-57 URL tracking', () => {
    test('keeps the model in the URL as it is edited', async ({ page }) => {
        await gotoApp(page);

        const hash = await waitForHashContaining(page, '#p=');

        expect(hash.startsWith('#p=')).toBe(true);
        // The payload is base64url JSON, never a partially written hash.
        expect(hash).toMatch(/^#p=[A-Za-z0-9_-]+/u);
    });
});
