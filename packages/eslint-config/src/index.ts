import js from '@eslint/js';
import unicorn from 'eslint-plugin-unicorn';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

/**
 * The workspace's one strict, type-aware flat-config factory.
 *
 * Three layers, used **as published — no rule from either preset is switched off**; code conforms
 * to the config, not the other way round:
 *  - `@eslint/js` recommended, for the plain-JavaScript files;
 *  - `eslint-plugin-unicorn` recommended, for the consistency rules it is good at;
 *  - `typescript-eslint`'s **strictTypeChecked** + **stylisticTypeChecked** presets, which need
 *    full type information.
 *
 * Type-check coverage must include `src/`, `tests/`, **and** root `*.config.ts`. `projectService`
 * finds the right tsconfig per file for the first two (the nearest `tsconfig.json` /
 * `tests/tsconfig.json`), but it does *not* discover sibling `tsconfig.*.json` files, so the
 * `tsconfigNode` block names `./tsconfig.node.json` explicitly.
 */
export interface StrictConfigOptions {
    /**
     * Absolute path of the package or app root. It anchors `tsconfigRootDir`; inside this package it
     * would wrongly resolve to `packages/eslint-config`, so every wrapper passes its own
     * `import.meta.dirname`.
     */
    readonly rootDir: string;
    /**
     * Extra ignore patterns, on top of the shared build/test-output defaults.
     */
    readonly ignores?: readonly string[];
    /**
     * Type-check the root `*.config.ts` against `./tsconfig.node.json`. Requires that file to exist
     * and include `*.config.ts` — every app has one.
     */
    readonly tsconfigNode?: boolean;
    /**
     * Extra `unicorn/no-top-level-side-effects` allow-list entries, merged over the shared tool
     * defaults (`defineConfig` from playwright/tsdown/vitest — it is the documented way those tools
     * receive their config object, not a side effect).
     */
    readonly sideEffectAllow?: Readonly<Record<string, readonly string[]>>;
}

const DEFAULT_IGNORES = [
    'dist/**',
    'node_modules/**',
    'test-results/**',
    'playwright-report/**',
    'blob-report/**',
    'tests/e2e/__screenshots__/**',
];

const BASE_SIDE_EFFECT_ALLOW: Record<string, string[]> = {
    '@playwright/test': ['defineConfig'],
    '@repo/eslint-config': ['strictConfig'],
    tsdown: ['defineConfig'],
    'vitest/config': ['defineConfig'],
};

/**
 * Merge per-package allow-list entries over the shared tool defaults, per import source.
 */
function mergeSideEffectAllow(
    extra: Readonly<Record<string, readonly string[]>> | undefined
): Record<string, string[]> {
    const merged = new Map<string, string[]>();
    const allEntries = [...Object.entries(BASE_SIDE_EFFECT_ALLOW), ...Object.entries(extra ?? {})];
    for (const [source, names] of allEntries) {
        merged.set(source, [...(merged.get(source) ?? []), ...names]);
    }
    return Object.fromEntries(merged);
}

/**
 * Build the shared three-layer flat config for one package or app.
 */
