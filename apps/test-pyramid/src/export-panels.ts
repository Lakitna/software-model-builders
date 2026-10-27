/**
 * The pyramid's two export panels. Everything shared — persisted settings, the PNG width field and
 * its size hint, the previews, the downloads — comes from `createSheetExportPanels`; what stays here
 * is the one thing this builder does differently: reserving the preview strip's height before the
 * modal opens.
 */

import { type SheetExportPanels, createSheetExportPanels, mustFind } from '@repo/ui';

import { exporter } from './export';
import type { PyramidModel } from './model';

// `.modal-preview` is a border-box strip: 14px padding all round plus a 1px bottom border, and its
// image is capped at 320 × 240. Keep these in sync with styles.css.
const PREVIEW_MAX_WIDTH = 320;
const PREVIEW_MAX_HEIGHT = 240;
const PREVIEW_MIN_STRIP_HEIGHT = 150;
const PREVIEW_STRIP_CHROME = 14 * 2 + 1;

/**
Displayed height of the rasterized PNG preview: the exporter fits the sheet into 320px wide, then
CSS caps the result at 240px high.
*/
function pngPreviewHeight(width: number, height: number): number {
    const rasterHeight = Math.round(height * Math.min(1, PREVIEW_MAX_WIDTH / width));
    return Math.min(rasterHeight, PREVIEW_MAX_HEIGHT);
}

/**
Displayed height of the SVG preview: its intrinsic size is the sheet, fitted into 320 × 240 by CSS.
*/
function svgPreviewHeight(width: number, height: number): number {
    const scale = Math.min(1, PREVIEW_MAX_WIDTH / width, PREVIEW_MAX_HEIGHT / height);
    return height * scale;
}

export interface ExportPanelsHost {
    /**
    The live model, read at render/export time.
    */
    model(): PyramidModel;
    warn(message: string): void;
}

export type ExportPanels = SheetExportPanels;

export function createExportPanels(host: ExportPanelsHost): ExportPanels {
    const pngPreviewStrip = mustFind('png-preview', HTMLElement);
    const svgPreviewStrip = mustFind('svg-preview', HTMLElement);

    /**
    Give the preview strip the height its image will need, before that image exists.

    The preview only arrives once the async (and debounced) render finishes; until then the strip
    sits at its 150px placeholder. Because the dialog is vertically centred, the arrival grows the
    dialog and pushes every control below it down — a click aimed at Cancel in that window lands
    above the button. Reserving the finished height keeps the layout fixed from the first frame.
    */
    function reservePreviewHeight(strip: HTMLElement, imageHeight: number): void {
        const height = Math.max(PREVIEW_MIN_STRIP_HEIGHT, imageHeight + PREVIEW_STRIP_CHROME);
        strip.style.minHeight = `${String(height)}px`;
    }

    return createSheetExportPanels<PyramidModel>({
        model: () => host.model(),
        exporter,
        baseName: 'test-pyramid',
        warn: (message) => {
            host.warn(message);
        },
        onBeforeOpen: (format, sheet) => {
            if (format === 'png') {
                reservePreviewHeight(pngPreviewStrip, pngPreviewHeight(sheet.width, sheet.height));
                return;
            }
            reservePreviewHeight(svgPreviewStrip, svgPreviewHeight(sheet.width, sheet.height));
        },
    });
}
