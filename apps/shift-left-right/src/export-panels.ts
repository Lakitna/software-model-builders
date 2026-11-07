/**
 * The graph builder's two export panels. Everything shared — persisted settings (including the
 * legend choice, which the markup's checkbox decides), the PNG width field and its size hint, the
 * previews, the downloads, the preview-strip reservation — comes from `createAppExportPanels`; what
 * stays here is this app's strip geometry and its sheet exporter.
 *
 * The strip reservation is not cosmetic. Without it the dialog grows when the debounced preview
 * lands, and a click already aimed at Download or Cancel lands on the backdrop instead, which
 * dismisses the dialog and loses the export silently.
 */

import { type SheetExportPanels, createAppExportPanels } from '@repo/ui';

import { exporter } from './export';
import type { GraphModel } from './model';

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
    model(): GraphModel;
    warn(message: string): void;
}

export type ExportPanels = SheetExportPanels;

export function createExportPanels(host: ExportPanelsHost): ExportPanels {
    return createAppExportPanels<GraphModel>({
        model: () => host.model(),
        exporter,
        baseName: 'shift-left-right',
        strip: PREVIEW_STRIP,
        warn: (message) => {
            host.warn(message);
        },
    });
}
