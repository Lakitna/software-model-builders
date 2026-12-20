/**
 * Contract tests for the settings helpers (`RISK-pkg-ui-01`). The store is a JSON round-trip over a
 * guarded localStorage: validation must reject
 * stored junk one field at a time and never throw, which the GUI suite can only show for the values
 * a user can type.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    type ExportSettingsBase,
    createExportSettingsStore,
    validateExportSettings,
} from '../../src/index';

const fallback: ExportSettingsBase = {
    filename: 'model.png',
    isTransparent: false,
    theme: 'light',
};

describe('RISK-pkg-ui-01 validateExportSettings', () => {
    it('keeps every valid field', () => {
        expect(
            validateExportSettings(
                { filename: 'mine.png', isTransparent: true, theme: 'dark' },
                fallback
            )
        ).toEqual({ filename: 'mine.png', isTransparent: true, theme: 'dark' });
    });

    it('replaces junk field by field, keeping the valid ones', () => {
        // A partially corrupted entry must not cost the settings a user did not corrupt.
        expect(
            validateExportSettings({ filename: 42, isTransparent: true, theme: 'neon' }, fallback)
        ).toEqual({ filename: 'model.png', isTransparent: true, theme: 'light' });
    });
});

interface StorageHarness {
    readonly entries: Map<string, string>;
}

function installStorage(seed?: Record<string, string>): StorageHarness {
    const entries = new Map<string, string>(Object.entries(seed ?? {}));
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => entries.get(key),
        setItem: (key: string, value: string) => {
            entries.set(key, value);
        },
    });
    return { entries };
}

afterEach(() => {
    vi.unstubAllGlobals();
});

/**
The store is typed by the settings shape, not by what the defaults thunk happens to return: `write`
must accept any valid settings, so a `theme: 'dark'` default may not narrow the store to one mode.
*/
function makeStore() {
    return createExportSettingsStore({
        key: 'png-export',
        defaults: (): ExportSettingsBase =>
            Object.assign(structuredClone(fallback), { theme: 'dark' }),
        validate: (stored, current) => validateExportSettings(stored, current),
    });
}

describe('RISK-pkg-ui-01 createExportSettingsStore', () => {
    it('returns fresh defaults when nothing is stored', () => {
        installStorage();
        expect(makeStore().read()).toEqual(
            Object.assign(structuredClone(fallback), { theme: 'dark' })
        );
    });

    it('round-trips what it writes', () => {
        const { entries } = installStorage();
        makeStore().write({ filename: 'x.png', isTransparent: true, theme: 'light' });

        expect(entries.get('png-export')).toBe(
            JSON.stringify({ filename: 'x.png', isTransparent: true, theme: 'light' })
        );
        expect(makeStore().read()).toEqual({
            filename: 'x.png',
            isTransparent: true,
            theme: 'light',
        });
    });

    it('survives corrupt JSON and non-object payloads', () => {
        // A truncated write or a foreign value must cost the preference, not the dialog.
        installStorage({ 'png-export': '{"filename":' });
        expect(makeStore().read()).toEqual(
            Object.assign(structuredClone(fallback), { theme: 'dark' })
        );

        installStorage({ 'png-export': '"just a string"' });
        expect(makeStore().read()).toEqual(
            Object.assign(structuredClone(fallback), { theme: 'dark' })
        );
    });

    it('keeps working when storage throws', () => {
        // Private mode: reading and writing both raise, and the dialog must still open.
        vi.stubGlobal('localStorage', {
            getItem: () => {
                throw new Error('denied');
            },
            setItem: () => {
                throw new Error('denied');
            },
        });

        expect(() => {
            makeStore().write(structuredClone(fallback));
        }).not.toThrow();
        expect(makeStore().read()).toEqual(
            Object.assign(structuredClone(fallback), { theme: 'dark' })
        );
    });
});

/**
The settings shape that carries the id-keyed option record, used to prove the store merges the
site-wide record instead of replacing ids or fields another builder wrote.
*/
interface OptionSettings extends ExportSettingsBase {
    optionValues?: Record<string, boolean>;
    shouldIncludeDescription?: boolean;
    shouldIncludeTitle?: boolean;
}

function makeOptionStore() {
    return createExportSettingsStore<OptionSettings>({
        key: 'png-export',
        defaults: (): OptionSettings => structuredClone(fallback),
        validate: (stored, current) => validateExportSettings(stored, current),
    });
}

describe('RISK-pkg-ui-01 createExportSettingsStore merges the persisted record', () => {
    it('keeps an option id and legacy field another dialog wrote', () => {
        // The graph ships no description control: its download must not erase the pyramid's
        // "Include description" preference, stored as both the id record and the legacy field.
        const { entries } = installStorage({
            'png-export': JSON.stringify({
                filename: 'model.png',
                isTransparent: false,
                theme: 'light',
                optionValues: { description: false },
                shouldIncludeDescription: false,
                shouldIncludeTitle: true,
            }),
        });

        makeOptionStore().write({
            filename: 'graph.png',
            isTransparent: true,
            theme: 'dark',
            optionValues: { title: true },
            shouldIncludeTitle: false,
        });

        const stored: unknown = JSON.parse(entries.get('png-export') ?? '{}');
        // The top-level fields pin the `Object.assign(structuredClone(existing ?? {}), settings)`
        // direction: the present dialog's fields overwrite the stored record while fields it omits
        // survive, so `filename`/`isTransparent`/`theme`/`shouldIncludeTitle` must show its write.
        // `optionValues` unions the stored bools with `settings.optionValues`, so the stored
        // `description` survives and the present `title` wins.
        expect(stored).toMatchObject({
            filename: 'graph.png',
            isTransparent: true,
            theme: 'dark',
            shouldIncludeTitle: false,
            optionValues: { description: false, title: true },
            shouldIncludeDescription: false,
        });
    });

    it('drops a stored non-boolean entry and overwrites a present id', () => {
        const { entries } = installStorage({
            'png-export': JSON.stringify({
                filename: 'model.png',
                isTransparent: false,
                theme: 'light',
                optionValues: { description: false, legend: false, junk: 'yes' },
            }),
        });

        makeOptionStore().write({
            filename: 'graph.png',
            isTransparent: true,
            theme: 'dark',
            optionValues: { description: true, legend: true },
        });

        const raw = entries.get('png-export') ?? '{}';
        const stored: unknown = JSON.parse(raw);
        expect(stored).toMatchObject({ optionValues: { description: true, legend: true } });
        expect(raw).not.toContain('junk');
    });

    it('clears a stored non-record option field', () => {
        // A hand-edited `optionValues` that is not a record must not be re-persisted by a write
        // that carries no option record of its own (the corrupt-field edge, not just a bad entry).
        const { entries } = installStorage({
            'png-export': JSON.stringify({
                filename: 'model.png',
                isTransparent: false,
                theme: 'light',
                optionValues: 'junk',
            }),
        });

        makeOptionStore().write({ filename: 'graph.png', isTransparent: true, theme: 'dark' });

        const raw = entries.get('png-export') ?? '{}';
        const stored: unknown = JSON.parse(raw);
        expect(stored).toMatchObject({ optionValues: {} });
        expect(raw).not.toContain('junk');
    });
});
