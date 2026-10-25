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
    mustFind,
    PNG_DEFAULT_WIDTH,
    pngWidthOr,
    validateExportSettings,
    type BuilderStyles,
    type ExportSettingsBase,
} from '@repo/ui';
import { builder } from './builder';
import { createEditor, type PyramidEditor } from './editor';
import { buildSvgString, exportPng, exportSvg, measurePngSheet, renderPngPreview } from './export';
import type { PyramidModel } from './model';
import {
    applyChromeVars as applyChromeVariables,
    getActiveStyle,
    getActiveStyleId,
    readStoredStyleId,
    setActiveStyle,
} from './style-state';
import { DEFAULT_STYLE_ID, STYLES } from './styles';
import { validateAllStyles } from './styles/validate';
import { readHash, writeStateToHash } from './url-state';

const pyramidContainer = mustFind('pyramid-container', HTMLElement);
const editorToolbar = mustFind('editor-toolbar', HTMLElement);
const warningBanner = mustFind('warning', HTMLElement);
const copyButton = mustFind('btn-copy-link', HTMLButtonElement);
const exportSvgButton = mustFind('btn-export-svg', HTMLButtonElement);
const exportPngButton = mustFind('btn-export-png', HTMLButtonElement);
const shareButton = mustFind('btn-share', HTMLButtonElement);
const shareMenu = mustFind('share-menu', HTMLElement);
const themeButton = mustFind('btn-theme', HTMLButtonElement);
const styleButton = mustFind('btn-style', HTMLButtonElement);
const styleMenu = mustFind('style-menu', HTMLElement);

// The dialogs' own controls (file name, color mode, transparency, preview image, buttons) are
// looked up by the shared kit; only what this app adds to them lives here.
const pngDialog = collectDialogElements('png');
const svgDialog = collectDialogElements('svg');
const pngWidthInput = mustFind('png-width', HTMLInputElement);
const pngSizeHint = mustFind('png-size-hint', HTMLElement);
const pngPreviewStrip = mustFind('png-preview', HTMLElement);
const svgPreviewStrip = mustFind('svg-preview', HTMLElement);

/**
The pyramid's style registry, as the shell wants it. Every applier reports the fonts the next paint
has to wait for, because text is measured with canvas metrics.
*/
const styles: BuilderStyles = {
    entries: (isDark) =>
        STYLES.map((style) => ({
            id: style.id,
            name: style.name,
            swatches: (isDark ? style.layers.palette.dark : style.layers.palette.light).slice(0, 4),
        })),
    activeId: () => getActiveStyleId(),
    activeLabel: () => `Style: ${getActiveStyle().name} ▾`,
    applyStored: () => {
        const applied = setActiveStyle(readStoredStyleId() ?? DEFAULT_STYLE_ID, false);
        return { fonts: applied.typography.fonts };
    },
    applyFromLink: (styleId) => {
        // A link carries its author's style. It wins for this page load but never overwrites the
        // viewer's own stored preference. A link without `s` means "use my own preference", so
        // deleting the parameter restores it — symmetric with adding one.
        const applied = setActiveStyle(styleId ?? readStoredStyleId() ?? DEFAULT_STYLE_ID, false);
        return { fonts: applied.typography.fonts };
    },
    applyChosen: (id) => {
        const applied = setActiveStyle(id);
        return { fonts: applied.typography.fonts };
    },
    activeFonts: () => getActiveStyle().typography.fonts,
    onThemeChanged: () => {
        applyChromeVariables(); // the active style's chrome tokens follow the theme
    },
};

