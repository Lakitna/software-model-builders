/**
 * The app-chrome tokens each visual language paints its own UI in, as `--custom-property`
 * values the stylesheets resolve.
 *
 * Every builder shows the same chrome for a given style, so the tokens live here once and each
 * style file only names its id. `--font-ui` is deliberately NOT in the table: it interpolates
 * typeface constants that belong to the style definitions, so callers pass it in through
 * `withFontUi`.
 *
 * A builder wanting a different identity for one style passes explicit overrides rather than a
 * copy of the block, which keeps the divergence visible in its own file — the graph's classic
 * uses a Klein-blue accent where the pyramid uses a mid blue.
 */

import type { ChromeTokens } from './types';

/**
A style's chrome tokens minus `--font-ui`, which the style definition supplies.
*/
export type ChromeBaseTokens = Omit<ChromeTokens, '--font-ui'>;

export interface ThemedChrome {
    readonly light: ChromeBaseTokens;
    readonly dark: ChromeBaseTokens;
}

export const CHROME_BASE = {
    classic: {
        light: {
            '--background': '#f5f6f8',
            '--surface': '#ffffff',
            '--border': '#dfe3e8',
            '--text': '#1c1c1c',
            '--text-muted': '#5f6b7a',
            '--accent': '#2a6df4',
            '--danger': '#c0392b',
            '--hover': '#eef1f5',
        },
        dark: {
            '--background': '#14171d',
            '--surface': '#1e232b',
            '--border': '#3a4250',
            '--text': '#e6e9ee',
            '--text-muted': '#9aa4b2',
            '--accent': '#5b8cff',
            '--accent-ink': '#0b1220',
            '--danger': '#ff7b72',
            '--hover': '#2a313c',
        },
    },
    draftsman: {
        light: {
            '--background': '#efece3',
            '--surface': '#fbfaf6',
            '--border': '#d5d0c2',
            '--text': '#1c1c1a',
            '--text-muted': '#6b6a64',
            '--accent': '#1c1c1a',
            '--accent-ink': '#fbfaf6',
            '--danger': '#a4161a',
            '--hover': '#e7e2d5',
        },
        dark: {
            '--background': '#101113',
            '--surface': '#17181a',
            '--border': '#3a3a38',
            '--text': '#f2efe6',
            '--text-muted': '#a8a49a',
            '--accent': '#f2efe6',
            '--accent-ink': '#17181a',
            '--danger': '#e06060',
            '--hover': '#222326',
        },
    },
    contrast: {
        light: {
            '--background': '#f2f2f2',
            '--surface': '#ffffff',
            '--border': '#000000',
            '--text': '#000000',
            '--text-muted': '#595959',
            '--accent': '#002fa7',
            '--danger': '#b1000f',
            '--hover': '#e6e6e6',
        },
        dark: {
            '--background': '#0a0a0a',
            '--surface': '#000000',
            '--border': '#ffffff',
            '--text': '#ffffff',
            '--text-muted': '#a6a6a6',
            '--accent': '#6c8cff',
            '--danger': '#ff6b6b',
            '--hover': '#1a1a1a',
        },
    },
    toon: {
        light: {
            '--background': '#ffefdb',
            '--surface': '#fff7ea',
            '--border': '#d9c8ab',
            '--text': '#16130e',
            '--text-muted': '#8a7a63',
            '--accent': '#4d96ff',
            '--accent-ink': '#0a1a33',
            '--danger': '#e03131',
            '--hover': '#f7e8d2',
        },
        dark: {
            '--background': '#12151f',
            '--surface': '#191d2a',
            '--border': '#2c3450',
            '--text': '#fff9ef',
            '--text-muted': '#9aa4b8',
            '--accent': '#6daaff',
            '--accent-ink': '#0a1a33',
            '--danger': '#ff6b6b',
            '--hover': '#232a3d',
        },
    },
    'de-stijl': {
        light: {
            '--background': '#eae6da',
            '--surface': '#f4f1e8',
            '--border': '#c9c4b5',
            '--text': '#111111',
            '--text-muted': '#55524a',
            '--accent': '#002fa7',
            '--danger': '#dd0100',
            '--hover': '#e0dbcc',
        },
        dark: {
            '--background': '#050505',
            '--surface': '#0b0b0b',
            '--border': '#3a3833',
            '--text': '#f4f1e8',
            '--text-muted': '#9a958a',
            '--accent': '#6c8cff',
            '--accent-ink': '#0b1220',
            '--danger': '#ff5d5d',
            '--hover': '#1a1a17',
        },
    },
    unicorn: {
        light: {
            '--background': '#ffdff5',
            '--surface': '#fff0fb',
            '--border': '#f2b8e5',
            '--text': '#5b2a72',
            '--text-muted': '#9a6cae',
            '--accent': '#d6187c',
            '--danger': '#e03131',
            '--hover': '#ffe4f6',
        },
        dark: {
            '--background': '#180a24',
            '--surface': '#241033',
            '--border': '#4a2a66',
            '--text': '#f5e6ff',
            '--text-muted': '#b795d1',
            '--accent': '#ff7ac6',
            '--accent-ink': '#3a0b22',
            '--danger': '#ff8787',
            '--hover': '#301646',
        },
    },
    bartosz: {
        light: {
            '--background': '#eef6f5',
            '--surface': '#ffffff',
            '--border': '#cdeae5',
            '--text': '#5a2cbc',
            '--text-muted': '#6f5aa8',
            '--accent': '#5a2cbc',
            '--danger': '#d81b60',
            '--hover': '#e0f2ef',
        },
        dark: {
            '--background': '#120a26',
            '--surface': '#1b1038',
            '--border': '#43336e',
            '--text': '#efeafb',
            '--text-muted': '#b4a8d6',
            '--accent': '#9f7bea',
            '--accent-ink': '#1b0e3f',
            '--danger': '#ff8080',
            '--hover': '#241645',
        },
    },
} satisfies Record<string, ThemedChrome>;

/**
Add the style's `--font-ui` stack, plus any explicit per-builder overrides.
*/
export function withFontUi(
    base: ThemedChrome,
    fontUi: string,
    overrides?: {
        readonly light?: Partial<ChromeBaseTokens>;
        readonly dark?: Partial<ChromeBaseTokens>;
    }
): { readonly light: ChromeTokens; readonly dark: ChromeTokens } {
    return {
        light: Object.assign(
            structuredClone(base.light),
            overrides === undefined ? undefined : overrides.light,
            { '--font-ui': fontUi }
        ),
        dark: Object.assign(
            structuredClone(base.dark),
            overrides === undefined ? undefined : overrides.dark,
            { '--font-ui': fontUi }
        ),
    };
}
