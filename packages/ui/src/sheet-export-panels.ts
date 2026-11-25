/**
 * Both export dialogs of a builder, wired end to end: persisted settings, the PNG width field and
 * its size hint, the debounced previews, and the downloads.
 *
 * `createExportPanel` already absorbed the per-format pattern (store → dialog → refresher →
 * run-and-warn export). What was left in each app was the *other* repeated part: the same defaults,
 * the same width validation, the same hint text, the same two preview closures and the same two
 * download closures — twice per builder, in two builders. Only four things genuinely differ: the
 * file name, whether the markup has an include-legend control, what a sheet measures, and whether
 * the preview strip pre-reserves its height.
 *
 * All four are options or derived from the loaded markup. Nothing here knows what a model is, so
 * a third builder reuses this unchanged.
 */

import { isDarkMode } from '@repo/theme';

import { type DialogElements, collectDialogElements } from './export-dialog';
import { type ExportPanel, type PanelSettings, createExportPanel } from './export-panel';
import { type PixelSize, pngExportSize, pngScaleForWidth } from './png-size';
import {
    type ExportSettingsBase,
    PNG_DEFAULT_WIDTH,
    clampPngWidth,
    isStoredBoolean,
    pngWidthOr,
    validateExportSettings,
} from './settings';
import type { ExportFormat, SheetExporter, SheetRenderRequest } from './sheet-export';
import { mustFind } from './ui';

/**
Storage keys are site-wide: a viewer's export preferences follow them between builders.
*/
export const PNG_SETTINGS_KEY = 'model-builders:png-export';
export const SVG_SETTINGS_KEY = 'model-builders:svg-export';

/**
The preview rebuild is debounced: dragging the PNG width slider would otherwise start a raster per
pixel of travel.
*/
const PREVIEW_DELAY_MS = 150;

/**
The PNG panel's persisted shape: the shared base plus the requested pixel width.
*/
interface PngPanelSettings extends PanelSettings {
    width: number;
}

/**
A stored legend choice, or the caller's default. `shouldIncludeLegend` is optional on the shared
settings shape because markup may have no control for it.
*/
function shouldIncludeLegendOr(stored: Record<string, unknown>, fallback: PanelSettings): boolean {
    return isStoredBoolean(stored.shouldIncludeLegend)
        ? stored.shouldIncludeLegend
        : (fallback.shouldIncludeLegend ?? true);
}

/**
The three toggles a sheet build needs, read from one dialog's controls.
*/
function requestFor(dialog: DialogElements): SheetRenderRequest {
    return {
        isDark: dialog.themeDarkRadio.checked,
        isTransparent: dialog.transparentInput.checked,
        shouldIncludeLegend: dialog.legendInput?.checked ?? true,
    };
}

export interface SheetExportPanelsOptions<TModel> {
    /**
    The live model, read at render/export time.
    */
    model(): TModel;
    readonly exporter: SheetExporter<TModel>;
    /**
    Base file name without extension; `png`/`svg` is appended for each format.
    */
    readonly baseName: string;
    warn(message: string): void;
    /**
    Runs after the controls show the persisted settings and before the modal opens, with the sheet
    size the preview will occupy — for work that must land in the first painted frame, such as
    reserving the preview strip's height so the dialog does not grow (and move its buttons) when the
    image arrives.
    */
    onBeforeOpen?(format: ExportFormat, sheet: PixelSize): void;
    /**
    Whether this model's sheet can draw a legend at all. When it returns false the dialog's legend
    control is disabled and explains why; an omitted callback means the shell leaves the control
    alone, exactly as the markup left it.
    */
    readonly legendAvailable?: (model: TModel) => boolean;
}

export interface SheetExportPanels {
    readonly png: ExportPanel;
    readonly svg: ExportPanel;
}

