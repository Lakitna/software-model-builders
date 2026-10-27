/**
 * The graph builder's two export panels. Everything shared — persisted settings (including the
 * legend choice, which the markup's checkbox decides), the PNG width field and its size hint, the
 * previews, the downloads — comes from `createSheetExportPanels`; this builder needs no additions.
 */

import { type SheetExportPanels, createSheetExportPanels } from '@repo/ui';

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
    return createSheetExportPanels<GraphModel>({
        model: () => host.model(),
        exporter,
        baseName: 'shift-left-right',
        warn: (message) => {
            host.warn(message);
        },
    });
}
