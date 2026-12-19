/**
 * Persisted export-dialog settings. The store plumbing (JSON round-trips behind a guarded
 * localStorage, field-by-field validation against fresh defaults) is shared; the dialogs' shape and
 * validator live in `sheet-export-panels.ts` — the PNG panel always persists `width`, and both
 * panels persist each export option (`shouldIncludeTitle`, `shouldIncludeDescription`,
 * `shouldIncludeLegend`) only when that dialog's markup offers the matching
 * `data-export-option` control, plus the id-keyed `optionValues` record covering every such control.
 * Storage keys are site-wide (`model-builders:png-export`,
 * `model-builders:svg-export`); unknown/absent values fall back to defaults, so a renamed field
 * costs the stored preference once and never a crash.
 */

export interface ExportSettingsBase {
    filename: string;
    isTransparent: boolean;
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

/**
Narrow `unknown` to a plain object: arrays and `null` are not records.
*/
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readJson(key: string): Record<string, unknown> | undefined {
    try {
        const raw = globalThis.localStorage.getItem(key);
        if (raw === null) {
            return undefined;
        }
        const parsed: unknown = JSON.parse(raw);
        return isRecord(parsed) ? parsed : undefined;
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
Validate the fields every export dialog persists — file name, transparency, color mode. The shared
panels in `sheet-export-panels.ts` spread this into their own validators.
*/
export function validateExportSettings(
    stored: Record<string, unknown>,
    fallback: ExportSettingsBase
): Partial<ExportSettingsBase> {
    return {
        filename: textOr(stored.filename, fallback.filename),
        isTransparent: isStoredBoolean(stored.isTransparent)
            ? stored.isTransparent
            : fallback.isTransparent,
        theme: themeOr(stored.theme, fallback.theme),
    };
}

/**
A stored PNG width: whole pixels inside the dialog's range, otherwise the caller's default.
*/
export function pngWidthOr(stored: unknown, fallback: number): number {
    return typeof stored === 'number' && stored >= PNG_MIN_WIDTH && stored <= PNG_MAX_WIDTH
        ? clampPngWidth(stored)
        : fallback;
}

/**
Only the boolean entries of a stored option record, or `undefined` when the value is not a record.
The same rule as `optionValuesOr` (which cannot be imported here without a cycle), so a hand-edited
junk id is not re-persisted when a dialog writes its own options.
*/
function storedBooleans(value: unknown): Record<string, boolean> | undefined {
    if (!isRecord(value)) {
        return undefined;
    }
    const values: Record<string, boolean> = {};
    for (const [id, entry] of Object.entries(value)) {
        if (isStoredBoolean(entry)) {
            values[id] = entry;
        }
    }
    return values;
}

/**
A localStorage-backed settings object, validated field-by-field against fresh defaults. `key` scopes
the entry, `defaults` supplies today's values (including the current color mode) and `validate`
rejects stored junk one field at a time.
*/
export interface SettingsStore<T> {
    read(): T;
    write(settings: T): void;
}

export function createExportSettingsStore<
    T extends ExportSettingsBase & { optionValues?: Readonly<Record<string, boolean>> },
>(options: {
    key: string;
    defaults: () => T;
    validate: (stored: Record<string, unknown>, fallback: T) => Partial<T>;
}): SettingsStore<T> {
    const { key, defaults, validate } = options;
    return {
        read(): T {
            const fallback = defaults();
            const stored = readJson(key);
            return stored === undefined
                ? fallback
                : Object.assign(structuredClone(fallback), validate(stored, fallback));
        },
        write(settings: T): void {
            // Storage keys are site-wide, so a dialog only offers some of the fields another builder
            // may have written. Merge over the on-disk record: a field this dialog does not carry
            // (e.g. the graph's absent `shouldIncludeDescription`) survives, while a field it does
            // carry overwrites. `optionValues` unions id-by-id so one dialog's ids are not erased.
            const existing = readJson(key);
            const next: Record<string, unknown> = Object.assign(
                structuredClone(existing ?? {}),
                settings
            );
            // Presence of the stored key, not whether it parsed, decides the branch: a hand-edited
            // non-record (`optionValues: "junk"`, an array, `null`) must be replaced, not carried.
            const existingOptionValues = existing === undefined ? undefined : existing.optionValues;
            if (existingOptionValues !== undefined || settings.optionValues !== undefined) {
                next.optionValues = Object.assign(
                    structuredClone(storedBooleans(existingOptionValues) ?? {}),
                    settings.optionValues
                );
            }
            writeJson(key, next);
        },
    };
}
