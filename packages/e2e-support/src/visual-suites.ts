/**
 * The style-baseline loop every builder shares.
 *
 * Each builder screenshots every style in both themes from one boot: the theme toggle only swaps CSS
 * custom properties and re-renders, so a second boot per theme bought nothing. The caller supplies
 * only the ids; the title is derived here, and the snapshot names are `style-<id>-<theme>.png` —
 * `snapshotPathTemplate` keys the folder on the test title but the file on the explicit name passed
 * to `toHaveScreenshot`, so a title may change without moving a single baseline file.
 */

import { expect, test, type Page } from '@playwright/test';

import type { GotoOptions } from './boot';
import { waitForSettled } from './boot';
import { STORAGE_KEYS } from './keys';

export interface StyleBaseline {
    /**
    Public style id (`#s=`), also the snapshot's file-name stem.
    */
    readonly id: string;
}

export interface StyleBaselinesConfig {
    readonly gotoApp: (page: Page, options: GotoOptions) => Promise<void>;
    /**
    The canvas selector the baselines compare.
    */
    readonly canvas: string;
    readonly styles: readonly StyleBaseline[];
}

/**
Screenshot the canvas once it has provably settled.

`waitForSettled` is what keeps this out of Playwright's own element-stability budget: a screenshot
whose target is still moving spends that budget waiting and then reports "waiting for element to be
stable", which says nothing about why. Settling first turns the same accident into either a normal
comparison or a named `waitForSettled` timeout.
*/
async function expectBaseline(page: Page, canvas: string, name: string): Promise<void> {
    await waitForSettled(page, canvas);
    await expect(page.locator(canvas)).toHaveScreenshot(name);
}

export function describeStyleBaselines(config: StyleBaselinesConfig): void {
    for (const style of config.styles) {
        test(`style ${style.id} in light and dark`, async ({ page }) => {
            await config.gotoApp(page, {
                storage: { [STORAGE_KEYS.style]: style.id, [STORAGE_KEYS.theme]: 'light' },
            });
            await expect(page.locator('html')).toHaveAttribute('data-style', style.id);
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
            await expectBaseline(page, config.canvas, `style-${style.id}-light.png`);

            await page.locator('#btn-theme').click();
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
            await expectBaseline(page, config.canvas, `style-${style.id}-dark.png`);
        });
    }
}
