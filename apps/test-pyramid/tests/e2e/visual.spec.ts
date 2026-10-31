/**
 * REQ-app-pyr-06 — visual regression baseline.
 *
 * Characterization only: these snapshots describe today's build, not a statement of desired
 * behaviour. Re-seed them deliberately (`npm run test:e2e:update`) in a commit whose message says
 * the visual change is intentional — never as part of a refactor step.
 *
 * ONE TEST PER STYLE, with both themes inside it: the theme toggle only swaps CSS custom properties
 * and re-renders, so a second boot per theme bought nothing but a page load. Each style still gets
 * its own test — and its own baseline files — so a red names the style that moved.
 *
 * The snapshots live per engine:
 * `__screenshots__/chromium|firefox/visual.spec.ts/`. Chromium and Firefox rasterise text and shape
 * edges differently, so each engine is compared with its own committed baseline — and the last test
 * here pins that the two engines stay close to each other, which is the claim those two sets of
 * baselines make together. It is file-to-file work with a single page, so it runs ONCE (Chromium).
 */
import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

import { STORAGE_KEYS, gotoApp } from './helpers';

const STYLES = [
    'classic',
    'draftsman',
    'contrast',
    'toon',
    'de-stijl',
    'unicorn',
    'bartosz',
] as const;

const CANVAS = '#pyramid-container svg';

const THEMES = ['light', 'dark'] as const;
const MAX_CROSS_BROWSER_DIFF_RATIO = 0.03;
const PIXEL_CHANNEL_THRESHOLD = 24;

for (const id of STYLES) {
    test(`style ${id} in light and dark`, async ({ page }) => {
        await gotoApp(page, { hash: `#s=${id}`, storage: { [STORAGE_KEYS.theme]: 'light' } });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        await expect(page.locator(CANVAS)).toHaveScreenshot(`style-${id}-light.png`);

        await page.locator('#btn-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(page.locator(CANVAS)).toHaveScreenshot(`style-${id}-dark.png`);
    });
}

const SCREENSHOT_NAMES = STYLES.flatMap((id) => THEMES.map((theme) => `style-${id}-${theme}.png`));

/**
Where one engine's committed baseline for `name` lives.
*/
function screenshotUrl(project: string, name: string): URL {
    return new URL(`__screenshots__/${project}/visual.spec.ts/${name}`, import.meta.url);
}

/**
Every baseline of one engine as base64, so the page can decode them.
*/
async function readBaselines(project: string): Promise<string[]> {
    return Promise.all(
        SCREENSHOT_NAMES.map(async (name) => {
            const file = await readFile(screenshotUrl(project, name));
            return file.toString('base64');
        })
    );
}

test.describe('REQ-app-pyr-06 / REQ-09 cross-browser visual comparison', () => {
    test('chromium and firefox agree on every baseline', async ({ browserName, page }) => {
        // One page, one boot: this is file-to-file work, and it runs once rather than per engine.
        test.skip(browserName !== 'chromium', 'Cross-browser comparisons run once, in Chromium.');

        const results = await page.evaluate(
            async ({ names, chromiumImages, firefoxImages, channelThreshold }) => {
                // eslint-disable-next-line unicorn/consistent-function-scoping -- page.evaluate is serialised, so this helper cannot live outside the callback.
                const loadImage = async (source: string): Promise<ImageData> => {
                    const image = document.createElement('img');
                    image.src = `data:image/png;base64,${source}`;
                    await image.decode();
                    const canvas = document.createElement('canvas');
                    canvas.width = image.width;
                    canvas.height = image.height;
                    const context = canvas.getContext('2d');
                    if (context === null) {
                        throw new Error('Canvas 2D context is unavailable.');
                    }
                    context.drawImage(image, 0, 0);
                    return context.getImageData(0, 0, canvas.width, canvas.height);
                };

                const compared: {
                    name: string;
                    dimensionsMatch: boolean;
                    ratio: number;
                }[] = [];
                for (const [index, name] of names.entries()) {
                    const chromium = await loadImage(chromiumImages[index]);
                    const firefox = await loadImage(firefoxImages[index]);
                    if (chromium.width !== firefox.width || chromium.height !== firefox.height) {
                        compared.push({ name, dimensionsMatch: false, ratio: 1 });
                        continue;
                    }
                    let differentPixels = 0;
                    for (let offset = 0; offset < chromium.data.length; offset += 4) {
                        const isDifferent = [0, 1, 2].some(
                            (channel) =>
                                Math.abs(
                                    chromium.data[offset + channel] - firefox.data[offset + channel]
                                ) > channelThreshold
                        );
                        if (isDifferent) {
                            differentPixels += 1;
                        }
                    }
                    compared.push({
                        name,
                        dimensionsMatch: true,
                        ratio: differentPixels / (chromium.width * chromium.height),
                    });
                }
                return compared;
            },
            {
                names: SCREENSHOT_NAMES,
                chromiumImages: await readBaselines('chromium'),
                firefoxImages: await readBaselines('firefox'),
                channelThreshold: PIXEL_CHANNEL_THRESHOLD,
            }
        );

        for (const result of results) {
            expect.soft(result.dimensionsMatch, `${result.name}: dimensions must match`).toBe(true);
            expect
                .soft(
                    result.ratio,
                    `${result.name}: ${(result.ratio * 100).toFixed(2)}% of pixels differ by more than ${String(PIXEL_CHANNEL_THRESHOLD)} per channel`
                )
                .toBeLessThanOrEqual(MAX_CROSS_BROWSER_DIFF_RATIO);
        }
    });
});
