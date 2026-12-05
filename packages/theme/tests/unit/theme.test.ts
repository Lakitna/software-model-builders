/**
 * Contract tests for theme boot and toggle (`RISK-pkg-theme-01`, `RISK-pkg-theme-02`,
 * `RISK-pkg-theme-03`).
 *
 * The branches no app spec can reach are the point of this file: storage that throws (private mode)
 * and a stored value nobody recognises. Both must fall back to the system preference instead of
 * painting nothing, and neither may raise.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_THEME_STORAGE_KEY, initTheme, isDarkMode, toggleTheme } from '../../src/theme';

interface Options {
    readonly stored?: string;
    readonly systemDark?: boolean;
    readonly isStorageDisabled?: boolean;
}

/**
A fake page: the theme lands in `dataset`, the preference in `stored`, the OS in `systemDark`.
*/
const applyGlobals = (options: Options = {}) => {
    const dataset: Record<string, string> = {};
    const stored = new Map<string, string>();
    if (options.stored !== undefined) {
        stored.set(DEFAULT_THEME_STORAGE_KEY, options.stored);
    }
    const isStorageDisabled = options.isStorageDisabled === true;

    const guard = (): void => {
        if (isStorageDisabled) {
            throw new Error('storage is disabled');
        }
    };

    vi.stubGlobal('document', { documentElement: { dataset } });
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => {
            guard();
            // The Web Storage API answers `null` for a key that is not there; the stub must too.
            // eslint-disable-next-line unicorn/no-null -- mirroring the real API is the point.
            return stored.get(key) ?? null;
        },
        setItem: (key: string, value: string) => {
            guard();
            stored.set(key, value);
        },
    });
    vi.stubGlobal('matchMedia', () => ({ matches: options.systemDark === true }));

    return { dataset, stored };
};

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('RISK-pkg-theme-01 / RISK-pkg-theme-02 booting the theme', () => {
    it('applies a stored choice, whichever way it goes', () => {
        const dark = applyGlobals({ stored: 'dark', systemDark: false });
        initTheme();
        expect(dark.dataset.theme).toBe('dark');

        const light = applyGlobals({ stored: 'light', systemDark: true });
        initTheme();
        // The stored choice beats the system preference in both directions.
        expect(light.dataset.theme).toBe('light');
    });

    it('follows the system preference when nothing is stored', () => {
        const darkSystem = applyGlobals({ systemDark: true });
        initTheme();
        expect(darkSystem.dataset.theme).toBe('dark');

        const lightSystem = applyGlobals({ systemDark: false });
        initTheme();
        expect(lightSystem.dataset.theme).toBe('light');
    });

    it('ignores a stored value nobody recognises', () => {
        const fixture = applyGlobals({ stored: 'purple', systemDark: true });

        initTheme();

        expect(fixture.dataset.theme).toBe('dark');
    });

    it('follows a light system preference when the stored value is unknown', () => {
        const fixture = applyGlobals({ stored: 'purple', systemDark: false });

        initTheme();

        // An unknown value must follow the light system, not force the dark palette.
        expect(fixture.dataset.theme).toBe('light');
    });

    it('falls back to the system preference when storage throws', () => {
        const fixture = applyGlobals({ isStorageDisabled: true, systemDark: true });

        expect(() => {
            initTheme();
        }).not.toThrow();
        expect(fixture.dataset.theme).toBe('dark');
    });
});

describe('RISK-pkg-theme-03 toggling the theme', () => {
    it('flips the applied theme and persists the new choice', () => {
        const fixture = applyGlobals({ stored: 'light' });
        initTheme();

        expect(toggleTheme()).toBe('dark');
        expect(fixture.dataset.theme).toBe('dark');
        expect(fixture.stored.get(DEFAULT_THEME_STORAGE_KEY)).toBe('dark');

        expect(toggleTheme()).toBe('light');
        expect(fixture.dataset.theme).toBe('light');
        expect(fixture.stored.get(DEFAULT_THEME_STORAGE_KEY)).toBe('light');
    });

    it('still toggles for the session when storage throws', () => {
        const fixture = applyGlobals({ isStorageDisabled: true, systemDark: false });
        initTheme();

        expect(() => {
            toggleTheme();
        }).not.toThrow();
        expect(fixture.dataset.theme).toBe('dark');
        // Nothing was persisted, so a reload would go back to the system preference.
        expect(fixture.stored.size).toBe(0);
    });

    it('reports the applied theme, not the stored one', () => {
        const fixture = applyGlobals({ stored: 'light' });
        initTheme();
        expect(isDarkMode()).toBe(false);

        toggleTheme();
        expect(isDarkMode()).toBe(true);

        // A stored value that disagrees with the paint is not what `isDarkMode` answers.
        fixture.stored.set(DEFAULT_THEME_STORAGE_KEY, 'light');
        expect(isDarkMode()).toBe(true);
    });
});