export function createSheetExportPanels<TModel>(
    options: SheetExportPanelsOptions<TModel>
): SheetExportPanels {
    const pngDialog = collectDialogElements('png');
    const svgDialog = collectDialogElements('svg');
    const pngWidthInput = mustFind('png-width', HTMLInputElement);
    const pngSizeHint = mustFind('png-size-hint', HTMLElement);

    // The markup decides whether a legend choice is persisted: a builder whose sheet always draws
    // its legend ships no checkbox, so there is nothing to store.
    const hasLegendControl = pngDialog.legendInput !== undefined;

    const { legendAvailable } = options;

    /**
    Writes the opt-in legend rule onto one dialog's control: a sheet that cannot draw a legend gets
    a disabled control that names the reason, rather than an enabled box toggling a column that is
    already collapsed. A builder that supplies no rule keeps its markup-owned control untouched.
    */
    function applyLegendAvailability(input: HTMLInputElement): void {
        if (legendAvailable === undefined) {
            return;
        }
        const hasLegend = legendAvailable(options.model());
        input.disabled = !hasLegend;
        if (hasLegend) {
            input.removeAttribute('title');
        } else {
            input.title = 'There is no legend to include';
        }
    }

    /**
    The sheet the dialog is about to preview, handed to the builder's open hook — or nothing at all
    when it registered neither a hook nor a legend availability rule, so a builder with neither pays
    no measurement.
    */
    function openHook(format: ExportFormat, dialog: DialogElements): (() => void) | undefined {
        if (legendAvailable === undefined && options.onBeforeOpen === undefined) {
            return undefined;
        }
        return () => {
            if (dialog.legendInput !== undefined) {
                applyLegendAvailability(dialog.legendInput);
            }
            // Called through `options` so the callback keeps its receiver (`unbound-method`).
            options.onBeforeOpen?.(
                format,
                options.exporter.measureSheet(options.model(), requestFor(dialog))
            );
        };
    }

    /**
    Sheet size at scale 1 for the PNG dialog's current color mode and transparency.
    */
    function currentPngSheet(): PixelSize {
        return options.exporter.measureSheet(options.model(), requestFor(pngDialog));
    }

    function updatePngSizeHint(): void {
        // The hint mirrors `rasterizeSheet()` exactly, including its 10× cap, so it cannot promise
        // a size the download will not deliver.
        const size = pngExportSize(currentPngSheet(), clampPngWidth(Number(pngWidthInput.value)));
        pngSizeHint.textContent = `Exports at about ${String(size.width)} × ${String(size.height)} px`;
    }

    function pngDefaults(): PngPanelSettings {
        return {
            filename: `${options.baseName}.png`,
            width: PNG_DEFAULT_WIDTH,
            isTransparent: false,
            ...(hasLegendControl && { shouldIncludeLegend: true }),
            theme: isDarkMode() ? 'dark' : 'light',
        };
    }

    function svgDefaults(): PanelSettings {
        return {
            filename: `${options.baseName}.svg`,
            isTransparent: false,
            ...(hasLegendControl && { shouldIncludeLegend: true }),
            theme: isDarkMode() ? 'dark' : 'light',
        };
    }

    const png = createExportPanel<PngPanelSettings>({
        dom: pngDialog,
        format: 'png',
        storageKey: PNG_SETTINGS_KEY,
        fallbackFilename: `${options.baseName}.png`,
        defaults: pngDefaults,
        validate: (stored, fallback) => ({
            ...validateExportSettings(stored, fallback),
            width: pngWidthOr(stored.width, fallback.width),
            ...(hasLegendControl && {
                shouldIncludeLegend: shouldIncludeLegendOr(stored, fallback),
            }),
        }),
        readExtras: (settings) => ({
            ...settings,
            width: clampPngWidth(Number(pngWidthInput.value)),
        }),
        applyExtras: (settings) => {
            pngWidthInput.value = String(settings.width);
        },
        onBeforeOpen: openHook('png', pngDialog),
        onRefresh: updatePngSizeHint,
        preview: async (request) => options.exporter.renderPreview(options.model(), request),
        download: async (settings, request) => {
            // The scale is derived from the sheet the download will actually draw, so the file
            // comes out the requested number of pixels wide rather than approximately so.
            const { width } = options.exporter.measureSheet(options.model(), request);
            return options.exporter.exportPng(options.model(), request, {
                filename: settings.filename,
                scale: pngScaleForWidth(width, settings.width),
            });
        },
        onPreviewError: () => {
            pngSizeHint.textContent = 'Preview unavailable — the download will still be attempted.';
        },
        previewDelayMs: PREVIEW_DELAY_MS,
        onError: (error) => {
            options.warn(`PNG export failed: ${String(error)}`);
        },
    });

    // A width change only rescales the sheet — the preview image itself is identical, so just the
    // dimension hint is refreshed.
    pngWidthInput.addEventListener('input', updatePngSizeHint);

    const svg = createExportPanel<PanelSettings>({
        dom: svgDialog,
        format: 'svg',
        storageKey: SVG_SETTINGS_KEY,
        fallbackFilename: `${options.baseName}.svg`,
        defaults: svgDefaults,
        validate: (stored, fallback) => ({
            ...validateExportSettings(stored, fallback),
            ...(hasLegendControl && {
                shouldIncludeLegend: shouldIncludeLegendOr(stored, fallback),
            }),
        }),
        onBeforeOpen: openHook('svg', svgDialog),
        // SVG is vector output: the preview is the exact export bytes wrapped in a blob URL.
        preview: async (request) =>
            new Blob([await options.exporter.buildSvgString(options.model(), request)], {
                type: 'image/svg+xml;charset=utf-8',
            }),
        download: async (settings, request) =>
            options.exporter.exportSvg(options.model(), request, settings.filename),
        onPreviewError: () => {
            svg.hidePreview();
        },
        previewDelayMs: PREVIEW_DELAY_MS,
        onError: (error) => {
            options.warn(`SVG export failed: ${String(error)}`);
        },
    });

    return { png, svg };
}

/**
The settings shape a builder's export dialogs persist: the shared base plus the PNG width and the
optional legend choice. Exported so an app can type its own extensions without re-deriving it.
*/
export type { PngPanelSettings };
export type SheetExportSettings = ExportSettingsBase;
