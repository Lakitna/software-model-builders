/**
 * The graph builder's two export panels. Everything shared — persisted settings (including the
 * legend choice, which the markup's checkbox decides), the PNG width field and its size hint, the
 * previews, the downloads, the preview-strip reservation — comes from `createAppExportPanels`; what
 * stays here is this app's sheet exporter.
 *
 * The strip reservation is not cosmetic. Without it the dialog grows when the debounced preview
 * lands, and a click already aimed at Download or Cancel lands on the backdrop instead, which
 * dismisses the dialog and loses the export silently.
 */

import { type SheetExportPanels, createAppExportPanels } from '@repo/ui';

import { exporter } from './export';
import type { GraphModel } from './model';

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
        warn: (message) => {
            host.warn(message);
        },
    });
}
