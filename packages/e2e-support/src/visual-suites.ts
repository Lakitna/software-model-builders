/**
 * The style-baseline loop every builder shares.
 *
 * Each builder screenshots every style in both themes from one boot: the theme toggle only swaps CSS
 * custom properties and re-renders, so a second boot per theme bought nothing. The titles and
 * snapshot names are the caller's — `snapshotPathTemplate` includes the test title, so a helper that
 * renamed them would move every baseline.
 */

import { expect, test, type Page } from '@playwright/test';

import type { GotoOptions } from './boot';
import { STORAGE_KEYS } from './keys';

export interface StyleBaseline {
    /**
    Public style id (`#s=`), also the snapshot's file-name stem.
    */
    readonly id: string;
    /**
    The test title. Keep it stable: it is part of the snapshot path.
    */
    readonly title: string;
}

export interface StyleBaselinesConfig {
    readonly gotoApp: (page: Page, options: GotoOptions) => Promise<void>;
    /**
    The canvas selector the baselines compare.
    */
    readonly canvas: string;
    readonly styles: readonly StyleBaseline[];
}

export function describeStyleBaselines(config: StyleBaselinesConfig): void {
    for (const style of config.styles) {
        test(style.title, async ({ page }) => {
            await config.gotoApp(page, {
                storage: { [STORAGE_KEYS.style]: style.id, [STORAGE_KEYS.theme]: 'light' },
            });
            await expect(page.locator('html')).toHaveAttribute('data-style', style.id);
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
            await expect(page.locator(config.canvas)).toHaveScreenshot(
                `style-${style.id}-light.png`
            );

            await page.locator('#btn-theme').click();
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
            await expect(page.locator(config.canvas)).toHaveScreenshot(
                `style-${style.id}-dark.png`
            );
        });
    }
}
