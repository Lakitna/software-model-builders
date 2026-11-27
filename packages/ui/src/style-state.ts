/**
 * Active-style state, shared by every builder: which style is current, the viewer's stored
 * preference, and writing a style's chrome tokens onto the document root.
 *
 * The registry stays app-side — this only needs a resolver, a validator and the storage key, so no
 * style *data* reaches `@repo/ui` (just the `ChromeTokens` shape it writes). Which style a page
 * starts with is the shell's business (URL `s` → stored → default); this holds the current id and
 * persists it when the viewer picks one.
 */

import type { ChromeTokens } from '@repo/styles';
import { isDarkMode } from '@repo/theme';

/**
The tokens every style may set. Listing them here (rather than deriving from a style object) keeps
the write order stable and makes a typo in a variable name a type error.
*/
const CHROME_VARS: readonly (keyof ChromeTokens)[] = [
    '--background',
    '--surface',
    '--border',
    '--text',
    '--text-muted',
    '--accent',
    '--accent-ink',
    '--danger',
    '--hover',
    '--font-ui',
];

/**
What the state machine needs from a style: an id and its two chrome palettes.
*/
export interface ThemedStyle {
    readonly id: string;
    readonly chrome: { readonly light: ChromeTokens; readonly dark: ChromeTokens };
}

/**
The one storage key every builder writes the viewer's style preference to. Site-wide on purpose:
picking `toon` in one builder opens the next in `toon`.
*/
export const STYLE_STORAGE_KEY = 'model-builders:style';

export interface StyleStateOptions<TStyle extends ThemedStyle> {
    /**
    localStorage key holding the viewer's own preference. Site-wide: the same key in every builder.
    */
    readonly storageKey: string;
    /**
    The style used when nothing is stored and the URL says nothing.
    */
    readonly defaultId: string;
    /**
    Look a style up by id. Unknown ids must fall back to the default rather than throw.
    */
    resolve(id: string | null | undefined): TStyle;
    isValidId(id: string | null | undefined): id is string;
}

/**
Which style id a page shows, as a pure function of what it was told: an explicit link's `s`
parameter wins, then the viewer's stored preference, then the default. Deriving it (rather than
keeping whatever happened to be active) is what makes two identical URLs render identically, no
matter how the viewer got there.
*/
export function pickStyleId(
    linkStyleId: string | undefined,
    storedId: string | undefined,
    defaultId: string
): string {
    return linkStyleId ?? storedId ?? defaultId;
}

export interface StyleState<TStyle extends ThemedStyle> {
    getActiveStyleId(): string;
    getActiveStyle(): TStyle;
    /**
    The stored style id, or undefined when absent or unknown.
    */
    readStoredStyleId(): string | undefined;
    /**
    Make `id` active, apply its chrome tokens, and persist it unless told not to. Returns the
    resolved style — a link's style is applied with `shouldPersist: false`, so it never overwrites
    the viewer's own preference.
    */
    setActiveStyle(id: string, shouldPersist?: boolean): TStyle;
    /**
    Write a style's chrome tokens onto the root element as inline custom properties. Called on a
    style change and on every theme toggle.
    */
    applyChromeVariables(style?: TStyle, isDark?: boolean): void;
}

export function createStyleState<TStyle extends ThemedStyle>(
    options: StyleStateOptions<TStyle>
): StyleState<TStyle> {
    // Held in a closure, not a module-level `let`: a function may not assign a top-level binding
    // (`unicorn/no-top-level-assignment-in-function`).
    let activeId = options.defaultId;

    const getActiveStyle = (): TStyle => options.resolve(activeId);

    /**
    Write the style's chrome tokens onto the root element as inline CSS custom properties,
    overriding the stylesheet defaults. A token the style omits is removed, so the stylesheet value
    applies again (that is how `--accent-ink` falls back).
    */
    function applyChromeVariables(
        style: TStyle = getActiveStyle(),
        isDark: boolean = isDarkMode()
    ): void {
        const root = document.documentElement;
        const tokens = isDark ? style.chrome.dark : style.chrome.light;
        for (const name of CHROME_VARS) {
            const value = tokens[name];
            if (value === undefined) {
                root.style.removeProperty(name);
            } else {
                root.style.setProperty(name, value);
            }
        }
        // Lets CSS key style-specific chrome (e.g. the High contrast dialog rules).
        root.dataset.style = style.id;
    }

    return {
        getActiveStyleId: () => activeId,
        getActiveStyle,
        readStoredStyleId(): string | undefined {
            try {
                const stored = globalThis.localStorage.getItem(options.storageKey);
                return options.isValidId(stored) ? stored : undefined;
            } catch {
                return undefined;
            }
        },
        setActiveStyle(id: string, shouldPersist = true): TStyle {
            const style = options.resolve(id);
            activeId = style.id;
            applyChromeVariables(style);
            if (shouldPersist) {
                try {
                    globalThis.localStorage.setItem(options.storageKey, activeId);
                } catch {
                    // Private mode / disabled storage: the selection still works for this session.
                }
            }
            return style;
        },
        applyChromeVariables,
    };
}
