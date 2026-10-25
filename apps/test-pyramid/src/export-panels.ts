/**
 * The pyramid's two export panels: what each format persists, how its preview is built, and what
 * Download does. Kept out of `index.ts` so the entry point only assembles the app — the panels were
 * ~160 lines of configuration there.
 */

import { isDarkMode } from '@repo/theme';
import {
    clampPngWidth,
    collectDialogElements,
    createExportPanel,
    mustFind,
    PNG_DEFAULT_WIDTH,
    pngWidthOr,
    validateExportSettings,
    type ExportPanel,
    type ExportSettingsBase,
} from '@repo/ui';

import { buildSvgString, exportPng, exportSvg, measurePngSheet, renderPngPreview } from './export';
import type { PyramidModel } from './model';

// Settings persist in localStorage (filename, color mode, transparency, width) so the dialog opens
// exactly as the user left it, even across reloads. The keys are site-wide.
const PNG_SETTINGS_KEY = 'model-builders:png-export';
const SVG_SETTINGS_KEY = 'model-builders:svg-export';

interface PngSettings extends ExportSettingsBase {
    width: number;
}

// `.modal-preview` is a border-box strip: 14px padding all round plus a 1px bottom border, and its
// image is capped at 320 × 240. Keep these in sync with styles.css.
const PREVIEW_MAX_WIDTH = 320;
const PREVIEW_MAX_HEIGHT = 240;
const PREVIEW_MIN_STRIP_HEIGHT = 150;
const PREVIEW_STRIP_CHROME = 14 * 2 + 1;

/**
Displayed height of the rasterized PNG preview: `renderPngPreview` fits the sheet into 320px wide,
then CSS caps the result at 240px high.
*/
function pngPreviewHeight(width: number, height: number): number {
    const rasterHeight = Math.round(height * Math.min(1, PREVIEW_MAX_WIDTH / width));
    return Math.min(rasterHeight, PREVIEW_MAX_HEIGHT);
}

/**
Displayed height of the SVG preview: its intrinsic size is the sheet, fitted into 320 × 240 by CSS.
*/
function svgPreviewHeight(width: number, height: number): number {
    const scale = Math.min(1, PREVIEW_MAX_WIDTH / width, PREVIEW_MAX_HEIGHT / height);
    return height * scale;
}

export interface ExportPanelsHost {
    /**
    The live model, read at render/export time.
    */
    model(): PyramidModel;
    warn(message: string): void;
}

export interface ExportPanels {
    readonly png: ExportPanel;
    readonly svg: ExportPanel;
}

