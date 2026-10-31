/**
 * Shared setup for the GUI suite.
 *
 * `gotoApp` comes from `@repo/e2e-support`, which settles the URL handshake (`<html
 * data-url-state>`) so no test starts or ends mid-write. What is this app's own is the one thing
 * that differs: what "the model has been painted" means.
 */
import { type Locator, type Page, expect } from '@playwright/test';
import { RENDER_TIMEOUT_MS, createGotoApp } from '@repo/e2e-support';

/**
The sheet the renderer paints into the shell's canvas.
*/
export function sheet(page: Page): Locator {
    return page.locator('#test-automation-mindsets-container svg');
}

/**
"The model has been painted": the sheet exists and carries at least one text run. Uses
`RENDER_TIMEOUT_MS` like every other boot-class wait — at the 5 s assertion default a slow first
paint surfaces as a geometry error instead of what it is.
*/
async function waitForReady(page: Page): Promise<void> {
    await expect(sheet(page).locator('text').first()).toBeVisible({
        timeout: RENDER_TIMEOUT_MS,
    });
}

export const gotoApp = createGotoApp(waitForReady);
