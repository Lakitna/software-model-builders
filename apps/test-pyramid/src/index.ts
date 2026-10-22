/*
Dear reader,

This code was written with AI. It was optimized for implementation speed.
Be careful to keep your sanity while reading this code.

You have been warned.

Lakitna
*/

import { createEditor, type PyramidEditor } from './editor';
import { buildSvgString, exportPng, exportSvg, measurePngSheet, renderPngPreview } from './export';
import { ensureFontFaces, loadStyleFonts } from './fonts';
import { cloneModel, parseModel, PRESETS } from './model';
import {
    applyChromeVars as applyChromeVariables,
    getActiveStyle,
    getActiveStyleId,
    readStoredStyleId,
    setActiveStyle,
} from './style-state';
import { DEFAULT_STYLE_ID, STYLES } from './styles';
import { validateAllStyles } from './styles/validate';
import { initTheme, isDarkMode, toggleTheme } from './theme';
import { encodeModel, readHash, writeStateToHash } from './url-state';

initTheme();

const DEFAULT_MODEL = PRESETS[2];
const URL_SYNC_DELAY_MS = 250;
const HISTORY_LIMIT = 100;
const INVALID_HASH_MESSAGE =
    'The pyramid data in the URL is invalid or from an incompatible version. The default pyramid was loaded instead.';

function mustFind<T extends HTMLElement>(id: string, ElementType: new () => T): T {
    const element = document.querySelector(`#${CSS.escape(id)}`);
    if (!(element instanceof ElementType)) {
        throw new TypeError(`Required element #${id} is missing from the page`);
    }
    return element;
}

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
const pngDialog = mustFind('png-dialog', HTMLDialogElement);
const pngFilenameInput = mustFind('png-filename', HTMLInputElement);
const pngThemeLightRadio = mustFind('png-theme-light', HTMLInputElement);
const pngThemeDarkRadio = mustFind('png-theme-dark', HTMLInputElement);
const pngWidthInput = mustFind('png-width', HTMLInputElement);
const pngSizeHint = mustFind('png-size-hint', HTMLElement);
const pngPreviewImg = mustFind('png-preview-img', HTMLImageElement);
const pngPreviewStrip = mustFind('png-preview', HTMLElement);
const pngTransparentInput = mustFind('png-transparent', HTMLInputElement);
const pngCancelButton = mustFind('png-cancel', HTMLButtonElement);
const pngDownloadButton = mustFind('png-download', HTMLButtonElement);
const svgDialog = mustFind('svg-dialog', HTMLDialogElement);
const svgFilenameInput = mustFind('svg-filename', HTMLInputElement);
const svgThemeLightRadio = mustFind('svg-theme-light', HTMLInputElement);
const svgThemeDarkRadio = mustFind('svg-theme-dark', HTMLInputElement);
const svgTransparentInput = mustFind('svg-transparent', HTMLInputElement);
const svgPreviewImg = mustFind('svg-preview-img', HTMLImageElement);
const svgPreviewStrip = mustFind('svg-preview', HTMLElement);
const svgCancelButton = mustFind('svg-cancel', HTMLButtonElement);
const svgDownloadButton = mustFind('svg-download', HTMLButtonElement);

const runtimeState = {
    model: cloneModel(DEFAULT_MODEL.data),
    currentEncoded: '',
    hashStyleId: undefined as string | undefined,
    warningMessage: '',
    urlTimer: undefined as number | undefined,
    historyIndex: -1,
    pngPreviewTimer: undefined as number | undefined,
    pngPreviewToken: 0,
    svgPreviewToken: 0,
};

// --- Undo/redo history -----------------------------------------------------
const history: string[] = [];

function pushHistory(): void {
    const snapshot = JSON.stringify(runtimeState.model);
    if (history[runtimeState.historyIndex] === snapshot) return;
    history.splice(runtimeState.historyIndex + 1);
    history.push(snapshot);
    if (history.length > HISTORY_LIMIT) history.shift();
    runtimeState.historyIndex = history.length - 1;
}

function restoreHistory(index: number): void {
    const parsed = parseModel(JSON.parse(history[index]));
    if (parsed === undefined) return;
    runtimeState.historyIndex = index;
    Object.assign(runtimeState.model, parsed);
    render();
}

function undo(): void {
    if (runtimeState.historyIndex > 0) restoreHistory(runtimeState.historyIndex - 1);
}

function redo(): void {
    if (runtimeState.historyIndex < history.length - 1)
        restoreHistory(runtimeState.historyIndex + 1);
}

