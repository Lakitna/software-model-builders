/**
 * Reserving the export dialog's preview strip before the preview exists.
 *
 * The preview only arrives after an async (and debounced) render. Until then the strip sits at its
 * CSS minimum, so the arrival grows the dialog — and because a modal is vertically centred, every
 * control below the strip moves down. A click aimed at Cancel or Download in that window lands on
 * the dialog's backdrop instead, which `closeOnBackdrop` treats as "dismiss": the export is lost
 * with no message. This was a real, reproduced failure in the graph builder.
 *
 * Reserving the finished height keeps the layout fixed from the first frame, so nothing under the
 * pointer ever moves. The arithmetic has to match the stylesheet exactly — the strip's minimum
 * height and the image's caps are CSS, so they arrive as `metrics` rather than being guessed here.
 */

import type { PixelSize } from './png-size';
import type { ExportFormat } from './sheet-export';

/**
The strip's CSS geometry: the height it never goes below, the vertical space its padding/borders add
around the image, and the caps the preview image is drawn within.
*/
export interface PreviewStripMetrics {
    readonly minHeight: number;
    /**
    Vertical padding plus borders, i.e. everything in the strip's height that is not image.
    */
    readonly chrome: number;
    readonly maxWidth: number;
    readonly maxHeight: number;
}

/**
The canonical geometry of the shared `.modal-preview` rule (`packages/styles/src/chrome/base.css`):
a 150px floor, 14px padding on every side, a 1px bottom border, and a preview capped at 320 × 240.

Every builder draws that one dialog, so the numbers are shared — an app passes `strip` only to
override them. `preview-strip-stylesheet.test.ts` derives these values from the stylesheet, so the
constant cannot drift from the CSS it describes.
*/
export const PREVIEW_STRIP = {
    minHeight: 150,
    chrome: 14 * 2 + 1,
    maxWidth: 320,
    maxHeight: 240,
} as const satisfies PreviewStripMetrics;

/**
Height of a rasterized preview as displayed: the image is drawn at the sheet's aspect ratio, fitted
into `maxWidth`, then capped at `maxHeight`.
*/ export function rasterPreviewHeight(sheet: PixelSize, metrics: PreviewStripMetrics): number {
    const scale = Math.min(1, metrics.maxWidth / sheet.width);
    return Math.min(Math.round(sheet.height * scale), metrics.maxHeight);
}

/**
Height of a vector (SVG) preview as displayed: its intrinsic size is the sheet, fitted into the
`maxWidth` × `maxHeight` box by CSS.
*/
export function vectorPreviewHeight(sheet: PixelSize, metrics: PreviewStripMetrics): number {
    const scale = Math.min(1, metrics.maxWidth / sheet.width, metrics.maxHeight / sheet.height);
    return sheet.height * scale;
}

/**
Give `strip` the height its preview will need, keeping the CSS minimum as a floor.
*/
export function reservePreviewHeight(
    strip: HTMLElement,
    sheet: PixelSize,
    format: ExportFormat,
    metrics: PreviewStripMetrics
): void {
    const imageHeight =
        format === 'png'
            ? rasterPreviewHeight(sheet, metrics)
            : vectorPreviewHeight(sheet, metrics);
    const height = Math.max(metrics.minHeight, imageHeight + metrics.chrome);
    strip.style.minHeight = `${String(height)}px`;
}