const app = createBuilderApp<PyramidModel, PyramidEditor>({
    dom: {
        canvas: pyramidContainer,
        toolbar: editorToolbar,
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
        'The pyramid data in the URL is invalid or from an incompatible version. The default pyramid was loaded instead.',
    onExportPng: () => {
        pngPreview.show();
    },
    onExportSvg: () => {
        svgPreview.show();
    },
});

// --- Export dialogs ---------------------------------------------------------
// The store, the dialog plumbing and the preview refresher are shared (`@repo/ui`). This app adds
// two things of its own: the PNG width field, and a preview-height reservation that keeps the
// dialog from growing under the pointer while the first preview renders.
//
// Settings persist in localStorage (filename, color mode, transparency, width) so the dialog opens
// exactly as the user left it, even across reloads. The keys are site-wide, so a choice survives a
// reload.
const PNG_SETTINGS_KEY = 'model-builders:png-export';
const SVG_SETTINGS_KEY = 'model-builders:svg-export';

interface PngSettings extends ExportSettingsBase {
    width: number;
}

const pngStore = createExportSettingsStore<PngSettings>({
    key: PNG_SETTINGS_KEY,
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
});

const svgStore = createExportSettingsStore<ExportSettingsBase>({
    key: SVG_SETTINGS_KEY,
    defaults: () => ({
        filename: 'test-pyramid.svg',
        isTransparent: false,
        theme: isDarkMode() ? 'dark' : 'light',
    }),
    validate: validateExportSettings,
});

/**
Sheet size at scale 1 for the dialog's current color mode and transparency.
*/
function currentPngSheet(): { width: number; height: number } {
    return measurePngSheet(app.model(), {
        isDark: pngDialog.themeDarkRadio.checked,
        isTransparent: pngDialog.transparentInput.checked,
    });
}

// `.modal-preview` is a border-box strip: 14px padding all round plus a 1px bottom border, and its
// image is capped at 320 × 240. Keep these in sync with styles.css.
const PREVIEW_MAX_WIDTH = 320;
const PREVIEW_MAX_HEIGHT = 240;
const PREVIEW_MIN_STRIP_HEIGHT = 150;
const PREVIEW_STRIP_CHROME = 14 * 2 + 1;

/**
Give the preview strip the height its image will need, before that image exists.

The preview only arrives once the async (and debounced) render finishes; until then the strip sits
at its 150px placeholder. Because the dialog is vertically centred, the arrival grows the dialog and
pushes every control below it down — a click aimed at Cancel in that window lands above the button.
Reserving the finished height keeps the layout fixed from the first frame and never makes the dialog
larger than it would have become on its own.
*/
function reservePreviewHeight(strip: HTMLElement, imageHeight: number): void {
    const height = Math.max(PREVIEW_MIN_STRIP_HEIGHT, imageHeight + PREVIEW_STRIP_CHROME);
    strip.style.minHeight = `${String(height)}px`;
}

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

// --- PNG export dialog --------------------------------------------------------

/**
Run the PNG export, turning a failure into the warning banner instead of a rejected promise.
*/
async function runPngExport(settings: PngSettings): Promise<void> {
    try {
        await exportPng(app.model(), {
            filename: settings.filename,
            isDark: settings.theme === 'dark',
            scale: pngExportScale(settings.width),
            isTransparent: settings.isTransparent,
        });
    } catch (error: unknown) {
        app.warn(`PNG export failed: ${String(error)}`);
    }
}

const pngPreview = createExportDialog<PngSettings>(pngDialog, {
    extension: 'png',
    fallbackFilename: 'test-pyramid.png',
    loadSettings: () => pngStore.read(),
    saveSettings: (settings) => {
        pngStore.write(settings);
    },
    readCommon: (current, common) => ({
        ...current,
        filename: common.filename,
        isTransparent: common.isTransparent,
        theme: common.theme,
        width: clampPngWidth(Number(pngWidthInput.value)),
    }),
    applyExtraSettings: (settings) => {
        pngWidthInput.value = String(settings.width);
    },
    onBeforeOpen: () => {
        const sheet = currentPngSheet();
        reservePreviewHeight(pngPreviewStrip, pngPreviewHeight(sheet.width, sheet.height));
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

// A width change only rescales the sheet — the preview image itself is identical,
// so just the dimension hint is refreshed.
pngWidthInput.addEventListener('input', updatePngSizeHint);

// --- SVG export dialog --------------------------------------------------------

/**
Run the SVG export, turning a failure into the warning banner instead of a rejected promise.
*/
async function runSvgExport(settings: ExportSettingsBase): Promise<void> {
    try {
        await exportSvg(app.model(), {
            filename: settings.filename,
            isDark: settings.theme === 'dark',
            isTransparent: settings.isTransparent,
        });
    } catch (error: unknown) {
        app.warn(`SVG export failed: ${String(error)}`);
    }
}

const svgPreview = createExportDialog<ExportSettingsBase>(svgDialog, {
    extension: 'svg',
    fallbackFilename: 'test-pyramid.svg',
    loadSettings: () => svgStore.read(),
    saveSettings: (settings) => {
        svgStore.write(settings);
    },
    readCommon: (current, common) => ({
        ...current,
        filename: common.filename,
        isTransparent: common.isTransparent,
        theme: common.theme,
    }),
    onBeforeOpen: () => {
        // The SVG and PNG previews draw the same sheet, so the same measurement gives its box.
        const sheet = measurePngSheet(app.model(), {
            isDark: svgDialog.themeDarkRadio.checked,
            isTransparent: svgDialog.transparentInput.checked,
        });
        reservePreviewHeight(svgPreviewStrip, svgPreviewHeight(sheet.width, sheet.height));
    },
    onOptionsChanged: refreshSvgPreview,
    onDownload: (settings) => {
        void runSvgExport(settings);
    },
});

/**
SVG is vector output: no rasterization step, so the preview is the exact export bytes wrapped in a
blob URL. Font bytes are fetched on demand, so the rebuild is async; the refresher drops results
from settings changes that were superseded.
*/
const svgRefresher = createPreviewRefresher(
    svgPreview,
    async () => {
        const svgString = await buildSvgString(app.model(), {
            isDark: svgDialog.themeDarkRadio.checked,
            isTransparent: svgDialog.transparentInput.checked,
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

// --- Keyboard shortcuts (WYSIWYG conventions) -------------------------------
document.addEventListener('keydown', (event: KeyboardEvent) => {
    if (pngPreview.isOpen() || svgPreview.isOpen()) {
        return; // the modal owns its keys (ESC closes it natively)
    }
    const target = event.target as HTMLElement | null;
    const isTyping =
        target !== null &&
        (target instanceof HTMLInputElement ||
            target instanceof HTMLTextAreaElement ||
            target.isContentEditable);
    if (isTyping) {
        return;
    }
    const key = event.key.toLowerCase();
    if (key === 'z' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        if (event.shiftKey) app.redo();
        else app.undo();
    } else if (key === 'y' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        app.redo();
    } else if (key === 'delete' || key === 'backspace') {
        if (app.editor().didDeleteSelected()) {
            event.preventDefault();
        }
    } else if (key === 'escape') {
        // Escape unwinds one layer at a time: an open menu, then the selection.
        const wasMenuOpen = app.dismissMenus();
        if (!wasMenuOpen) {
            app.editor().clearSelection();
        }
    }
});

// --- Boot ----------------------------------------------------------------------

// Dev hook: `?validate-styles` logs every style's WCAG contrast issues to the console.
if (globalThis.location.search.includes('validate-styles')) {
    const issues = validateAllStyles();
    console[issues.length === 0 ? 'log' : 'warn'](
        issues.length === 0 ? 'style validation: all styles pass' : issues
    );
}

void app.start();
