/**
 * `@repo/ui` public surface (JIT internal package — PLAN.md §6.6). Chrome/behavior utilities
 * only: no domain rendering (that is `@repo/svg` and the apps), no style data (`@repo/styles`).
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

export {
    clampPngWidth,
    createStore,
    isStoredBoolean,
    PNG_DEFAULT_WIDTH,
    PNG_MAX_WIDTH,
    PNG_MIN_WIDTH,
    textOr,
    themeOr,
} from './settings';
export type { ExportSettingsBase, SettingsStore } from './settings';

export { startGesture } from './gesture';
export type { GestureOptions, GestureState } from './gesture';

export { rasterizeSheet, triggerDownload } from './export';
export type { PngSheet, RasterizeOptions } from './export';

export { collectDialogElements, createExportDialog, createPreviewRefresher } from './export-dialog';
export type {
    CommonExportValues,
    DialogElements,
    ExportDialogOptions,
    PreviewTarget,
} from './export-dialog';
