/**
 * The graph builder's two export panels: what each format persists, how its preview is built, and
 * what Download does. Kept out of `index.ts` so the entry point only assembles the app.
 */

import { isDarkMode } from '@repo/theme';
import {
    type ExportPanel,
    type ExportSettingsBase,
    PNG_DEFAULT_WIDTH,
    clampPngWidth,
    collectDialogElements,
    createExportPanel,
    isStoredBoolean,
    mustFind,
    pngExportSize,
    pngScaleForWidth,
    pngWidthOr,
    validateExportSettings,
} from '@repo/ui';

import { buildSvgString, exportPng, exportSvg, measurePngSheet, renderPngPreview } from './export';
import type { GraphModel } from './model';

// Settings persist in localStorage (filename, color mode, transparency, width) so the dialog opens
// exactly as the user left it, even across reloads. The keys are site-wide.
const PNG_SETTINGS_KEY = 'model-builders:png-export';
const SVG_SETTINGS_KEY = 'model-builders:svg-export';

/**
The graph builder's persisted dialog settings: the shared base plus its legend choice, and the PNG
width on top of that.
*/
interface GraphExportSettings extends ExportSettingsBase {
    shouldIncludeLegend: boolean;
}

interface GraphPngSettings extends GraphExportSettings {
    width: number;
}

export interface ExportPanelsHost {
    /**
    The live model, read at render/export time.
    */
    model(): GraphModel;
    warn(message: string): void;
}

export interface ExportPanels {
    readonly png: ExportPanel;
    readonly svg: ExportPanel;
}

/**
The legend guard both graph settings shapes share.
*/
function legendOr(
    stored: Record<string, unknown>,
    fallback: GraphExportSettings
): Partial<GraphExportSettings> {
    return {
        shouldIncludeLegend: isStoredBoolean(stored.shouldIncludeLegend)
            ? stored.shouldIncludeLegend
            : fallback.shouldIncludeLegend,
    };
}

export function createExportPanels(host: ExportPanelsHost): ExportPanels {
    const pngDialog = collectDialogElements('png');
    const svgDialog = collectDialogElements('svg');
    const pngWidthInput = mustFind('png-width', HTMLInputElement);
    const pngSizeHint = mustFind('png-size-hint', HTMLParagraphElement);

    function currentPngSheet(): { width: number; height: number } {
        return measurePngSheet(host.model(), {
            isDark: pngDialog.themeDarkRadio.checked,
            isTransparent: pngDialog.transparentInput.checked,
            shouldIncludeLegend: pngDialog.legendInput?.checked ?? false,
        });
    }

    function updatePngSizeHint(): void {
        const size = pngExportSize(currentPngSheet(), clampPngWidth(Number(pngWidthInput.value)));
        pngSizeHint.textContent = `Exports at about ${String(size.width)} × ${String(size.height)} px`;
    }

    /**
    Rasterization scale that makes the sheet exactly `width` pixels wide.
    */
    function pngExportScale(width: number): number {
        return pngScaleForWidth(currentPngSheet().width, width);
    }

    const png = createExportPanel<GraphPngSettings>({
        dom: pngDialog,
        format: 'png',
        storageKey: PNG_SETTINGS_KEY,
        fallbackFilename: 'shift-left-right.png',
        defaults: () => ({
            filename: 'shift-left-right.png',
            width: PNG_DEFAULT_WIDTH,
            isTransparent: false,
            shouldIncludeLegend: true,
            theme: isDarkMode() ? 'dark' : 'light',
        }),
        validate: (stored, fallback) => ({
            ...validateExportSettings(stored, fallback),
            ...legendOr(stored, fallback),
            width: pngWidthOr(stored.width, fallback.width),
        }),
        readExtras: (settings) => ({
            ...settings,
            width: clampPngWidth(Number(pngWidthInput.value)),
        }),
        applyExtras: (settings) => {
            pngWidthInput.value = String(settings.width);
        },
        onRefresh: updatePngSizeHint,
        preview: async (renderOptions) => renderPngPreview(host.model(), renderOptions),
        download: async (settings, renderOptions) =>
            exportPng(host.model(), {
                filename: settings.filename,
                isDark: renderOptions.isDark,
                scale: pngExportScale(settings.width),
                isTransparent: renderOptions.isTransparent,
                shouldIncludeLegend: renderOptions.shouldIncludeLegend,
            }),
        onPreviewError: () => {
            pngSizeHint.textContent = 'Preview unavailable — the download will still be attempted.';
        },
        previewDelayMs: 150,
        onError: (error) => {
            host.warn(`PNG export failed: ${String(error)}`);
        },
    });

    pngWidthInput.addEventListener('input', updatePngSizeHint);

    const svg = createExportPanel<GraphExportSettings>({
        dom: svgDialog,
        format: 'svg',
        storageKey: SVG_SETTINGS_KEY,
        fallbackFilename: 'shift-left-right.svg',
        defaults: () => ({
            filename: 'shift-left-right.svg',
            isTransparent: false,
            shouldIncludeLegend: true,
            theme: isDarkMode() ? 'dark' : 'light',
        }),
        validate: (stored, fallback) => ({
            ...validateExportSettings(stored, fallback),
            ...legendOr(stored, fallback),
        }),
        // SVG is vector output: the preview is the exact export bytes wrapped in a blob URL.
        preview: async (renderOptions) =>
            new Blob([await buildSvgString(host.model(), renderOptions)], {
                type: 'image/svg+xml;charset=utf-8',
            }),
        download: async (settings, renderOptions) =>
            exportSvg(host.model(), {
                filename: settings.filename,
                isDark: renderOptions.isDark,
                isTransparent: renderOptions.isTransparent,
                shouldIncludeLegend: renderOptions.shouldIncludeLegend,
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
