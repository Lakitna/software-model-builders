/**
RISK-app-tam-41 — the app boots and renders the sheet: the regions, the vector icons and the title.
RISK-app-tam-35 — a six-region model is drawn as six regions, labels and paint defs.
*/
import { expect, test } from '@playwright/test';
import { encodeHashPayload } from '@repo/builder';

import { cloneModel, createDefaultModel } from '../../src/model';
import { SIXTH_MINDSET } from '../fixtures/six-region';
import { gotoApp, sheet } from './helpers';

test('RISK-app-tam-41 boots and renders the sheet', async ({ page }) => {
    await gotoApp(page);
    await expect(sheet(page).locator('[data-edit-field="title"]')).toHaveText(
        'Test automation mindsets'
    );
    await expect(sheet(page).locator('[data-region]')).toHaveCount(5);
    // The hatch is off by default, so a fresh sheet shows the mindsets alone (`RISK-app-tam-41`).
    await expect(sheet(page).locator('[data-avoid]')).toHaveCount(0);
    await page.getByLabel('Show avoid zones').check();
    await expect(sheet(page).locator('[data-avoid]')).toHaveCount(3);
    // Every icon is a drawn path; nothing on the sheet is an emoji character.
    await expect(sheet(page).locator('g[aria-hidden="true"] path').first()).toBeVisible();
    await expect(sheet(page)).not.toContainText('🚫');
});

test('RISK-app-tam-35 a six-region model draws six regions, labels and paint defs', async ({
    page,
}) => {
    const model = cloneModel(createDefaultModel());
    model.regions = [SIXTH_MINDSET, ...model.regions];
    const encoded = await encodeHashPayload(model);

    // Draftsman draws a pattern per region; classic is solid and emits no defs to count.
    await gotoApp(page, { hash: `#p=${encoded}&s=draftsman` });

    await expect(sheet(page).locator('[data-region]')).toHaveCount(6);
    await expect(sheet(page).locator('[data-region="sixth-mindset"]')).toBeVisible();
    await expect(sheet(page).locator('[data-region-label]')).toHaveCount(6);
    await expect(sheet(page).locator('defs pattern[id^="tam-pat-"]')).toHaveCount(6);
});
