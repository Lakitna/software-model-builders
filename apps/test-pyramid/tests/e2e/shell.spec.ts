/**
 * RISK-app-pyr-54 — the shared shell frame is applied.
 *
 * The page frame, not the canvas: the canvas baseline cannot see the shell around it, so this
 * proves the shared chrome is applied. The check itself lives in `@repo/e2e-support`
 * (`describeShellFrame`), shared by every builder.
 */
import { expect, test } from '@playwright/test';
import { describeShellFrame } from '@repo/e2e-support';

import { gotoApp } from './helpers';

describeShellFrame({ gotoApp });

/**
 * RISK-app-pyr-55 — one fixed canvas column width per app.
 *
 * The card hugs the drawing: a 1100 px sheet plus 12 px padding and a 1 px border each side. A
 * window narrower than the column scrolls instead of shrinking the sheet (`RISK-app-pyr-42`).
 */
test('RISK-app-pyr-55 the canvas column matches the drawing width', async ({ page }) => {
    await gotoApp(page);
    const maxWidth = await page
        .locator('.canvas-column')
        .evaluate((element) => getComputedStyle(element).maxWidth);
    expect(maxWidth).toBe('1126px');
});
