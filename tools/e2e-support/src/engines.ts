/**
The cross-engine baseline comparison: do Chromium's and Firefox's committed screenshots agree?

Each engine rasterises text and shapes its own way, so every spec keeps a full baseline set per
engine. That is only meaningful if the two sets describe the same picture — this is the claim they
make together, checked once, file to file, in a single page. It reads the committed PNGs from disk,
so it needs a page (to decode with a canvas) but no app and no boot.
*/

import { type Page, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

/**
A channel counts as moved when its value changes by more than this.
*/
export const DEFAULT_CHANNEL_THRESHOLD = 24;

/**
One screenshot name's verdict: whether the two engines agree on the size, and how much of the image
moved.
*/
export interface EngineComparison {
    readonly name: string;
    readonly dimensionsMatch: boolean;
    /**
    Fraction of pixels with at least one channel off by more than the threshold.
    */
    readonly ratio: number;
}

export interface CrossEngineComparison {
    /**
    The spec's own baseline root: `new URL('__screenshots__/', import.meta.url)`. Playwright writes
    one folder per engine underneath it.
    */
    readonly baselineDirectory: URL;
    /**
    The spec's own folder name inside it — Playwright's `{testFileName}`, i.e. the spec's file name.
    */
    readonly testFile: string;
    /**
    Every committed baseline the spec produced, by file name.
    */
    readonly names: readonly string[];
    /**
    A channel counts as moved when its value changes by more than this. Default 24.
    */
    readonly channelThreshold?: number;
}

/**
Decode both engines' committed baselines in ONE page and report, per image, how far they drifted.

Returns data rather than asserting: the calling spec owns the thresholds and the failure message, so
a red still names the app's own screenshot.
*/
export async function compareEngines(
    page: Page,
    comparison: CrossEngineComparison
): Promise<readonly EngineComparison[]> {
    const {
        baselineDirectory,
        testFile,
        names,
        channelThreshold = DEFAULT_CHANNEL_THRESHOLD,
    } = comparison;

    const readEngine = async (engine: string): Promise<string[]> => {
        const images = await Promise.all(
            names.map(async (name) => {
                const file = await readFile(
                    new URL(`${engine}/${testFile}/${name}`, baselineDirectory)
                );
                return file.toString('base64');
            })
        );
        return images;
    };

    return page.evaluate(
        async ({ baselineNames, chromiumImages, firefoxImages, threshold }) => {
            // oxlint-disable-next-line unicorn/consistent-function-scoping -- page.evaluate is serialised, so this helper cannot live outside the callback.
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
            for (const [index, name] of baselineNames.entries()) {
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
                            ) > threshold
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
            baselineNames: names,
            chromiumImages: await readEngine('chromium'),
            firefoxImages: await readEngine('firefox'),
            threshold: channelThreshold,
        }
    );
}

export interface EngineAgreementOptions extends CrossEngineComparison {
    /**
    The largest share of pixels that may differ before the spec fails. Per app: a steady-state
    rendering drifts less than one with jitter or sparkles.
    */
    readonly maxDiffRatio: number;
}

/**
Assert that the two engines' baselines agree, soft-asserting per image so one run reports every
image that drifted rather than the first.

The message names the image, which is what makes a red actionable: it points at the app's own
screenshot, not at this helper.
*/
export async function expectEnginesAgree(
    page: Page,
    options: EngineAgreementOptions
): Promise<void> {
    const threshold = options.channelThreshold ?? DEFAULT_CHANNEL_THRESHOLD;
    const results = await compareEngines(page, options);

    for (const result of results) {
        expect.soft(result.dimensionsMatch, `${result.name}: dimensions must match`).toBe(true);
        expect
            .soft(
                result.ratio,
                `${result.name}: ${(result.ratio * 100).toFixed(2)}% of pixels differ by more than ${String(threshold)} per channel`
            )
            .toBeLessThanOrEqual(options.maxDiffRatio);
    }
}
