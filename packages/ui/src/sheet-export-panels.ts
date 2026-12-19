/**
 * Both export dialogs of a builder, wired end to end: persisted settings, the PNG width field and
 * its size hint, the debounced previews, and the downloads.
 *
 * `createExportPanel` already absorbed the per-format pattern (store → dialog → refresher →
 * run-and-warn export). What was left in each app was the *other* repeated part: the same defaults,
 * the same width validation, the same hint text, the same two preview closures and the same two
 * download closures — twice per builder, in two builders. Only four things genuinely differ: the
 * file name, which option controls the markup offers, what a sheet measures, and whether the
 * preview strip pre-reserves its height.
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
The option ids the shell knows how to persist. A literal typo at a call site fails to compile rather
than silently persisting nothing.
*/
type ExportOptionId = 'title' | 'description' | 'legend';

/**
Whether one dialog's markup offers an export option. The choice is only persisted when the control
exists, so a builder that ships no markup for it never stores a field it cannot show.
*/
function hasOption(dialog: DialogElements, id: ExportOptionId): boolean {
    return dialog.optionInputs.has(id);
}

/**
A stored option choice, or the caller's default. Options are optional on the shared settings shape
because markup may have no control for them; checked is the default everywhere.
*/
function shouldIncludeOption(stored: unknown, shouldDefault = true): boolean {
    return isStoredBoolean(stored) ? stored : shouldDefault;
}

/**
An id-keyed option record, keeping only boolean entries. Anything else is "nothing stored", which
the dialog opens checked.
*/
function optionValuesOr(stored: unknown): Record<string, boolean> | undefined {
    if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) {
        return undefined;
    }
    const values: Record<string, boolean> = {};
    for (const [id, value] of Object.entries(stored)) {
        if (isStoredBoolean(value)) {
            values[id] = value;
        }
    }
    return values;
}

/**
The five toggles a sheet build needs, read from one dialog's controls.
*/
function requestFor(dialog: DialogElements): SheetRenderRequest {
    const titleInput = dialog.optionInputs.get('title');
    const descriptionInput = dialog.optionInputs.get('description');
    return {
        isDark: dialog.themeDarkRadio.checked,
        isTransparent: dialog.transparentInput.checked,
        shouldIncludeTitle: titleInput === undefined || titleInput.checked,
        shouldIncludeDescription: descriptionInput === undefined || descriptionInput.checked,
        shouldIncludeLegend: dialog.legendInput === undefined || dialog.legendInput.checked,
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
            if (options.onBeforeOpen !== undefined) {
                options.onBeforeOpen(
                    format,
                    options.exporter.measureSheet(options.model(), requestFor(dialog))
                );
            }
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
        const settings: PngPanelSettings = {
            filename: `${options.baseName}.png`,
            width: PNG_DEFAULT_WIDTH,
            isTransparent: false,
            theme: isDarkMode() ? 'dark' : 'light',
        };
        if (hasOption(pngDialog, 'title')) {
            settings.shouldIncludeTitle = true;
        }
        if (hasOption(pngDialog, 'description')) {
            settings.shouldIncludeDescription = true;
        }
        if (hasOption(pngDialog, 'legend')) {
            settings.shouldIncludeLegend = true;
        }
        return settings;
    }

    function svgDefaults(): PanelSettings {
        const settings: PanelSettings = {
            filename: `${options.baseName}.svg`,
            isTransparent: false,
            theme: isDarkMode() ? 'dark' : 'light',
        };
        if (hasOption(svgDialog, 'title')) {
            settings.shouldIncludeTitle = true;
        }
        if (hasOption(svgDialog, 'description')) {
            settings.shouldIncludeDescription = true;
        }
        if (hasOption(svgDialog, 'legend')) {
            settings.shouldIncludeLegend = true;
        }
        return settings;
    }

    const png = createExportPanel<PngPanelSettings>({
        dom: pngDialog,
        format: 'png',
        storageKey: PNG_SETTINGS_KEY,
        fallbackFilename: `${options.baseName}.png`,
        defaults: pngDefaults,
        validate: (stored, fallback) => {
            const settings: Partial<PngPanelSettings> = Object.assign(
                validateExportSettings(stored, fallback),
                { width: pngWidthOr(stored.width, fallback.width) }
            );
            if (stored.optionValues !== undefined) {
                settings.optionValues = optionValuesOr(stored.optionValues);
            }
            if (hasOption(pngDialog, 'title')) {
                settings.shouldIncludeTitle = shouldIncludeOption(
                    stored.shouldIncludeTitle,
                    fallback.shouldIncludeTitle
                );
            }
            if (hasOption(pngDialog, 'description')) {
                settings.shouldIncludeDescription = shouldIncludeOption(
                    stored.shouldIncludeDescription,
                    fallback.shouldIncludeDescription
                );
            }
            if (hasOption(pngDialog, 'legend')) {
                settings.shouldIncludeLegend = shouldIncludeOption(
                    stored.shouldIncludeLegend,
                    fallback.shouldIncludeLegend
                );
            }
            return settings;
        },
        readExtras: (settings) =>
            Object.assign(structuredClone(settings), {
                width: clampPngWidth(Number(pngWidthInput.value)),
            }),
        applyExtras: (settings) => {
            pngWidthInput.value = String(settings.width);
        },
        onBeforeOpen: openHook('png', pngDialog),
        onRefresh: updatePngSizeHint,
        preview: async (request) => {
            const preview = await options.exporter.renderPreview(options.model(), request);
            return preview;
        },
        download: async (settings, request) => {
            // The scale is derived from the sheet the download will actually draw, so the file
            // comes out the requested number of pixels wide rather than approximately so.
            const { width } = options.exporter.measureSheet(options.model(), request);
            await options.exporter.exportPng(options.model(), request, {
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
        validate: (stored, fallback) => {
            const settings: Partial<PanelSettings> = validateExportSettings(stored, fallback);
            if (stored.optionValues !== undefined) {
                settings.optionValues = optionValuesOr(stored.optionValues);
            }
            if (hasOption(svgDialog, 'title')) {
                settings.shouldIncludeTitle = shouldIncludeOption(
                    stored.shouldIncludeTitle,
                    fallback.shouldIncludeTitle
                );
            }
            if (hasOption(svgDialog, 'description')) {
                settings.shouldIncludeDescription = shouldIncludeOption(
                    stored.shouldIncludeDescription,
                    fallback.shouldIncludeDescription
                );
            }
            if (hasOption(svgDialog, 'legend')) {
                settings.shouldIncludeLegend = shouldIncludeOption(
                    stored.shouldIncludeLegend,
                    fallback.shouldIncludeLegend
                );
            }
            return settings;
        },
        onBeforeOpen: openHook('svg', svgDialog),
        // SVG is vector output: the preview is the exact export bytes wrapped in a blob URL.
        preview: async (request) => {
            const svgString = await options.exporter.buildSvgString(options.model(), request);
            return new Blob([svgString], {
                type: 'image/svg+xml;charset=utf-8',
            });
        },
        download: async (settings, request) => {
            await options.exporter.exportSvg(options.model(), request, settings.filename);
        },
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
optional title/description/legend choices. Exported so an app can type its own extensions without
re-deriving it.
*/
export type { PngPanelSettings };
export type SheetExportSettings = ExportSettingsBase;
