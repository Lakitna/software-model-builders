/*
Dear reader,

This code was written with AI. It was optimized for implementation speed.
Be careful to keep your sanity while reading this code.

You have been warned.

Lakitna
*/

import { ensureFontFaces, loadStyleFonts } from '@repo/fonts';
import { initTheme, isDarkMode, toggleTheme } from '@repo/theme';
import {
    clampPngWidth,
    collectDialogElements,
    createExportDialog,
    createExportSettingsStore,
    createPreviewRefresher,
    flashButton,
    mustFind,
    PNG_DEFAULT_WIDTH,
    pngWidthOr,
    SnapshotHistory,
    validateExportSettings,
    type ExportSettingsBase,
} from '@repo/ui';
import { builder } from './builder';
import { createEditor, type PyramidEditor } from './editor';
import { buildSvgString, exportPng, exportSvg, measurePngSheet, renderPngPreview } from './export';
import {
    applyChromeVars as applyChromeVariables,
    getActiveStyle,
    getActiveStyleId,
    readStoredStyleId,
    setActiveStyle,
} from './style-state';
import { DEFAULT_STYLE_ID, STYLES } from './styles';
import { validateAllStyles } from './styles/validate';
import { encodeModel, readHash, writeStateToHash } from './url-state';

initTheme();

const defaultModel = builder.createDefaultModel();
const URL_SYNC_DELAY_MS = 250;
const INVALID_HASH_MESSAGE =
    'The pyramid data in the URL is invalid or from an incompatible version. The default pyramid was loaded instead.';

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

const runtimeState = {
    model: builder.cloneModel(defaultModel),
    currentEncoded: '',
    hashStyleId: undefined as string | undefined,
    warningMessage: '',
    urlTimer: undefined as number | undefined,
};

// --- Undo/redo history -----------------------------------------------------
// The snapshot machinery is shared (`@repo/ui`); the pyramid keeps its stable model object and
// `Object.assign`s the restored state into it (the graph builder replaces its object instead).
const history = new SnapshotHistory((raw: unknown) => builder.parseModel(raw));

function undo(): void {
    const restored = history.step(-1);
    if (restored === undefined) return;
    Object.assign(runtimeState.model, restored);
    render();
}

function redo(): void {
    const restored = history.step(1);
    if (restored === undefined) return;
    Object.assign(runtimeState.model, restored);
    render();
}

// --- Editor ----------------------------------------------------------------
const editor: PyramidEditor = createEditor(editorToolbar, pyramidContainer, {
    getModel: () => runtimeState.model,
    onCommit: () => {
        history.push(runtimeState.model);
        render();
    },
    onLive: () => {
        syncUrl();
    },
    undo,
    redo,
    canUndo: () => history.canUndo(),
    canRedo: () => history.canRedo(),
});

function syncUrl(isImmediate = false): void {
    if (runtimeState.urlTimer !== undefined) {
        globalThis.clearTimeout(runtimeState.urlTimer);
        runtimeState.urlTimer = undefined;
    }
    const write = (): void => {
        const styleId = getActiveStyleId();
        runtimeState.currentEncoded = writeStateToHash(runtimeState.model, styleId);
        // Mirrors writeStateToHash: the default style is omitted from the URL.
        runtimeState.hashStyleId = styleId === DEFAULT_STYLE_ID ? undefined : styleId;
    };
    if (isImmediate) {
        write();
        return;
    }
    runtimeState.urlTimer = globalThis.setTimeout(() => {
        runtimeState.urlTimer = undefined;
        write();
    }, URL_SYNC_DELAY_MS);
}

function render(): void {
    warningBanner.hidden = runtimeState.warningMessage === '';
    warningBanner.textContent = runtimeState.warningMessage;

    updateThemeButton();
    renderStyleMenu();
    editor.render();
    syncUrl();
}

function updateThemeButton(): void {
    const isDark = isDarkMode();
    themeButton.textContent = isDark ? '☀️' : '🌙';
    // Name and tooltip both state the action the button performs next.
    const action = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    themeButton.title = action;
    themeButton.setAttribute('aria-label', action);
}

themeButton.addEventListener('click', () => {
    toggleTheme();
    applyChromeVariables(); // the active style's chrome tokens follow the theme
    updateThemeButton();
    renderStyleMenu(); // the swatches show each style's palette for the current theme
    editor.render(); // re-render the canvas with the new palette
});

// --- Style selector ------------------------------------------------------------

function setStyleMenuOpen(isOpen: boolean): void {
    styleMenu.hidden = !isOpen;
    styleButton.setAttribute('aria-expanded', String(isOpen));
}

function renderStyleMenu(): void {
    const activeId = getActiveStyleId();
    const isDark = isDarkMode();
    styleMenu.textContent = '';
    for (const style of STYLES) {
        const item = document.createElement('button');
        item.type = 'button';
        if (style.id === activeId) item.classList.add('active');
        const swatches = document.createElement('span');
        swatches.className = 'style-swatches';
        const palette = isDark ? style.layers.palette.dark : style.layers.palette.light;
        for (const color of palette.slice(0, 4)) {
            const swatch = document.createElement('span');
            swatch.className = 'style-swatch';
            swatch.style.background = color;
            swatches.append(swatch);
        }
        const name = document.createElement('span');
        name.textContent = style.name;
        item.append(swatches, name);
        item.addEventListener('click', () => {
            const applied = setActiveStyle(style.id);
            setStyleMenuOpen(false);
            render();
            // Re-render once the new style's fonts are confirmed loaded (metrics!).
            void loadStyleFonts(applied.typography.fonts).then(() => {
                render();
            });
        });
        styleMenu.append(item);
    }
    styleButton.textContent = `Style: ${getActiveStyle().name} ▾`;
}

