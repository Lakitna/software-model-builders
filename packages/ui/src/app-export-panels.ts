/**
The two export panels every builder shows — the last shared shape both apps were still writing by
hand.

`createSheetExportPanels` already owns the settings, the previews and the downloads. What was left in
each app was the same 20 lines around it: look up the two preview strips by id, and reserve the
strip's height from the sheet the dialog is about to show. That reservation is not cosmetic — see
`preview-strip.ts` for the failure it prevents — so having two copies of the *wiring* meant two
chances to forget it.

The strip's geometry stays per app, deliberately: it mirrors that app's own `.modal-preview` rule in
its `styles.css`, and the two are different by design (pyramid 150px/29px chrome, graph 120px/32px).
Change the CSS and the constant together.
 */

import { type PreviewStripMetrics, reservePreviewHeight } from './preview-strip';
import type { SheetExporter } from './sheet-export';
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
    This app's `.modal-preview` geometry — keep in step with its `styles.css`.
    */
    readonly strip: PreviewStripMetrics;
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
    return createSheetExportPanels<TModel>({
        model: () => options.model(),
        exporter: options.exporter,
        baseName: options.baseName,
        warn: (message) => {
            options.warn(message);
        },
        onBeforeOpen: (format, sheet) => {
            reservePreviewHeight(strips[format], sheet, format, options.strip);
        },
    });
}
