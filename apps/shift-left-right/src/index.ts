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
    createExportDialog,
    createExportSettingsStore,
    createPreviewRefresher,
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

const canvas = mustFind('graph-container', HTMLElement);
const toolbarElement = mustFind('editor-toolbar', HTMLDivElement);
const warningBanner = mustFind('warning', HTMLDivElement);
const copyButton = mustFind('btn-copy-link', HTMLButtonElement);
const shareButton = mustFind('btn-share', HTMLButtonElement);
const shareMenu = mustFind('share-menu', HTMLDivElement);
const styleButton = mustFind('btn-style', HTMLButtonElement);
const styleMenu = mustFind('style-menu', HTMLDivElement);
const themeButton = mustFind('btn-theme', HTMLButtonElement);
const exportPngButton = mustFind('btn-export-png', HTMLButtonElement);
const exportSvgButton = mustFind('btn-export-svg', HTMLButtonElement);

const pngDialog = collectDialogElements('png');
const svgDialog = collectDialogElements('svg');
const pngWidthInput = mustFind('png-width', HTMLInputElement);
const pngSizeHint = mustFind('png-size-hint', HTMLParagraphElement);

/**
The graph's style registry, as the shell wants it. Every applier reports the fonts the next paint
has to wait for, because text is measured with canvas metrics.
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
    applyStored: () => {
        const applied = setActiveStyle(readStoredStyleId() ?? DEFAULT_STYLE_ID, false);
        return { fonts: applied.typography.fonts };
    },
    applyFromLink: (styleId) => {
        // A link without `s` means "use my own preference", and a `hashchange` must not undo a
        // style the viewer just picked in the menu — so only an explicit id is applied here.
        if (styleId === undefined) return { fonts: getActiveStyle().typography.fonts };
        const applied = setActiveStyle(styleId, false);
        return { fonts: applied.typography.fonts };
    },
    applyChosen: (id) => {
        const applied = setActiveStyle(id);
        return { fonts: applied.typography.fonts };
    },
    activeFonts: () => getActiveStyle().typography.fonts,
    onThemeChanged: () => {
        // The active style carries its own dark chrome tokens — rewrite them for the new mode.
        applyChromeVariables();
    },
};

const app = createBuilderApp<GraphModel, GraphEditor>({
    dom: {
        canvas,
        toolbar: toolbarElement,
        warning: warningBanner,
        themeButton,
        styleButton,
        styleMenu,
        shareButton,
        shareMenu,
        copyButton,
        exportPngButton,
        exportSvgButton,
    },
    model: builder,
    styles,
    createEditor: (handlers, dom) => createEditor(dom.toolbar, dom.canvas, handlers),
    writeUrl: (model, styleId) => writeStateToHash(model, styleId),
    loadModel: () => readHash(),
    invalidHashMessage:
        'The model data in the URL is invalid or from an incompatible version. The default model was loaded instead.',
    onExportPng: () => {
        pngPreview.show();
    },
    onExportSvg: () => {
        svgPreview.show();
    },
});

// --- Keyboard ----------------------------------------------------------------

globalThis.addEventListener('keydown', (event) => {
    if (pngDialog.dialog.open || svgDialog.dialog.open) return;
    const target = event.target as HTMLElement | null;
    const isTyping =
        target !== null &&
        (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);
    const key = event.key.toLowerCase();
    if (key === 'z' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        // Shift+Z redoes, matching the pyramid builder.
        if (event.shiftKey) app.redo();
        else app.undo();
        return;
    }
    if (key === 'y' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        app.redo();
        return;
    }
    if (isTyping) return;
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
        return;
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        app.editor().deleteSelected();
    } else if (event.key === 'Escape') {
        // Escape unwinds one layer at a time: an open menu, then the selection.
        const wasMenuOpen = app.dismissMenus();
        if (!wasMenuOpen) {
            app.editor().clearSelection();
        }
    }
});

// --- Export dialogs ----------------------------------------------------------

const PNG_SETTINGS_KEY = 'model-builders:png-export';
const SVG_SETTINGS_KEY = 'model-builders:svg-export';

/**
 * The graph builder's persisted dialog settings: the shared base plus its legend choice, and the PNG
 * width on top of that. The store, the guards and the PNG bounds come from `@repo/ui`.
 */
