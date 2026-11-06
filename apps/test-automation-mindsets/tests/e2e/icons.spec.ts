/**
REQ-app-tam-20 — every region label carries a drawn icon, and an unknown icon name falls back to a
dot instead of throwing, so a model may carry a mindset this build has never seen.
*/
import { expect, test } from '@playwright/test';
import { encodeHashPayload } from '@repo/builder';

import { createDefaultModel } from '../../src/model';
import { gotoApp, sheet } from './helpers';

test('REQ-app-tam-20 every region label carries a drawn icon', async ({ page }) => {
    await gotoApp(page);
    const icons = sheet(page).locator('g[aria-hidden="true"]');

    // One per region; the avoid hatch is off by default, so its label icons are not drawn.
    await expect(icons).toHaveCount(5);
    const drawn = await icons.evaluateAll((groups) => groups.map((group) => group.children.length));
    expect(drawn.every((count) => count >= 2)).toBe(true);
});

test('REQ-app-tam-20 an unknown icon name draws a dot', async ({ page }) => {
    const base = createDefaultModel();
    // `icon` is app data, not an author field, so the test rebuilds the list instead of editing it.
    const model = {
        ...base,
        regions: base.regions.map((region, index) =>
            index === 0 ? { ...region, icon: 'not-a-real-icon' } : region
        ),
    };
    const encoded = await encodeHashPayload(model);

    await page.goto(`/#p=${encoded}`);
    await expect(sheet(page).locator('[data-region="first-steps"]')).toBeVisible();

    // The fallback is a single circle, and the rest of the sheet still paints.
    await expect(
        sheet(page).locator('g[aria-hidden="true"]').first().locator('circle')
    ).toHaveCount(1);
    await expect(sheet(page).locator('[data-region]')).toHaveCount(5);
});
