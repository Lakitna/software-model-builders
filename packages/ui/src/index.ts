/**
 * `@repo/ui` public surface. Chrome/behavior utilities only — no domain rendering, no style data.
 */
export {
    closeOnBackdrop,
    flashButton,
    makeCheck,
    makeElement,
    mustFind,
    normalizeFilename,
} from './ui';

export { HISTORY_LIMIT, SnapshotHistory } from './history';

export { createModelHistory } from './model-history';
export type { ModelHistory, ModelHistoryOptions } from './model-history';

export { createBuilderEntry } from './builder-entry';
export type { EntryHost } from './builder-entry';

export { defineBuilderManifest } from './builder-manifest';
export type {
    BuilderManifest,
    BuilderManifestMeta,
    ExportCheckbox,
    ExportSheet,
} from './builder-manifest';

export { bindKeymap, defineKeymap } from './keymap';
export type { KeyBinding } from './keymap';

export { createBuilderApp } from './builder-app';
export type {
    BuilderApp,
    BuilderAppDom,
    BuilderAppDomIds,
    BuilderAppOptions,
    BuilderStyles,
    EditableApp,
    EditorHandlers,
    FontFaceKey,
    ShortcutOptions,
} from './builder-app';

export { createThemeToggle } from './theme-toggle';
export type { ThemeToggle } from './theme-toggle';

export { createUrlSync } from './url-sync';
export type { UrlSync } from './url-sync';

export { createHashState } from './hash-state';
export type { HashReadResult, HashState, HashStateOptions } from './hash-state';

export { createBuilderStyles } from './builder-styles';
export type { BuilderStylesSource, RegistryStyle } from './builder-styles';

export { createBuilderStyleState } from './builder-style-state';
export type { BuilderStyleState, BuilderStyleStateOptions } from './builder-style-state';

export { createStyleState, pickStyleId, STYLE_STORAGE_KEY } from './style-state';
export type { StyleState, StyleStateOptions, ThemedStyle } from './style-state';

export { createExportPanel } from './export-panel';
export type {
    ExportPanel,
    ExportPanelOptions,
    ExportRenderOptions,
    PanelSettings,
} from './export-panel';

export { createShareMenu } from './share-menu';
export type { ShareMenuOptions } from './share-menu';

export { createDropdownMenu, dismissMenusOnOutsidePointer, renderMenuEntries } from './chrome';
export type { DropdownMenu, MenuEntry, MenuTrigger } from './chrome';

export { createColorPicker } from './color-picker';
export { MODEL_STORAGE_KEY } from './color-picker/model';
export type {
    ColorPicker,
    ColorPickerAlpha,
    ColorPickerAnchor,
    ColorPickerFills,
    ColorPickerOptions,
} from './color-picker';
export { createShapeFillControls } from './fill-controls';
export type { ShapeFillControls, ShapeFillHost } from './fill-controls';
export { createInlineTextEditor } from './inline-text';
export type { InlineTextEditor, InlineTextEditorOptions, InlineTextField } from './inline-text';
export { createPresetPicker } from './preset-picker';
export type { PresetPickerEntry, PresetPickerOptions } from './preset-picker';

export { createHistoryControls, createToolbar } from './toolbar';
export type { HistoryControls, Toolbar, ToolbarHistory, ToolbarOptions } from './toolbar';

export { createToolbarComposer } from './toolbar-composer';
export type { ToolbarComposer, ToolbarComposerOptions } from './toolbar-composer';

export { runStyleValidationOnRequest } from './style-validation';

export { createAppExportPanels } from './app-export-panels';
export type { AppExportPanelsOptions } from './app-export-panels';
export {
    clampPngWidth,
    createExportSettingsStore,
    isStoredBoolean,
    PNG_DEFAULT_WIDTH,
    PNG_MAX_WIDTH,
    PNG_MIN_WIDTH,
    pngWidthOr,
    textOr,
    themeOr,
    validateExportSettings,
} from './settings';
export type { ExportSettingsBase, SettingsStore } from './settings';

export { startGesture } from './gesture';
export type { GestureOptions, GestureState } from './gesture';

export { createCanvasPointer, pressCandidate } from './canvas-pointer';
export type {
    CanvasPointer,
    CanvasPointerOptions,
    CaptureDragHandlers,
    PointerCandidate,
    PressControl,
    PressEditor,
} from './canvas-pointer';

export { rasterizeSheet, triggerDownload } from './export';
export type { PngSheet, RasterizeOptions } from './export';

export { createSheetExporter } from './sheet-export';
export type {
    ExporterStyle,
    ExportFormat,
    RenderedSheet,
    SheetExporter,
    SheetExporterOptions,
    SheetRenderRequest,
} from './sheet-export';

export { createSheetExportPanels, PNG_SETTINGS_KEY, SVG_SETTINGS_KEY } from './sheet-export-panels';
export type {
    PngPanelSettings,
    SheetExportPanels,
    SheetExportPanelsOptions,
    SheetExportSettings,
} from './sheet-export-panels';

export { PNG_MAX_SCALE, PNG_MIN_SCALE, pngExportSize, pngScaleForWidth } from './png-size';
export type { PixelSize } from './png-size';

export {
    PREVIEW_STRIP,
    rasterPreviewHeight,
    reservePreviewHeight,
    vectorPreviewHeight,
} from './preview-strip';
export type { PreviewStripMetrics } from './preview-strip';

export { collectDialogElements, createExportDialog, createPreviewRefresher } from './export-dialog';
export type {
    CommonExportValues,
    DialogElements,
    ExportDialogOptions,
    PreviewTarget,
} from './export-dialog';