// --- Editor ----------------------------------------------------------------
const editor: PyramidEditor = createEditor(editorToolbar, pyramidContainer, {
    getModel: () => runtimeState.model,
    onCommit: () => {
        pushHistory();
        render();
    },
    onLive: () => {
        syncUrl();
    },
    undo,
    redo,
    canUndo: () => runtimeState.historyIndex > 0,
    canRedo: () => runtimeState.historyIndex < history.length - 1,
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
            void loadStyleFonts(applied).then(() => {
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
    } else if (hash.present) {
        Object.assign(runtimeState.model, cloneModel(DEFAULT_MODEL.data));
        runtimeState.warningMessage = INVALID_HASH_MESSAGE;
    } else {
        Object.assign(runtimeState.model, cloneModel(DEFAULT_MODEL.data));
        runtimeState.warningMessage = '';
    }
    history.length = 0;
    runtimeState.historyIndex = -1;
    pushHistory();
    // textWidth() measures with canvas metrics: gate the render on the real fonts of
    // the style we are about to draw — and only that style's (fonts load lazily).
    await loadStyleFonts(getActiveStyle());
    render();
}

async function copyLink(): Promise<void> {
    syncUrl(true);
    try {
        await navigator.clipboard.writeText(globalThis.location.href);
        flashButton('Copied!');
    } catch {
        flashButton('Copy failed');
    }
}

function flashButton(message: string): void {
    const original = copyButton.textContent;
    copyButton.textContent = message;
    copyButton.disabled = true;
    globalThis.setTimeout(() => {
        copyButton.textContent = original;
        copyButton.disabled = false;
    }, 1200);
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

// --- PNG export dialog ------------------------------------------------------

// Clicking the backdrop dismisses a dialog, like its Cancel button. The dialog
// element itself is only the click target when the click lands outside its content.
function closeOnBackdrop(dialog: HTMLDialogElement): void {
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });
}

// Settings persist in localStorage (filename, color mode, transparency, width) so
// the dialog opens exactly as the user left it, even across reloads.
const PNG_SETTINGS_KEY = 'test-pyramid-png-export';
const PNG_MIN_WIDTH = 120;
const PNG_MAX_WIDTH = 8000;
const PNG_DEFAULT_WIDTH = 1500;

interface PngSettings {
    filename: string;
    width: number;
    transparent: boolean;
    theme: 'light' | 'dark';
}

function clampPngWidth(value: number): number {
    return Number.isFinite(value)
        ? Math.min(PNG_MAX_WIDTH, Math.max(PNG_MIN_WIDTH, Math.round(value)))
        : PNG_DEFAULT_WIDTH;
}

function defaultPngSettings(): PngSettings {
    return {
        filename: 'test-pyramid.png',
        width: PNG_DEFAULT_WIDTH,
        transparent: false,
        theme: isDarkMode() ? 'dark' : 'light',
    };
}

function readPngSettings(): PngSettings {
    const fallback = defaultPngSettings();
    try {
        const raw = globalThis.localStorage.getItem(PNG_SETTINGS_KEY);
        if (raw === null) {
            return fallback;
        }
        const stored = JSON.parse(raw) as Partial<PngSettings>;
        return {
            filename:
                typeof stored.filename === 'string' && stored.filename.trim() !== ''
                    ? stored.filename
                    : fallback.filename,
            width:
                typeof stored.width === 'number' &&
                stored.width >= PNG_MIN_WIDTH &&
                stored.width <= PNG_MAX_WIDTH
                    ? clampPngWidth(stored.width)
                    : fallback.width,
            transparent: stored.transparent === true,
            theme:
                stored.theme === 'dark' || stored.theme === 'light' ? stored.theme : fallback.theme,
        };
    } catch {
        return fallback;
    }
}

function writePngSettings(settings: PngSettings): void {
    try {
        globalThis.localStorage.setItem(PNG_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
        // Private mode or quota — the dialog still works, just forgetful.
    }
}

const pngState = { settings: readPngSettings() };

function normalizeFilename(raw: string, fallback: string, extension: string): string {
    const cleaned = raw.trim().replaceAll(/[\\/:*?"<>|]/g, '');
    if (cleaned === '') {
        return fallback;
    }
    const suffix = `.${extension}`;
    return cleaned.toLowerCase().endsWith(suffix) ? cleaned : cleaned + suffix;
}

/**
Sheet size at scale 1 for the dialog's current color mode and transparency.
*/
function currentPngSheet(): { width: number; height: number } {
    return measurePngSheet(runtimeState.model, {
        isDark: pngThemeDarkRadio.checked,
        isTransparent: pngTransparentInput.checked,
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

/**
Release a preview's blob URL and reset the image, so a closed dialog holds no preview bytes.
*/
function clearPreview(img: HTMLImageElement): void {
    if (img.dataset.url !== undefined) {
        URL.revokeObjectURL(img.dataset.url);
        delete img.dataset.url;
    }
    img.removeAttribute('src');
    img.hidden = true;
}

// --- Live preview -------------------------------------------------------------

function schedulePngPreview(): void {
    globalThis.clearTimeout(runtimeState.pngPreviewTimer);
    runtimeState.pngPreviewTimer = globalThis.setTimeout(() => void updatePngPreview(), 150);
}

async function updatePngPreview(): Promise<void> {
    const token = ++runtimeState.pngPreviewToken;
    const isDark = pngThemeDarkRadio.checked;
    const isTransparent = pngTransparentInput.checked;
    try {
        const blob = await renderPngPreview(runtimeState.model, { isDark, isTransparent });
        if (token !== runtimeState.pngPreviewToken || !pngDialog.open) {
            return;
        }
        const url = URL.createObjectURL(blob);
        if (pngPreviewImg.dataset.url !== undefined) {
            URL.revokeObjectURL(pngPreviewImg.dataset.url);
        }
        pngPreviewImg.dataset.url = url;
        pngPreviewImg.src = url;
        pngPreviewImg.hidden = false;
    } catch {
        if (token === runtimeState.pngPreviewToken) {
            pngSizeHint.textContent = 'Preview unavailable — the download will still be attempted.';
        }
    }
}

// --- Dialog wiring --------------------------------------------------------------

function applyPngSettingsToUi(): void {
    pngFilenameInput.value = pngState.settings.filename;
    pngWidthInput.value = String(pngState.settings.width);
    pngTransparentInput.checked = pngState.settings.transparent;
    (pngState.settings.theme === 'dark' ? pngThemeDarkRadio : pngThemeLightRadio).checked = true;
}

function openPngDialog(): void {
    applyPngSettingsToUi();
    const sheet = currentPngSheet();
    reservePreviewHeight(pngPreviewStrip, pngPreviewHeight(sheet.width, sheet.height));
    pngDialog.showModal();
    pngFilenameInput.focus();
    pngFilenameInput.select();
    updatePngSizeHint();
    schedulePngPreview();
}

exportPngButton.addEventListener('click', () => {
    setShareMenuOpen(false);
    openPngDialog();
});

pngCancelButton.addEventListener('click', () => {
    pngDialog.close();
});

closeOnBackdrop(pngDialog);

// Every way of closing (Cancel, backdrop, Escape, download) releases the preview blob.
pngDialog.addEventListener('close', () => {
    clearPreview(pngPreviewImg);
});

for (const control of [pngTransparentInput, pngThemeLightRadio, pngThemeDarkRadio]) {
    control.addEventListener('change', () => {
        schedulePngPreview();
    });
}

// A width change only rescales the sheet — the preview image itself is identical,
// so just the dimension hint is refreshed.
pngWidthInput.addEventListener('input', updatePngSizeHint);

async function downloadPng(): Promise<void> {
    const settings: PngSettings = {
        filename: normalizeFilename(pngFilenameInput.value, 'test-pyramid.png', 'png'),
        width: clampPngWidth(Number(pngWidthInput.value)),
        transparent: pngTransparentInput.checked,
        theme: pngThemeDarkRadio.checked ? 'dark' : 'light',
    };
    pngState.settings = settings;
    writePngSettings(settings);
    const scale = pngExportScale(settings.width);
    pngDialog.close();
    try {
        await exportPng(runtimeState.model, {
            filename: settings.filename,
            isDark: settings.theme === 'dark',
            scale,
            isTransparent: settings.transparent,
        });
    } catch (error: unknown) {
        runtimeState.warningMessage = `PNG export failed: ${String(error)}`;
        warningBanner.hidden = false;
        warningBanner.textContent = runtimeState.warningMessage;
    }
}

pngDownloadButton.addEventListener('click', () => {
    void downloadPng();
});

// --- SVG export dialog --------------------------------------------------------

const SVG_SETTINGS_KEY = 'test-pyramid-svg-export';

interface SvgSettings {
    filename: string;
    transparent: boolean;
    theme: 'light' | 'dark';
}

function defaultSvgSettings(): SvgSettings {
    return {
        filename: 'test-pyramid.svg',
        transparent: false,
        theme: isDarkMode() ? 'dark' : 'light',
    };
}

function readSvgSettings(): SvgSettings {
    const fallback = defaultSvgSettings();
    try {
        const raw = globalThis.localStorage.getItem(SVG_SETTINGS_KEY);
        if (raw === null) {
            return fallback;
        }
        const stored = JSON.parse(raw) as Partial<SvgSettings>;
        return {
            filename:
                typeof stored.filename === 'string' && stored.filename.trim() !== ''
                    ? stored.filename
                    : fallback.filename,
            transparent: stored.transparent === true,
            theme:
                stored.theme === 'dark' || stored.theme === 'light' ? stored.theme : fallback.theme,
        };
    } catch {
        return fallback;
    }
}

function writeSvgSettings(settings: SvgSettings): void {
    try {
        globalThis.localStorage.setItem(SVG_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
        // Private mode or quota — the dialog still works, just forgetful.
    }
}

const svgState = { settings: readSvgSettings() };

// SVG is vector output: no rasterization step, so the preview is the exact export
// bytes wrapped in a blob URL. Font bytes are fetched on demand, so the rebuild is
// async; a token guard drops results from settings changes that were superseded.
async function updateSvgPreview(): Promise<void> {
    const token = ++runtimeState.svgPreviewToken;
    try {
        const svgString = await buildSvgString(runtimeState.model, {
            isDark: svgThemeDarkRadio.checked,
            isTransparent: svgTransparentInput.checked,
        });
        if (token !== runtimeState.svgPreviewToken || !svgDialog.open) {
            return; // a newer change (or a closed dialog) won
        }
        const url = URL.createObjectURL(
            new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
        );
        if (svgPreviewImg.dataset.url !== undefined) {
            URL.revokeObjectURL(svgPreviewImg.dataset.url);
        }
        svgPreviewImg.dataset.url = url;
        svgPreviewImg.src = url;
        svgPreviewImg.hidden = false;
    } catch {
        if (token === runtimeState.svgPreviewToken) {
            svgPreviewImg.hidden = true;
        }
    }
}

function openSvgDialog(): void {
    svgFilenameInput.value = svgState.settings.filename;
    svgTransparentInput.checked = svgState.settings.transparent;
    (svgState.settings.theme === 'dark' ? svgThemeDarkRadio : svgThemeLightRadio).checked = true;
    // The SVG and PNG previews draw the same sheet, so the same measurement gives its box.
    const sheet = measurePngSheet(runtimeState.model, {
        isDark: svgThemeDarkRadio.checked,
        isTransparent: svgTransparentInput.checked,
    });
    reservePreviewHeight(svgPreviewStrip, svgPreviewHeight(sheet.width, sheet.height));
    svgDialog.showModal();
    svgFilenameInput.focus();
    svgFilenameInput.select();
    void updateSvgPreview();
}

exportSvgButton.addEventListener('click', () => {
    setShareMenuOpen(false);
    openSvgDialog();
});

svgCancelButton.addEventListener('click', () => {
    svgDialog.close();
});

closeOnBackdrop(svgDialog);

svgDialog.addEventListener('close', () => {
    clearPreview(svgPreviewImg);
});

for (const control of [svgTransparentInput, svgThemeLightRadio, svgThemeDarkRadio]) {
    control.addEventListener('change', () => void updateSvgPreview());
}

async function downloadSvg(): Promise<void> {
    const settings: SvgSettings = {
        filename: normalizeFilename(svgFilenameInput.value, 'test-pyramid.svg', 'svg'),
        transparent: svgTransparentInput.checked,
        theme: svgThemeDarkRadio.checked ? 'dark' : 'light',
    };
    svgState.settings = settings;
    writeSvgSettings(settings);
    svgDialog.close();
    try {
        await exportSvg(runtimeState.model, {
            filename: settings.filename,
            isDark: settings.theme === 'dark',
            isTransparent: settings.transparent,
        });
    } catch (error: unknown) {
        runtimeState.warningMessage = `SVG export failed: ${String(error)}`;
        warningBanner.hidden = false;
        warningBanner.textContent = runtimeState.warningMessage;
    }
}

svgDownloadButton.addEventListener('click', () => {
    void downloadSvg();
});

// --- Keyboard shortcuts (WYSIWYG conventions) -------------------------------
document.addEventListener('keydown', (event: KeyboardEvent) => {
    if (pngDialog.open || svgDialog.open) {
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