interface GraphExportSettings extends ExportSettingsBase {
    shouldIncludeLegend: boolean;
}

interface GraphPngSettings extends GraphExportSettings {
    width: number;
}

const pngStore = createExportSettingsStore<GraphPngSettings>({
    key: PNG_SETTINGS_KEY,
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
});

const svgStore = createExportSettingsStore<GraphExportSettings>({
    key: SVG_SETTINGS_KEY,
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
});

// --- PNG ---------------------------------------------------------------------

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
Run the PNG export, turning a failure into the warning banner instead of a rejected promise.
*/
async function runPngExport(settings: GraphPngSettings): Promise<void> {
    const scale = Math.min(10, Math.max(0.1, settings.width / currentPngSheet().width));
    try {
        await exportPng(app.model(), {
            filename: settings.filename,
            isDark: settings.theme === 'dark',
            scale,
            isTransparent: settings.isTransparent,
            shouldIncludeLegend: settings.shouldIncludeLegend,
        });
    } catch (error) {
        app.warn(`PNG export failed: ${String(error)}`);
    }
}

const pngPreview = createExportDialog<GraphPngSettings>(pngDialog, {
    extension: 'png',
    fallbackFilename: 'shift-left-right.png',
    loadSettings: () => pngStore.read(),
    saveSettings: (settings) => {
        pngStore.write(settings);
    },
    readCommon: (current, common) => ({
        ...current,
        filename: common.filename,
        isTransparent: common.isTransparent,
        theme: common.theme,
        shouldIncludeLegend: common.shouldIncludeLegend ?? current.shouldIncludeLegend,
        width: clampPngWidth(Number(pngWidthInput.value)),
    }),
    applyExtraSettings: (settings) => {
        pngWidthInput.value = String(settings.width);
    },
    onOptionsChanged: refreshPngPreview,
    onDownload: (settings) => {
        void runPngExport(settings);
    },
});

/**
Debounced rasterized preview; the refresher drops out-of-order and post-close results.
*/
const pngRefresher = createPreviewRefresher(
    pngPreview,
    () =>
        renderPngPreview(app.model(), {
            isDark: pngDialog.themeDarkRadio.checked,
            isTransparent: pngDialog.transparentInput.checked,
            shouldIncludeLegend: pngDialog.legendInput?.checked ?? false,
        }),
    () => {
        pngSizeHint.textContent = 'Preview unavailable — the download will still be attempted.';
    },
    150
);

function refreshPngPreview(): void {
    updatePngSizeHint();
    pngRefresher.refresh();
}

pngWidthInput.addEventListener('input', updatePngSizeHint);

// --- SVG ---------------------------------------------------------------------

const svgPreview = createExportDialog(svgDialog, {
    extension: 'svg',
    fallbackFilename: 'shift-left-right.svg',
    loadSettings: () => svgStore.read(),
    saveSettings: (settings) => {
        svgStore.write(settings);
    },
    readCommon: (current, common) => ({
        ...current,
        filename: common.filename,
        isTransparent: common.isTransparent,
        theme: common.theme,
        shouldIncludeLegend: common.shouldIncludeLegend ?? current.shouldIncludeLegend,
    }),
    onOptionsChanged: refreshSvgPreview,
    onDownload: (settings) => {
        void runSvgExport(settings);
    },
});

/**
Run the SVG export, turning a failure into the warning banner instead of a rejected promise.
*/
async function runSvgExport(settings: GraphExportSettings): Promise<void> {
    try {
        await exportSvg(app.model(), {
            filename: settings.filename,
            isDark: settings.theme === 'dark',
            isTransparent: settings.isTransparent,
            shouldIncludeLegend: settings.shouldIncludeLegend,
        });
    } catch (error) {
        app.warn(`SVG export failed: ${String(error)}`);
    }
}

const svgRefresher = createPreviewRefresher(
    svgPreview,
    async () => {
        const svgString = await buildSvgString(app.model(), {
            isDark: svgDialog.themeDarkRadio.checked,
            isTransparent: svgDialog.transparentInput.checked,
            shouldIncludeLegend: svgDialog.legendInput?.checked ?? false,
        });
        return new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    },
    () => {
        svgPreview.hidePreview();
    }
);

function refreshSvgPreview(): void {
    svgRefresher.refresh();
}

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
