/**
 * Pins the preview-strip arithmetic that keeps an export dialog from reflowing.
 *
 * The numbers here are the ones the stylesheets actually render, so a change to either side without
 * the other shows up as a failing assertion rather than as a dialog that moves under the pointer
 * while its preview loads.
 */
import { describe, expect, it } from 'vitest';

import { rasterPreviewHeight, vectorPreviewHeight } from '../../src/index';

const METRICS = { minHeight: 150, chrome: 29, maxWidth: 320, maxHeight: 240 };

describe('REQ-pkg-ui-04 rasterPreviewHeight', () => {
    it('fits a wide sheet into maxWidth and scales the height with it', () => {
        // 1280 × 640 fitted into 320 wide is 160 high.
        expect(rasterPreviewHeight({ width: 1280, height: 640 }, METRICS)).toBe(160);
    });

    it('never upscales a sheet narrower than maxWidth', () => {
        expect(rasterPreviewHeight({ width: 160, height: 90 }, METRICS)).toBe(90);
    });

    it('caps a tall sheet at maxHeight', () => {
        expect(rasterPreviewHeight({ width: 320, height: 2000 }, METRICS)).toBe(240);
    });

    it('rounds the fitted height', () => {
        // 1000 × 333 → 0.32 → 106.56 → 107
        expect(rasterPreviewHeight({ width: 1000, height: 333 }, METRICS)).toBe(107);
    });
});

describe('REQ-pkg-ui-04 vectorPreviewHeight', () => {
    it('fits into the maxWidth × maxHeight box without upscaling', () => {
        // Limited by width: 1280 × 640 → 320 × 160
        expect(vectorPreviewHeight({ width: 1280, height: 640 }, METRICS)).toBe(160);
        // Limited by height: 320 × 2000 → 38.4 × 240
        expect(vectorPreviewHeight({ width: 320, height: 2000 }, METRICS)).toBe(240);
        // Already small: unchanged
        expect(vectorPreviewHeight({ width: 160, height: 90 }, METRICS)).toBe(90);
    });

    it('agrees with the raster fit when only the width binds', () => {
        const sheet = { width: 1280, height: 640 };
        expect(vectorPreviewHeight(sheet, METRICS)).toBe(rasterPreviewHeight(sheet, METRICS));
    });
});