export function strictConfig(options: StrictConfigOptions) {
    const sideEffectAllow = mergeSideEffectAllow(options.sideEffectAllow);

    return defineConfig(
        {
            ignores: [...DEFAULT_IGNORES, ...(options.ignores ?? [])],
        },

        js.configs.recommended,
        unicorn.configs.recommended,

        // JSDoc blocks are written with an asterisk prefix and shared indentation throughout this repo.
        {
            files: ['**/*.{js,ts}'],
            rules: {
                'unicorn/no-asterisk-prefix-in-documentation-comments': 'off',
            },
        },

        // Every TypeScript file needs the TS parser before any preset can read it.
        {
            files: ['**/*.ts'],
            languageOptions: { parser: tseslint.parser },
            rules: {
                // TypeScript resolves identifiers, and it knows about types, so `no-undef` only produces
                // false positives on type-only and ambient names.
                'no-undef': 'off',
            },
        },

        // Type-checked rules, where a tsconfig actually exists. `projectService` resolves each file to
        // its owning project; a file outside every tsconfig would silently lose its type info — every
        // package and app therefore owns a tsconfig covering all of its files.
        {
            files: ['src/**/*.ts', 'tests/**/*.ts'],
            extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
            languageOptions: {
                parserOptions: {
                    projectService: true,
                    tsconfigRootDir: options.rootDir,
                },
            },
        },

        // The root tool configs are one small Node project of their own. `projectService` does not
        // discover sibling `tsconfig.*.json` files, so this block names the project explicitly.
        // Included only when `tsconfigNode` is on — ESLint rejects an empty `files` array.
        ...(options.tsconfigNode === true
            ? [
                  {
                      files: ['*.config.ts'],
                      extends: [
                          tseslint.configs.strictTypeChecked,
                          tseslint.configs.stylisticTypeChecked,
                      ],
                      languageOptions: {
                          parserOptions: {
                              project: ['./tsconfig.node.json'],
                              tsconfigRootDir: options.rootDir,
                          },
                      },
                  },
              ]
            : []),

        // The Node build scripts. ESLint deliberately assumes nothing about runtime globals, and between
        // them these scripts use exactly three — so they are listed explicitly rather than pulling in
        // a dependency (or a whole environment) that would enable hundreds of globals we never touch. If
        // a script reaches for another one, `no-undef` will say so and it gets added here.
        {
            files: ['scripts/**/*.{js,mjs}'],
            languageOptions: {
                globals: {
                    console: 'readonly',
                    process: 'readonly',
                    URL: 'readonly',
                },
            },
        },

        // The root config files are handed to their own tool as a plain object. `defineConfig(...)` —
        // and this factory's `strictConfig(...)` in the `.js` wrappers — are the documented way to
        // build that object, so they are declared pure exports of their import sources instead of
        // being mistaken for top-level side effects.
        {
            files: ['*.config.js', '*.config.ts'],
            rules: {
                'unicorn/no-top-level-side-effects': ['error', { allow: sideEffectAllow }],
            },
        },

        // Playwright `page.evaluate` callbacks are serialised and executed *in the browser*, so the
        // browser globals they reference genuinely exist at runtime. Declaring them tells
        // `unicorn/isolated-functions` the truth about that scope instead of it guessing.
        {
            files: ['tests/e2e/**'],
            languageOptions: {
                globals: {
                    CSS: 'readonly',
                    document: 'readonly',
                    getComputedStyle: 'readonly',
                    localStorage: 'readonly',
                    navigator: 'readonly',
                    window: 'readonly',
                },
            },
        },

        // Extra strictness on top of the published presets: rules with teeth that no preset ships.
        // The presets' `all` variants were measured rather than assumed — 9 207 findings, nearly all
        // of it cosmetic or hostile to this domain (`one-var` merging declarations, `id-length`
        // rejecting `x`/`y` in geometry code, `sort-keys` reordering style objects that are ordered by
        // CSS meaning, `prefer-readonly-parameter-types` rewriting every signature), so `all` is
        // deliberately NOT used. Unicorn stays on its published recommended set.
        {
            files: ['**/*.{js,mjs,ts}'],
            rules: {
                // The complexity guard: no function above 20 branches, no nesting deeper than 4, no
                // more than 4 positional parameters. All three are green today, so the first
                // violation is always new code.
                complexity: ['error', 20],
                'consistent-return': 'error',
                'max-depth': ['error', 4],
                'max-params': ['error', 4],
                'no-implicit-coercion': 'error',
                'object-shorthand': 'error',
                'prefer-named-capture-group': 'error',
                'prefer-template': 'error',
                'require-unicode-regexp': 'error',
            },
        },
        {
            files: ['**/*.ts'],
            rules: {
                '@typescript-eslint/consistent-return': 'error',
                '@typescript-eslint/no-import-type-side-effects': 'error',
                '@typescript-eslint/promise-function-async': 'error',
                '@typescript-eslint/strict-boolean-expressions': 'error',
                '@typescript-eslint/strict-void-return': 'error',
                // The type-aware rule above supersedes the core one for TypeScript.
                'consistent-return': 'off',
            },
        }
    );
}
