/**
 * Shift-left-right's export-dialog settings. The store plumbing, guards and PNG bounds are shared
 * (`@repo/ui`, PLAN.md §6.6); this file keeps only the graph builder's shape — the base plus
 * `includeLegend`, and PNG's `width` — and its validators. Storage keys are site-wide (D8); per
 * the deliberate-exceptions list there is no migration from the old per-app keys.
 */
import {
    clampPngWidth,
    createStore,
    isStoredBoolean,
    PNG_MAX_WIDTH,
    PNG_MIN_WIDTH,
    textOr,
    themeOr,
    type SettingsStore,
    type ExportSettingsBase as SharedExportSettings,
} from '@repo/ui';

export { clampPngWidth, PNG_DEFAULT_WIDTH, PNG_MAX_WIDTH, PNG_MIN_WIDTH } from '@repo/ui';

export interface ExportSettingsBase extends SharedExportSettings {
    includeLegend: boolean;
}

export interface PngSettings extends ExportSettingsBase {
    width: number;
}

function validateBase(
    stored: Record<string, unknown>,
    fallback: ExportSettingsBase
): Partial<ExportSettingsBase> {
    return {
        filename: textOr(stored.filename, fallback.filename),
        transparent: isStoredBoolean(stored.transparent)
            ? stored.transparent
            : fallback.transparent,
        includeLegend: isStoredBoolean(stored.includeLegend)
            ? stored.includeLegend
            : fallback.includeLegend,
        theme: themeOr(stored.theme, fallback.theme),
    };
}

export function createSvgSettingsStore(
    key: string,
    defaults: () => ExportSettingsBase
): SettingsStore<ExportSettingsBase> {
    return createStore(key, defaults, validateBase);
}

export function createPngSettingsStore(
    key: string,
    defaults: () => PngSettings
): SettingsStore<PngSettings> {
    return createStore(key, defaults, (stored, fallback) => {
        const base = validateBase(stored, fallback);
        const width = stored.width;
        const isValidWidth =
            typeof width === 'number' && width >= PNG_MIN_WIDTH && width <= PNG_MAX_WIDTH;
        return { ...base, width: isValidWidth ? clampPngWidth(width) : fallback.width };
    });
}
