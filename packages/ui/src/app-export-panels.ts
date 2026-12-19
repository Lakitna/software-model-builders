/**
The two export panels every builder shows — the last shared shape both apps were still writing by
hand.

`createSheetExportPanels` already owns the settings, the previews and the downloads. What was left in
each app was the same 20 lines around it: look up the two preview strips by id, and reserve the
strip's height from the sheet the dialog is about to show. That reservation is not cosmetic — see
`preview-strip.ts` for the failure it prevents — so having two copies of the *wiring* meant two
chances to forget it.

The strip's geometry is the shared `.modal-preview` rule, so it comes from `PREVIEW_STRIP`: an app
passes `strip` only when its own stylesheet genuinely differs.
 */

import { PREVIEW_STRIP, type PreviewStripMetrics, reservePreviewHeight } from './preview-strip';
import type { PixelSize } from './png-size';
import type { ExportFormat, SheetExporter } from './sheet-export';
import { type SheetExportPanels, createSheetExportPanels } from './sheet-export-panels';
import { mustFind } from './ui';

export interface AppExportPanelsOptions<TModel> {
    /**
    The live model, read at render/export time.
    */
    model(): TModel;
    readonly exporter: SheetExporter<TModel>;
    /**
    Base file name without extension; `png` / `svg` is appended per format.
    */
    readonly baseName: string;
    /**
    The `.modal-preview` geometry. Defaults to the shared `PREVIEW_STRIP`; pass a value only when
    this app's stylesheet deviates from the shared chrome.
    */
    readonly strip?: PreviewStripMetrics;
    /**
    Whether this model's sheet can draw a legend at all; the legend control is disabled when false.
    An omitted member means the shell leaves the control alone.
    */
    readonly legendAvailable?: (model: TModel) => boolean;
    warn(message: string): void;
}

/**
Wire both dialogs for one builder: shared panels plus this app's preview-strip reservation.
*/
export function createAppExportPanels<TModel>(
    options: AppExportPanelsOptions<TModel>
): SheetExportPanels {
    const strips = {
        png: mustFind('png-preview', HTMLElement),
        svg: mustFind('svg-preview', HTMLElement),
    };
    const panelsBase = {
        model: () => options.model(),
        exporter: options.exporter,
        baseName: options.baseName,
        warn: (message: string) => {
            options.warn(message);
        },
        onBeforeOpen: (format: ExportFormat, sheet: PixelSize) => {
            reservePreviewHeight(strips[format], sheet, format, options.strip ?? PREVIEW_STRIP);
        },
    };
    return createSheetExportPanels<TModel>(
        options.legendAvailable === undefined
            ? panelsBase
            : Object.assign(panelsBase, { legendAvailable: options.legendAvailable })
    );
}