export function createExportPanels(host: ExportPanelsHost): ExportPanels {
    const pngDialog = collectDialogElements('png');
    const svgDialog = collectDialogElements('svg');
    const pngWidthInput = mustFind('png-width', HTMLInputElement);
    const pngSizeHint = mustFind('png-size-hint', HTMLElement);
    const pngPreviewStrip = mustFind('png-preview', HTMLElement);
    const svgPreviewStrip = mustFind('svg-preview', HTMLElement);

    /**
    Sheet size at scale 1 for the PNG dialog's current color mode and transparency.
    */
    function currentPngSheet(): { width: number; height: number } {
        return measurePngSheet(host.model(), {
            isDark: pngDialog.themeDarkRadio.checked,
            isTransparent: pngDialog.transparentInput.checked,
        });
    }

    /**
    Give the preview strip the height its image will need, before that image exists.

    The preview only arrives once the async (and debounced) render finishes; until then the strip
    sits at its 150px placeholder. Because the dialog is vertically centred, the arrival grows the
    dialog and pushes every control below it down — a click aimed at Cancel in that window lands
    above the button. Reserving the finished height keeps the layout fixed from the first frame.
    */
    function reservePreviewHeight(strip: HTMLElement, imageHeight: number): void {
        const height = Math.max(PREVIEW_MIN_STRIP_HEIGHT, imageHeight + PREVIEW_STRIP_CHROME);
        strip.style.minHeight = `${String(height)}px`;
    }

    /**
    Rasterization scale that makes the sheet exactly `width` pixels wide.
    */
    function pngExportScale(width: number): number {
        return Math.min(10, Math.max(0.1, width / currentPngSheet().width));
    }

    function updatePngSizeHint(): void {
        const sheet = currentPngSheet();
        // The raster is capped at 10×, so a very large request can produce less than it asks for.
        // Mirror `rasterizeSheet()` exactly: the file is `round(sheet * scale)` on both axes.
        const scale = pngExportScale(clampPngWidth(Number(pngWidthInput.value)));
        const width = Math.round(sheet.width * scale);
        const height = Math.round(sheet.height * scale);
        pngSizeHint.textContent = `Exports at about ${String(width)} × ${String(height)} px`;
    }

    const png = createExportPanel<PngSettings>({
        dom: pngDialog,
        format: 'png',
        storageKey: PNG_SETTINGS_KEY,
        fallbackFilename: 'test-pyramid.png',
        defaults: () => ({
            filename: 'test-pyramid.png',
            width: PNG_DEFAULT_WIDTH,
            isTransparent: false,
            theme: isDarkMode() ? 'dark' : 'light',
        }),
        validate: (stored, fallback) => ({
            ...validateExportSettings(stored, fallback),
            width: pngWidthOr(stored.width, fallback.width),
        }),
        readExtras: (settings) => ({
            ...settings,
            width: clampPngWidth(Number(pngWidthInput.value)),
        }),
        applyExtras: (settings) => {
            pngWidthInput.value = String(settings.width);
        },
        onBeforeOpen: () => {
            const sheet = currentPngSheet();
            reservePreviewHeight(pngPreviewStrip, pngPreviewHeight(sheet.width, sheet.height));
        },
        onRefresh: updatePngSizeHint,
        preview: (renderOptions) => renderPngPreview(host.model(), renderOptions),
        download: (settings, renderOptions) =>
            exportPng(host.model(), {
                filename: settings.filename,
                isDark: renderOptions.isDark,
                scale: pngExportScale(settings.width),
                isTransparent: renderOptions.isTransparent,
            }),
        onPreviewError: () => {
            pngSizeHint.textContent = 'Preview unavailable — the download will still be attempted.';
        },
        previewDelayMs: 150,
        onError: (error) => {
            host.warn(`PNG export failed: ${String(error)}`);
        },
    });

    // A width change only rescales the sheet — the preview image itself is identical,
    // so just the dimension hint is refreshed.
    pngWidthInput.addEventListener('input', updatePngSizeHint);

    const svg = createExportPanel<ExportSettingsBase>({
        dom: svgDialog,
        format: 'svg',
        storageKey: SVG_SETTINGS_KEY,
        fallbackFilename: 'test-pyramid.svg',
        defaults: () => ({
            filename: 'test-pyramid.svg',
            isTransparent: false,
            theme: isDarkMode() ? 'dark' : 'light',
        }),
        validate: validateExportSettings,
        onBeforeOpen: () => {
            // The SVG and PNG previews draw the same sheet, so the same measurement gives its box.
            const sheet = currentPngSheet();
            reservePreviewHeight(svgPreviewStrip, svgPreviewHeight(sheet.width, sheet.height));
        },
        // SVG is vector output: the preview is the exact export bytes wrapped in a blob URL.
        preview: async (renderOptions) =>
            new Blob([await buildSvgString(host.model(), renderOptions)], {
                type: 'image/svg+xml;charset=utf-8',
            }),
        download: (settings, renderOptions) =>
            exportSvg(host.model(), {
                filename: settings.filename,
                isDark: renderOptions.isDark,
                isTransparent: renderOptions.isTransparent,
            }),
        onPreviewError: () => {
            svg.hidePreview();
        },
        onError: (error) => {
            host.warn(`SVG export failed: ${String(error)}`);
        },
    });

    return { png, svg };
}
