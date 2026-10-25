/*
Dear reader,

This code was written with AI. It was optimized for implementation speed.
Be careful to keep your sanity while reading this code.

You have been warned.

Lakitna
*/

import { isDarkMode } from '@repo/theme';
import {
    clampPngWidth,
    collectDialogElements,
    createBuilderApp,
    createExportPanel,
    isStoredBoolean,
    mustFind,
    PNG_DEFAULT_WIDTH,
    pngWidthOr,
    validateExportSettings,
    type BuilderStyles,
    type ExportSettingsBase,
} from '@repo/ui';
import { builder } from './builder';
import { createEditor, type GraphEditor } from './editor';
import { buildSvgString, exportPng, exportSvg, measurePngSheet, renderPngPreview } from './export';
import type { GraphModel } from './model';
import {
    applyChromeVariables,
    getActiveStyle,
    getActiveStyleId,
    readStoredStyleId,
    setActiveStyle,
} from './style-state';
import { DEFAULT_STYLE_ID, STYLES } from './styles';
import { validateAllStyles } from './styles/validate';
import { readHash, writeStateToHash } from './url-state';

// --- DOM ---------------------------------------------------------------------

const pngDialog = collectDialogElements('png');
const svgDialog = collectDialogElements('svg');
const pngWidthInput = mustFind('png-width', HTMLInputElement);
const pngSizeHint = mustFind('png-size-hint', HTMLParagraphElement);

/**
The graph's style registry, as the shell wants it: entries, the active id/label, and an applier that
persists only when the viewer picked the style themselves. The shell derives which style a page
shows — an explicit `s`, else the stored preference, else the default.
*/
const styles: BuilderStyles = {
    entries: (isDark) =>
        STYLES.map((style) => ({
            id: style.id,
            name: style.name,
            swatches: (isDark ? style.curves.palette.dark : style.curves.palette.light).slice(0, 4),
        })),
    activeId: () => getActiveStyleId(),
    activeLabel: () => `Style: ${getActiveStyle().name} ▾`,
    defaultId: DEFAULT_STYLE_ID,
    storedId: () => readStoredStyleId(),
    apply: (id, shouldPersist) => {
        const applied = setActiveStyle(id, shouldPersist);
        return { fonts: applied.typography.fonts };
    },
    activeFonts: () => getActiveStyle().typography.fonts,
    onThemeChanged: () => {
        // The active style carries its own dark chrome tokens — rewrite them for the new mode.
        applyChromeVariables();
    },
};

const app = createBuilderApp<GraphModel, GraphEditor>({
    domIds: { canvasId: 'graph-container', toolbarId: 'editor-toolbar' },
    model: builder,
    styles,
    createEditor: (handlers, dom) => createEditor(dom.toolbar, dom.canvas, handlers),
    writeUrl: (model, styleId) => writeStateToHash(model, styleId),
    loadModel: () => readHash(),
    invalidHashMessage:
        'The model data in the URL is invalid or from an incompatible version. The default model was loaded instead.',
    onExportPng: () => {
        pngPanel.show();
    },
    onExportSvg: () => {
        svgPanel.show();
    },
});

// --- Keyboard ----------------------------------------------------------------
// Undo/redo and Escape belong to the shell; this builder adds nudging and delete.
app.bindShortcuts({
    isModalOpen: () => pngPanel.isOpen() || svgPanel.isOpen(),
    onKey: (event) => {
        // Keys that are not listed have no nudge, hence the explicit undefined in the value type.
        const arrowDelta: Record<string, [number, number] | undefined> = {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, 1],
            ArrowDown: [0, -1],
        };
        const delta = arrowDelta[event.key];
        if (delta !== undefined) {
            const step = event.shiftKey ? 5 : 1;
            if (app.editor().nudge(delta[0] * step, delta[1] * step)) event.preventDefault();
            return true;
        }
        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();
            app.editor().deleteSelected();
            return true;
        }
        return false;
    },
});

// --- Export dialogs ----------------------------------------------------------
// One panel per format: settings store, modal wiring, debounced preview and the run-and-warn
// export. This app adds the PNG width field and keeps the legend choice on both formats.

// Settings persist in localStorage (filename, color mode, transparency, width) so the dialog opens
// exactly as the user left it, even across reloads. The keys are site-wide, so a choice survives a
// reload.
const PNG_SETTINGS_KEY = 'model-builders:png-export';
const SVG_SETTINGS_KEY = 'model-builders:svg-export';

/**
The graph builder's persisted dialog settings: the shared base plus its legend choice, and the PNG
width on top of that. The store, the guards and the PNG bounds come from `@repo/ui`.
*/
interface GraphExportSettings extends ExportSettingsBase {
    shouldIncludeLegend: boolean;
}

interface GraphPngSettings extends GraphExportSettings {
    width: number;
}

function currentPngSheet(): { width: number; height: number } {
    return measurePngSheet(app.model(), {
        isDark: pngDialog.themeDarkRadio.checked,
        isTransparent: pngDialog.transparentInput.checked,
        shouldIncludeLegend: pngDialog.legendInput?.checked ?? false,
    });
}

function updatePngSizeHint(): void {
    const sheet = currentPngSheet();
    const width = clampPngWidth(Number(pngWidthInput.value));
    const height = Math.round((width * sheet.height) / sheet.width);
    pngSizeHint.textContent = `Exports at about ${String(width)} × ${String(height)} px`;
}

/**
Rasterization scale that makes the sheet exactly `width` pixels wide.
*/
function pngExportScale(width: number): number {
    return Math.min(10, Math.max(0.1, width / currentPngSheet().width));
}

const pngPanel = createExportPanel<GraphPngSettings>({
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
        shouldIncludeLegend: isStoredBoolean(stored.shouldIncludeLegend)
            ? stored.shouldIncludeLegend
            : fallback.shouldIncludeLegend,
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
    preview: (renderOptions) => renderPngPreview(app.model(), renderOptions),
    download: (settings, renderOptions) =>
        exportPng(app.model(), {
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
        app.warn(`PNG export failed: ${String(error)}`);
    },
});

pngWidthInput.addEventListener('input', updatePngSizeHint);

const svgPanel = createExportPanel<GraphExportSettings>({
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
        shouldIncludeLegend: isStoredBoolean(stored.shouldIncludeLegend)
            ? stored.shouldIncludeLegend
            : fallback.shouldIncludeLegend,
    }),
    // SVG is vector output: the preview is the exact export bytes wrapped in a blob URL.
    preview: async (renderOptions) =>
        new Blob([await buildSvgString(app.model(), renderOptions)], {
            type: 'image/svg+xml;charset=utf-8',
        }),
    download: (settings, renderOptions) =>
        exportSvg(app.model(), {
            filename: settings.filename,
            isDark: renderOptions.isDark,
            isTransparent: renderOptions.isTransparent,
            shouldIncludeLegend: renderOptions.shouldIncludeLegend,
        }),
    onPreviewError: () => {
        svgPanel.hidePreview();
    },
    onError: (error) => {
        app.warn(`SVG export failed: ${String(error)}`);
    },
});

// --- Boot --------------------------------------------------------------------

void app.start();

// Dev hook: `?validate-styles` logs every style's WCAG contrast issues.
if (globalThis.location.search.includes('validate-styles')) {
    const issues = validateAllStyles();
    if (issues.length === 0) {
        console.log('[styles] all checks passed');
    } else {
        console.log('[styles] contrast issues:', issues);
    }
}
