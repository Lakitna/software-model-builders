/**
RISK-app-tam-41 — the app boots and renders the sheet: the regions, the vector icons and the title.
RISK-app-tam-05 — the share link round-trips what the author wrote.
RISK-app-tam-42 — both exports download the sheet that is on screen.
RISK-app-tam-35 — a six-region model is drawn as six regions, labels and paint defs.
*/
import { expect, test } from '@playwright/test';
import { encodeHashPayload } from '@repo/builder';
import { RENDER_TIMEOUT_MS, settledHash, spyOnClipboardWrites } from '@repo/e2e-support';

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

test('RISK-app-tam-05 the share link round-trips the model', async ({ page }) => {
    // Firefox cannot grant `clipboard-read`; spying the write is the portable way to see the link.
    const readClipboard = await spyOnClipboardWrites(page);
    await gotoApp(page);

    // Type a title, so the round-trip carries something only the author could have written.
    await sheet(page).locator('[data-edit-field="title"]').click();
    const editor = page.locator('.inline-editor');
    await editor.fill('How we test, 2026');
    await editor.press('Enter');
    await expect(sheet(page).locator('[data-edit-field="title"]')).toHaveText('How we test, 2026');

    await page.locator('#btn-share').click();
    await page.locator('#btn-copy-link').click();
    await expect(page.locator('#btn-copy-link')).toHaveText('Copied!');

    const [link] = await readClipboard();
    expect(link).toContain('#p=');
    // The URL is written by a debounced, async encode, so read it once it has settled.
    expect(await settledHash(page)).toContain('#p=');

    await page.reload();
    await expect(sheet(page).locator('[data-edit-field="title"]')).toHaveText('How we test, 2026');
});

test('RISK-app-tam-42 both exports download the sheet', async ({ page }) => {
    await gotoApp(page);

    for (const kind of ['png', 'svg'] as const) {
        // The export triggers live inside the share disclosure; opening it is part of the contract.
        await page.locator('#btn-share').click();
        await page.locator(`#btn-export-${kind}`).click();
        await expect(page.locator(`#${kind}-dialog`)).toBeVisible();
        // The preview is rendered from a real sheet, so a broken exporter shows up here.
        await expect(page.locator(`#${kind}-preview-img`)).toBeVisible({
            timeout: RENDER_TIMEOUT_MS,
        });

        const download = page.waitForEvent('download');
        await page.locator(`#${kind}-download`).click();
        const file = await download;
        expect(file.suggestedFilename()).toMatch(new RegExp(String.raw`\.${kind}$`, 'u'));
    }
});
