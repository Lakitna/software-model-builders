/**
 * This builder's two export panels. Everything shared — persisted settings, the PNG width field and
 * its size hint, the previews, the downloads, the preview-strip reservation — comes from
 * `createAppExportPanels`; what stays here is this app's sheet exporter.
 */

import { type SheetExportPanels, createAppExportPanels } from '@repo/ui';

import { exporter } from './export';
import type { MindsetsModel } from './model';

export interface ExportPanelsHost {
    /**
    The live model, read at render/export time.
    */
    model(): MindsetsModel;
    warn(message: string): void;
}

export type ExportPanels = SheetExportPanels;

export function createExportPanels(host: ExportPanelsHost): ExportPanels {
    return createAppExportPanels<MindsetsModel>({
        model: () => host.model(),
        exporter,
        baseName: 'test-automation-mindsets',
        warn: (message) => {
            host.warn(message);
        },
    });
}
