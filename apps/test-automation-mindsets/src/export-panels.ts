/**
 * This builder's two export panels. Everything shared — persisted settings, the PNG width field and
 * its size hint, the previews, the downloads, the preview-strip reservation — comes from
 * `createAppExportPanels`; what stays here is this app's strip geometry and its sheet exporter.
 */

import { type SheetExportPanels, createAppExportPanels } from '@repo/ui';

import { exporter } from './export';
import type { MindsetsModel } from './model';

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
    model(): MindsetsModel;
    warn(message: string): void;
}

export type ExportPanels = SheetExportPanels;

export function createExportPanels(host: ExportPanelsHost): ExportPanels {
    return createAppExportPanels<MindsetsModel>({
        model: () => host.model(),
        exporter,
        baseName: 'test-automation-mindsets',
        strip: PREVIEW_STRIP,
        warn: (message) => {
            host.warn(message);
        },
    });
}
