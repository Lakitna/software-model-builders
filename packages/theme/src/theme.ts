/**
 * Theme management: light/dark mode, persisted in `localStorage`, defaulting to the system
 * preference. The theme is UI chrome, not model data — it deliberately does NOT live in the URL
 * hash.
 *
 * The storage key is site-wide (`model-builders:theme`), so switching builders keeps the
 * user's choice; an unknown key falls back to the system preference.
 */

export type Theme = 'light' | 'dark';

/**
 * Site-wide theme storage key.
 */
export const DEFAULT_THEME_STORAGE_KEY = 'model-builders:theme';

export function isDarkMode(): boolean {
    return document.documentElement.dataset.theme === 'dark';
}

/**
 * Apply the stored (or system) theme before the first render to avoid a flash of wrong colors.
 */
export function initTheme(storageKey: string = DEFAULT_THEME_STORAGE_KEY): void {
    let stored: string | undefined;
    try {
        stored = globalThis.localStorage.getItem(storageKey) ?? undefined;
    } catch {
        // Private mode / disabled storage: fall through to the system preference.
        stored = undefined;
    }
    const mediaQuery = globalThis.matchMedia;
    const isSystemDark =
        typeof mediaQuery === 'function' && mediaQuery('(prefers-color-scheme: dark)').matches;
    const isDark = stored === 'dark' || (stored !== 'light' && isSystemDark);
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
}

export function toggleTheme(storageKey: string = DEFAULT_THEME_STORAGE_KEY): Theme {
    const next: Theme = isDarkMode() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
        globalThis.localStorage.setItem(storageKey, next);
    } catch {
        // Private mode / disabled storage: the toggle still works for this session.
    }
    return next;
}
