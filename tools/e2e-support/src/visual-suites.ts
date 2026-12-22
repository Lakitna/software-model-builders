/**
 * The style-baseline loop every builder shares.
 *
 * Each builder screenshots every style in both themes from one boot: the theme toggle only swaps CSS
 * custom properties and re-renders, so a second boot per theme bought nothing. The caller supplies
 * only the ids; the title is derived here, and the snapshot names are `style-<id>-<theme>.png` —
 * `snapshotPathTemplate` keys the folder on the test title but the file on the explicit name, so a
 * title may change without moving a single baseline file.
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

interface Box {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/**
The element's box in whole document pixels.

Playwright clips an element screenshot to `enclosingIntRect(box)`, so a subpixel box widens by up
to a pixel on the right and bottom; the capture below must resolve the same rectangle or a baseline
moves for a rounding reason, not a rendering one. Document coordinates (box + scroll) are what
`fullPage` clips against, which keeps the helper correct for a page the test has scrolled.
*/
function documentClip(box: Box, scroll: { readonly x: number; readonly y: number }): Box {
    const left = box.x + scroll.x;
    const top = box.y + scroll.y;
    const x = Math.floor(left + 1e-3);
    const y = Math.floor(top + 1e-3);
    return {
        x,
        y,
        width: Math.ceil(left + box.width - 1e-3) - x,
        height: Math.ceil(top + box.height - 1e-3) - y,
    };
}

/**
Screenshot `canvas` once it has provably settled and compare it with the baseline `name`.

The settle is `waitForSettled` (REQ-tool-e2e-support-09): fonts loaded, and the element's box identical for
three consecutive frames. That proof is the *only* stability proof a baseline gets, and the capture
is a plain page screenshot clipped to the element rather than `toHaveScreenshot`.

Why not `toHaveScreenshot`: it re-proves stability itself, inside Playwright's 5 s element-stability
budget — a second, weaker version of a wait that has already succeeded. Under the load a full GUI
tier creates (eight engines on one machine) Firefox stops answering the driver for seconds at a
time, which that budget cannot survive even though nothing on the page moved: the canvas box is
constant and the page still services frames. The failure it reports ("waiting for element to be
stable", or a locator that never resolves) names neither the cause nor the app. A direct capture
compares exactly the same pixels against the same committed file — the tolerance is the suite's
`expect.toMatchSnapshot.maxDiffPixels`, the snapshot path is the same `snapshotPathTemplate` — with
no second stability loop to lose.
*/
export async function expectSettledScreenshot(
    page: Page,
    canvas: string,
    name: string
): Promise<void> {
    await waitForSettled(page, canvas);
    const box = await page.locator(canvas).boundingBox();
    if (box === null) {
        throw new Error(`expectSettledScreenshot: '${canvas}' has no box (hidden?)`);
    }
    const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
    const actual = await page.screenshot({
        fullPage: true,
        clip: documentClip(box, scroll),
        animations: 'disabled',
    });
    expect(actual).toMatchSnapshot(name);
}

export function describeStyleBaselines(config: StyleBaselinesConfig): void {
    for (const style of config.styles) {
        test(`style ${style.id} in light and dark`, async ({ page }) => {
            await config.gotoApp(page, {
                storage: { [STORAGE_KEYS.style]: style.id, [STORAGE_KEYS.theme]: 'light' },
            });
            await expect(page.locator('html')).toHaveAttribute('data-style', style.id);
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
            await expectSettledScreenshot(page, config.canvas, `style-${style.id}-light.png`);

            await page.locator('#btn-theme').click();
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
            await expectSettledScreenshot(page, config.canvas, `style-${style.id}-dark.png`);
        });
    }
}
