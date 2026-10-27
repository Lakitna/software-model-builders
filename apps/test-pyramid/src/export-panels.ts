/**
 * The pyramid's two export panels. Everything shared — persisted settings, the PNG width field and
 * its size hint, the previews, the downloads — comes from `createSheetExportPanels`; what stays here
 * is this app's preview-strip geometry.
 */

import {
    type SheetExportPanels,
    createSheetExportPanels,
    mustFind,
    reservePreviewHeight,
} from '@repo/ui';

import { exporter } from './export';
import type { PyramidModel } from './model';

/**
`.modal-preview` is a 14px-padded strip with a 1px bottom border, and its image is capped at
320 × 240. Keep these in step with `styles.css`: the reservation only holds the dialog still if the
prediction matches what the stylesheet actually draws.
*/
const PREVIEW_STRIP = {
    minHeight: 150,
    chrome: 14 * 2 + 1,
    maxWidth: 320,
    maxHeight: 240,
} as const;

export interface ExportPanelsHost {
    /**
    The live model, read at render/export time.
    */
    model(): PyramidModel;
    warn(message: string): void;
}

export type ExportPanels = SheetExportPanels;

export function createExportPanels(host: ExportPanelsHost): ExportPanels {
    const strips = {
        png: mustFind('png-preview', HTMLElement),
        svg: mustFind('svg-preview', HTMLElement),
    };

    return createSheetExportPanels<PyramidModel>({
        model: () => host.model(),
        exporter,
        baseName: 'test-pyramid',
        warn: (message) => {
            host.warn(message);
        },
        onBeforeOpen: (format, sheet) => {
            reservePreviewHeight(strips[format], sheet, format, PREVIEW_STRIP);
        },
    });
}
