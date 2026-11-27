/**
 * PNG export sizing, shared by every builder's export dialogs.
 *
 * Two questions, one answer each: which rasterization scale turns a sheet into a requested pixel
 * width, and what pixel size that scale actually produces. They belong together because the dialog's
 * size hint has to match the file `rasterizeSheet` produces — that function rounds each axis, so a
 * hint computed from the request rather than from the scale can promise a size the download does
 * not deliver once the scale is capped.
 */

import type { PngSheet } from './export';

/**
Scale bounds. Below 0.1 the sheet is illegible; above 10 the raster costs far more memory than any
use of it warrants, and the file is still scaled from the vector sheet.
*/
export const PNG_MIN_SCALE = 0.1;
export const PNG_MAX_SCALE = 10;

export interface PixelSize {
    readonly width: number;
    readonly height: number;
}

/**
The scale that makes a `sheetWidth`-wide sheet come out `targetWidth` pixels wide, capped to the
range a raster can usefully take.
*/
export function pngScaleForWidth(sheetWidth: number, targetWidth: number): number {
    const scale = Math.min(PNG_MAX_SCALE, Math.max(PNG_MIN_SCALE, targetWidth / sheetWidth));
    // A sheet with no width cannot be scaled to anything: 1 leaves the caller's size unchanged
    // rather than producing NaN or Infinity.
    return sheetWidth > 0 ? scale : 1;
}

/**
The pixel size the browser will produce for this sheet at this requested width. Mirrors
`rasterizeSheet` exactly: scale first, then round each axis independently.
*/
export function pngExportSize(
    sheet: Pick<PngSheet, 'width' | 'height'>,
    targetWidth: number
): PixelSize {
    const scale = pngScaleForWidth(sheet.width, targetWidth);
    return {
        width: Math.round(sheet.width * scale),
        height: Math.round(sheet.height * scale),
    };
}