styleButton.addEventListener('click', () => {
    setStyleMenuOpen(Boolean(styleMenu.hidden));
});

async function loadFromHash(): Promise<void> {
    const hash = readHash();
    runtimeState.hashStyleId = hash.styleId;
    // A link carries its author's style. It wins for this page load but never overwrites the
    // viewer's own stored preference. A link without `s` means "use my own preference", so
    // deleting the parameter restores it — symmetric with adding one.
    setActiveStyle(hash.styleId ?? readStoredStyleId() ?? DEFAULT_STYLE_ID, false);
    if (hash.model !== undefined) {
        Object.assign(runtimeState.model, hash.model);
        runtimeState.warningMessage = '';
    } else if (hash.isPresent) {
        Object.assign(runtimeState.model, builder.cloneModel(defaultModel));
        runtimeState.warningMessage = INVALID_HASH_MESSAGE;
    } else {
        Object.assign(runtimeState.model, builder.cloneModel(defaultModel));
        runtimeState.warningMessage = '';
    }
    history.reset(runtimeState.model);
    // textWidth() measures with canvas metrics: gate the render on the real fonts of
    // the style we are about to draw — and only that style's (fonts load lazily).
    await loadStyleFonts(getActiveStyle().typography.fonts);
    render();
}

async function copyLink(): Promise<void> {
    syncUrl(true);
    try {
        await navigator.clipboard.writeText(globalThis.location.href);
        flashButton(copyButton, 'Copied!');
    } catch {
        flashButton(copyButton, 'Copy failed');
    }
}

function setShareMenuOpen(isOpen: boolean): void {
    shareMenu.hidden = !isOpen;
    shareButton.setAttribute('aria-expanded', String(isOpen));
}

shareButton.addEventListener('click', () => {
    setShareMenuOpen(Boolean(shareMenu.hidden));
});

document.addEventListener('pointerdown', (event: PointerEvent) => {
    const target = event.target;
    const isInside = (selector: string): boolean =>
        target instanceof Element && target.closest(selector) !== null;
    if (!shareMenu.hidden && !isInside('.share-wrap')) {
        setShareMenuOpen(false);
    }
    if (!styleMenu.hidden && !isInside('.style-wrap')) {
        setStyleMenuOpen(false);
    }
});

copyButton.addEventListener('click', () => {
    void copyLink().then(() => {
        setShareMenuOpen(false);
    });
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
    return measurePngSheet(runtimeState.model, {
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
        await exportPng(runtimeState.model, {
            filename: settings.filename,
            isDark: settings.theme === 'dark',
            scale: pngExportScale(settings.width),
            isTransparent: settings.isTransparent,
        });
    } catch (error: unknown) {
        runtimeState.warningMessage = `PNG export failed: ${String(error)}`;
        warningBanner.hidden = false;
        warningBanner.textContent = runtimeState.warningMessage;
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
        renderPngPreview(runtimeState.model, {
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

exportPngButton.addEventListener('click', () => {
    setShareMenuOpen(false);
    pngPreview.show();
});

// --- SVG export dialog --------------------------------------------------------

/**
Run the SVG export, turning a failure into the warning banner instead of a rejected promise.
*/
async function runSvgExport(settings: ExportSettingsBase): Promise<void> {
    try {
        await exportSvg(runtimeState.model, {
            filename: settings.filename,
            isDark: settings.theme === 'dark',
            isTransparent: settings.isTransparent,
        });
    } catch (error: unknown) {
        runtimeState.warningMessage = `SVG export failed: ${String(error)}`;
        warningBanner.hidden = false;
        warningBanner.textContent = runtimeState.warningMessage;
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
        const sheet = measurePngSheet(runtimeState.model, {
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
        const svgString = await buildSvgString(runtimeState.model, {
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

exportSvgButton.addEventListener('click', () => {
    setShareMenuOpen(false);
    svgPreview.show();
});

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
        if (event.shiftKey) redo();
        else undo();
    } else if (key === 'y' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        redo();
    } else if (key === 'delete' || key === 'backspace') {
        if (editor.didDeleteSelected()) {
            event.preventDefault();
        }
    } else if (key === 'escape') {
        if (!styleMenu.hidden) {
            setStyleMenuOpen(false);
        } else if (shareMenu.hidden) {
            editor.clearSelection();
        } else {
            setShareMenuOpen(false);
        }
    }
});

globalThis.addEventListener('hashchange', () => {
    const hash = readHash();
    const encoded = hash.model === undefined ? '' : encodeModel(hash.model);
    const isStyleChanged = hash.styleId !== runtimeState.hashStyleId;
    if (!isStyleChanged && encoded === runtimeState.currentEncoded) {
        return; // our own URL update or an equivalent hash
    }
    void loadFromHash();
});

// --- Boot ----------------------------------------------------------------------

// Viewer's stored preference first; a style in the URL overrides it in loadFromHash().
setActiveStyle(readStoredStyleId() ?? DEFAULT_STYLE_ID, false);
// Only the active style's @font-face rules go in at boot — other styles' faces are
// injected (and fetched) lazily when loadStyleFonts runs for them on first switch.
ensureFontFaces(getActiveStyle().typography.fonts);

async function boot(): Promise<void> {
    if (globalThis.location.search.includes('validate-styles')) {
        const issues = validateAllStyles();
        console[issues.length === 0 ? 'log' : 'warn'](
            issues.length === 0 ? 'style validation: all styles pass' : issues
        );
    }
    // textWidth() measures with canvas metrics: gate the first render on the real fonts.
    await loadFromHash();
    // Fonts for the other styles load lazily on first switch (render + re-render once
    // loaded) — boot never downloads more than the active style's few woff2 files.
}

void boot();
