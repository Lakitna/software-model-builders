/**
 * Persisted export-dialog settings. The store plumbing (JSON round-trips behind a guarded
 * localStorage, field-by-field validation against fresh defaults) is shared; each app keeps its
 * own settings shape and validator — the graph builder adds `includeLegend`, the pyramid builder
 * adds `width`. Storage keys are unified site-wide (D8: `model-builders:png-export`,
 * `model-builders:svg-export`); per the deliberate-exceptions list there is no migration from
 * the old per-app keys — unknown/absent values simply fall back to defaults.
 */

export interface ExportSettingsBase {
    filename: string;
    transparent: boolean;
    theme: 'light' | 'dark';
}

export const PNG_MIN_WIDTH = 120;
export const PNG_MAX_WIDTH = 8000;
export const PNG_DEFAULT_WIDTH = 1500;

export function clampPngWidth(value: number): number {
    return Number.isFinite(value)
        ? Math.min(PNG_MAX_WIDTH, Math.max(PNG_MIN_WIDTH, Math.round(value)))
        : PNG_DEFAULT_WIDTH;
}

function readJson(key: string): Record<string, unknown> | undefined {
    try {
        const raw = globalThis.localStorage.getItem(key);
        if (raw === null) return undefined;
        const parsed = JSON.parse(raw) as unknown;
        return typeof parsed === 'object' && parsed !== null
            ? (parsed as Record<string, unknown>)
            : undefined;
    } catch {
        return undefined;
    }
}

function writeJson(key: string, value: unknown): void {
    try {
        globalThis.localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Private mode or quota — the dialog still works, just forgetful.
    }
}

export function textOr(stored: unknown, fallback: string): string {
    return typeof stored === 'string' && stored.trim() !== '' ? stored : fallback;
}

/**
Whether the stored value is a boolean — the guard for the boolean settings.
*/
export function isStoredBoolean(stored: unknown): stored is boolean {
    return typeof stored === 'boolean';
}

export function themeOr(stored: unknown, fallback: 'light' | 'dark'): 'light' | 'dark' {
    return stored === 'dark' || stored === 'light' ? stored : fallback;
}

/**
A localStorage-backed settings object, validated field-by-field against fresh defaults.
*/
export interface SettingsStore<T> {
    read(): T;
    write(settings: T): void;
}

export function createStore<T extends ExportSettingsBase>(
    key: string,
    defaults: () => T,
    validate: (stored: Record<string, unknown>, fallback: T) => Partial<T>
): SettingsStore<T> {
    return {
        read(): T {
            const fallback = defaults();
            const stored = readJson(key);
            return stored === undefined ? fallback : { ...fallback, ...validate(stored, fallback) };
        },
        write(settings: T): void {
            writeJson(key, settings);
        },
    };
}
