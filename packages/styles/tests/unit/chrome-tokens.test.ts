/**
 * Contract tests for the chrome token set (RISK-pkg-styles-03).
 *
 * A missing or empty token paints a transparent or invisible control, and the failure looks like a
 * styling bug in one app rather than a hole in the shared set — which is exactly how the
 * `--accent-ink` regression reached the Draftsman primary button. So the shape is asserted for every
 * style × theme, not just for the style a test happens to open.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { CHROME_BASE, type ThemedChrome, withFontUi } from '../../src/index';

const TOKENS_CSS = path.resolve(
    fileURLToPath(new URL('.', import.meta.url)),
    '../../../theme/src/tokens.css'
);

const CHROME_BY_STYLE: Record<string, ThemedChrome> = { ...CHROME_BASE };
const STYLE_IDS = Object.keys(CHROME_BY_STYLE);
const THEMES = ['light', 'dark'] as const;

/**
The one optional token: the chrome sheets' `:root` defaults `--accent-ink` to white, and a style/theme may
leave it out because its primary button inverts instead (High contrast does). A style that sets it
must still set it to something.
*/
const OPTIONAL_TOKENS = new Set(['--accent-ink']);

const tokensOf = (style: string, theme: (typeof THEMES)[number]): Map<string, string> =>
    new Map(Object.entries(CHROME_BY_STYLE[style][theme]));

/**
The custom properties of one block in `tokens.css`. The selector is matched together with its opening
brace, so `:root` does not also capture `:root[data-theme='dark']`.
*/
function customProperties(css: string, selector: string): Map<string, string> {
    const escaped = selector.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
    const match = new RegExp(String.raw`${escaped}\s*\{([^}]*)\}`, 'u').exec(css);
    if (match === null) {
        throw new Error(`tokens.css has no ${selector} block`);
    }

    const tokens = new Map<string, string>();
    const declarations = match[1].matchAll(/(?<name>--[\w-]+)\s*:\s*(?<value>[^;]+);/gu).toArray();
    for (const declaration of declarations) {
        const name = declaration.groups?.name;
        const value = declaration.groups?.value;
        if (name !== undefined && value !== undefined) {
            tokens.set(name, value.trim());
        }
    }
    return tokens;
}

/**
The palette's shared half: every token `CHROME_BASE.classic` carries except the optional
`--accent-ink`. `--font-ui` is absent from `CHROME_BASE` by design (`withFontUi` adds it), and
`chrome-ui.md` lets a style omit `--accent-ink` or give it its own ink, so forcing that one equal
would forbid the optional-token rule the booted dark classic uses.
*/
const SHARED_CLASSIC_TOKENS = Object.keys(CHROME_BASE.classic.light).filter(
    (key) => key !== '--accent-ink'
);

describe('RISK-pkg-styles-03 chrome tokens', () => {
    it('covers exactly the registry’s seven styles, in order', () => {
        expect(STYLE_IDS).toEqual([
            'classic',
            'draftsman',
            'contrast',
            'toon',
            'de-stijl',
            'unicorn',
            'bartosz',
        ]);
    });

    it('gives every style and theme the whole base token set', () => {
        for (const theme of THEMES) {
            const required = tokensOf('classic', theme)
                .keys()
                .filter((key) => !OPTIONAL_TOKENS.has(key))
                .toArray();

            for (const style of STYLE_IDS) {
                const tokens = tokensOf(style, theme);
                for (const key of required) {
                    expect(tokens.has(key), `${style}/${theme} is missing ${key}`).toBe(true);
                }
            }
        }
    });

    it('never ships an empty token', () => {
        for (const style of STYLE_IDS) {
            for (const theme of THEMES) {
                for (const [key, value] of tokensOf(style, theme)) {
                    expect(value.trim(), `${style}/${theme} ${key}`).not.toBe('');
                }
            }
        }
    });

    it('adds the font stack on top of the base set, in both themes', () => {
        const stack = 'system-ui, "Segoe UI", sans-serif';

        const merged = withFontUi(CHROME_BASE.classic, stack);

        expect(merged.light['--font-ui']).toBe(stack);
        expect(merged.dark['--font-ui']).toBe(stack);

        // Everything chrome-base carries survives the merge, key for key.
        for (const theme of THEMES) {
            const base = tokensOf('classic', theme);
            const result = new Map<string, string>(Object.entries(merged[theme]));
            for (const [key, value] of base) {
                expect(result.get(key), `${theme} ${key}`).toBe(value);
            }
            expect(result.size).toBe(base.size + 1);
        }
    });

    it('lets a builder override single tokens without forking the rest', () => {
        const overridden = withFontUi(CHROME_BASE.classic, 'ui-sans-serif', {
            light: { '--accent': '#123456' },
        });

        expect(overridden.light['--accent']).toBe('#123456');
        // The other theme is untouched, and nothing was dropped or invented.
        expect(overridden.dark['--accent']).toBe(tokensOf('classic', 'dark').get('--accent'));

        const base = tokensOf('classic', 'light');
        expect(Object.keys(overridden.light)).toHaveLength(base.size + 1);
        for (const key of base.keys()) {
            expect(Object.hasOwn(overridden.light, key), key).toBe(true);
        }
    });
});

/**
The default chrome palette has two encodings by design: `tokens.css` paints before JS loads and
`CHROME_BASE.classic` paints once the shell boots. They must be one palette; this ties the two copies
so an edit to only one reds here instead of shipping a different first paint.
*/
describe('RISK-pkg-styles-19 tokens.css and CHROME_BASE.classic agree', () => {
    const css = readFileSync(TOKENS_CSS, 'utf8');
    const stylesheet: Record<(typeof THEMES)[number], Map<string, string>> = {
        light: customProperties(css, ':root'),
        dark: customProperties(css, ":root[data-theme='dark']"),
    };

    it('matches every shared token in both themes', () => {
        for (const theme of THEMES) {
            const fromCss = stylesheet[theme];
            const fromChrome = tokensOf('classic', theme);

            // A missing token on either side is the drift this case exists to catch, never a skip.
            for (const key of SHARED_CLASSIC_TOKENS) {
                expect(fromCss.has(key), `tokens.css ${theme} is missing ${key}`).toBe(true);
                expect(fromChrome.has(key), `CHROME_BASE.classic ${theme} is missing ${key}`).toBe(
                    true
                );
                expect(fromCss.get(key), `${theme} ${key}`).toBe(fromChrome.get(key));
            }
        }
    });
});
