/**
 * Contract tests for the shared style state and the boot precedence rule.
 *
 * Both builders used to prove this through the browser: pick a style in the menu, reload, read
 * `data-style` and `localStorage`. That is a pure state machine over two inputs (the URL and
 * storage) and one output (the active id plus the chrome tokens written to the root element), so it
 * is tested here instead. What stays in the app suites is the wiring the browser uniquely proves:
 * a link's `s` parameter reaching this state, and clicking a menu entry repainting.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ThemedStyle } from '../../src/index';
import { createStyleState, pickStyleId } from '../../src/index';

interface FakeStyle extends ThemedStyle {
    readonly name: string;
    readonly typography: { readonly fonts: readonly (readonly [string, number])[] };
}

/**
The palette a style writes, derived from `@repo/ui`'s own surface instead of reaching into
`@repo/styles`.
*/
type ChromeTokens = ThemedStyle['chrome']['light'];

/**
A complete palette, so a test names only the tokens it is about. `--accent-ink` is the one optional
token and is deliberately left out: a style may rely on the stylesheet's ink.
*/
const BASE_TOKENS: ChromeTokens = {
    '--background': '#fff',
    '--surface': '#fff',
    '--border': '#ddd',
    '--text': '#000',
    '--text-muted': '#666',
    '--accent': '#00f',
    '--danger': '#c00',
    '--hover': '#eee',
    '--font-ui': 'system-ui',
};

function fakeStyle(id: string, chrome: Partial<ChromeTokens> = {}): FakeStyle {
    const tokens: ChromeTokens = Object.assign(structuredClone(BASE_TOKENS), chrome);
    return {
        id,
        name: id,
        chrome: { light: tokens, dark: tokens },
        typography: { fonts: [] },
    };
}

const styles = [fakeStyle('classic'), fakeStyle('toon', { '--accent': '#ff00ff' })];

interface Harness {
    /**
    Custom properties written to the root, by name.
    */
    readonly written: Map<string, string>;
    /**
    Custom properties removed from the root, in order.
    */
    readonly removed: string[];
    readonly root: { dataset: Record<string, string | undefined> };
    readonly storage: Map<string, string>;
}

/**
Install the two globals the state machine touches and hand back a view of them. Everything lives
inside this function so the spec carries no module-level mutable state.
*/
function installHarness(stored?: string): Harness {
    const written = new Map<string, string>();
    const removed: string[] = [];
    const root: { dataset: Record<string, string | undefined>; style?: unknown } = {
        dataset: {},
    };
    const storage = new Map<string, string>();
    if (stored !== undefined) {
        storage.set('style-key', stored);
    }

    root.style = {
        setProperty(name: string, value: string) {
            written.set(name, value);
        },
        removeProperty(name: string) {
            written.delete(name);
            removed.push(name);
            return '';
        },
    };

    vi.stubGlobal('document', { documentElement: root });
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => storage.get(key),
        setItem: (key: string, value: string) => {
            storage.set(key, value);
        },
    });
    return {
        written,
        removed,
        root,
        storage,
    };
}

function makeState(options: { stored?: string } = {}) {
    const dependencies = installHarness(options.stored);
    const state = createStyleState<FakeStyle>({
        storageKey: 'style-key',
        defaultId: 'classic',
        resolve: (id) => styles.find((style) => style.id === id) ?? styles[0],
        isValidId: (id): id is string => styles.some((style) => style.id === id),
    });
    return { state, dependencies };
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('RISK-pkg-ui-06 pickStyleId', () => {
    it('prefers the link over the stored preference and the default', () => {
        expect(pickStyleId('toon', 'bartosz', 'classic')).toBe('toon');
    });

    it('falls back to the stored preference when the link says nothing', () => {
        expect(pickStyleId(undefined, 'bartosz', 'classic')).toBe('bartosz');
    });

    it('falls back to the default when nothing is stored', () => {
        expect(pickStyleId(undefined, undefined, 'classic')).toBe('classic');
    });
});

describe('RISK-pkg-ui-06 createStyleState', () => {
    it('starts on the default style', () => {
        const { state } = makeState();
        expect(state.getActiveStyleId()).toBe('classic');
        expect(state.getActiveStyle().id).toBe('classic');
    });

    it('reads a stored id only when it is a registered style', () => {
        expect(makeState().state.readStoredStyleId()).toBeUndefined();
        expect(makeState({ stored: 'toon' }).state.readStoredStyleId()).toBe('toon');
        // A renamed or foreign id costs the preference once instead of throwing.
        expect(makeState({ stored: 'neon' }).state.readStoredStyleId()).toBeUndefined();
    });

    it('applies the style to the document root and remembers it', () => {
        const { state, dependencies } = makeState();
        const applied = state.setActiveStyle('toon');

        expect(applied.id).toBe('toon');
        expect(state.getActiveStyleId()).toBe('toon');
        expect(dependencies.written.get('--accent')).toBe('#ff00ff');
        // Lets CSS key style-specific chrome.
        expect(dependencies.root.dataset.style).toBe('toon');
        expect(dependencies.storage.get('style-key')).toBe('toon');
    });

    it('does not persist a style that came from a link', () => {
        const { state, dependencies } = makeState({ stored: 'classic' });
        state.setActiveStyle('toon', false);

        expect(state.getActiveStyleId()).toBe('toon');
        expect(dependencies.storage.get('style-key')).toBe('classic');
    });

    it('falls back to the default for an unknown id instead of throwing', () => {
        const { state } = makeState();
        expect(state.setActiveStyle('does-not-exist').id).toBe('classic');
        expect(state.getActiveStyleId()).toBe('classic');
    });

    it('removes a token the style omits so the stylesheet value applies again', () => {
        const { state, dependencies } = makeState();
        state.applyChromeVariables(styles[0], false);

        // `--accent-ink` is optional: a style that leaves it out must clear the variable, or the
        // previous style's ink would linger on this one's accent.
        expect(dependencies.removed).toContain('--accent-ink');
    });
});
