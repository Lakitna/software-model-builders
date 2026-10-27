/**
 * The graph builder's two export panels. Everything shared — persisted settings (including the
 * legend choice, which the markup's checkbox decides), the PNG width field and its size hint, the
 * previews, the downloads — comes from `createSheetExportPanels`; what stays here is this app's
 * preview-strip geometry.
 *
 * The strip reservation is not cosmetic. Without it the dialog grows when the debounced preview
 * lands, and a click already aimed at Download or Cancel lands on the backdrop instead, which
 * dismisses the dialog and loses the export silently.
 */

import {
    type SheetExportPanels,
    createSheetExportPanels,
    mustFind,
    reservePreviewHeight,
} from '@repo/ui';

import { exporter } from './export';
import type { GraphModel } from './model';

/**
`.modal-preview` is a 16px/20px-padded strip with no border, and its image is capped at 320 × 240.
Keep these in step with `styles.css`: the reservation only holds the dialog still if the prediction
matches what the stylesheet actually draws.
*/
const PREVIEW_STRIP = {
    minHeight: 120,
    chrome: 16 * 2,
    maxWidth: 320,
    maxHeight: 240,
} as const;

export interface ExportPanelsHost {
    /**
    The live model, read at render/export time.
    */
    model(): GraphModel;
    warn(message: string): void;
}

export type ExportPanels = SheetExportPanels;

export function createExportPanels(host: ExportPanelsHost): ExportPanels {
    const strips = {
        png: mustFind('png-preview', HTMLElement),
        svg: mustFind('svg-preview', HTMLElement),
    };

    return createSheetExportPanels<GraphModel>({
        model: () => host.model(),
        exporter,
        baseName: 'shift-left-right',
        warn: (message) => {
            host.warn(message);
        },
        onBeforeOpen: (format, sheet) => {
            reservePreviewHeight(strips[format], sheet, format, PREVIEW_STRIP);
        },
    });
}
