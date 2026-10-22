/**
 * Theme management: light/dark mode, persisted in localStorage, defaulting to the system
 * preference. The theme is UI chrome, not pyramid data — it deliberately does NOT live in the
 * URL hash.
 */

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'test-pyramid-theme';

export function isDarkMode(): boolean {
    return document.documentElement.dataset.theme === 'dark';
}

/**
Apply the stored (or system) theme before the first render to avoid a flash of wrong colors.
*/
export function initTheme(): void {
    let stored: string | undefined;
    try {
        stored = globalThis.localStorage.getItem(STORAGE_KEY) ?? undefined;
    } catch {
        stored = undefined;
    }
    const mediaQuery = globalThis.matchMedia;
    const isSystemDark =
        typeof mediaQuery === 'function' && mediaQuery('(prefers-color-scheme: dark)').matches;
    const isDark = stored === 'dark' || (stored !== 'light' && isSystemDark);
    const nextTheme = (isDark && 'dark') || 'light';
    document.documentElement.dataset.theme = nextTheme;
}

export function toggleTheme(): Theme {
    const next: Theme = isDarkMode() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
        globalThis.localStorage.setItem(STORAGE_KEY, next);
    } catch {
        // Private mode / disabled storage: the toggle still works for this session.
    }
    return next;
}
