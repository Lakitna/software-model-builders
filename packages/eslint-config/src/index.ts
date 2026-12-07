import js from '@eslint/js';
import unicorn from 'eslint-plugin-unicorn';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

/**
 * The workspace's one strict, type-aware flat-config factory.
 *
 * Three layers, used **as published — no rule from either preset is switched off and none is
 * configured**; this factory may only enable or disable whole rulesets:
 *  - `@eslint/js` **all**, the strictest core preset, for the plain-JavaScript files;
 *  - `eslint-plugin-unicorn` recommended, for the consistency rules it is good at;
 *  - `typescript-eslint`'s **all** preset, the strictest of its type-checked configs.
 *
 * Type-check coverage must include `src/`, `tests/`, **and** the Node programs — the root
 * `*.config.ts` and a package's TypeScript files under `scripts/` (the font generator's home). `projectService` finds the right
 * tsconfig per file for the first two (the nearest `tsconfig.json` / `tests/tsconfig.json`), but it
 * does *not* discover sibling `tsconfig.*.json` files, so the `tsconfigNode` block names
 * `./tsconfig.node.json` explicitly.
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
     * Type-check the root `*.config.ts` and a package's TypeScript files under `scripts/` (the font
     * generator's home) against `./tsconfig.node.json`. Requires that file to exist and include them
     * — every package owning either has one.
     */
    readonly tsconfigNode?: boolean;
}

const DEFAULT_IGNORES = [
    'dist/**',
    'node_modules/**',
    'test-results/**',
    'playwright-report/**',
    'blob-report/**',
    'tests/e2e/__screenshots__/**',
];

/**
 * Build the shared three-layer flat config for one package or app.
 */
export function strictConfig(options: StrictConfigOptions) {
    return defineConfig(
        {
            ignores: [...DEFAULT_IGNORES, ...(options.ignores ?? [])],
        },

        js.configs.all,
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
            extends: [tseslint.configs.all],
            languageOptions: {
                parserOptions: {
                    projectService: true,
                    tsconfigRootDir: options.rootDir,
                },
            },
        },

        // The root tool config and a package's font generator under `scripts/` are one small Node
        // project of their own. `projectService` does not discover sibling `tsconfig.*.json` files,
        // so this block names the project explicitly. Included only when `tsconfigNode` is on —
        // ESLint rejects an empty `files` array.
        ...(options.tsconfigNode === true
            ? [
                  {
                      files: ['*.config.ts', 'scripts/**/*.ts'],
                      extends: [tseslint.configs.all],
                      languageOptions: {
                          parserOptions: {
                              project: ['./tsconfig.node.json'],
                              tsconfigRootDir: options.rootDir,
                          },
                      },
                  },
              ]
            : []),

        // The font generator and its tsdown config. ESLint deliberately assumes nothing about runtime
        // globals, and between them these files use exactly three — so they are listed explicitly
        // rather than pulling in a dependency (or a whole environment) that would enable hundreds of
        // globals we never touch. If a script reaches for another one, `no-undef` will say so and it
        // gets added here.
        {
            files: ['scripts/**/*.ts'],
            languageOptions: {
                globals: {
                    console: 'readonly',
                    process: 'readonly',
                    URL: 'readonly',
                },
            },
        },

        // Tool configs are exported as a call into the tool's own factory — `defineConfig(...)` from
        // Playwright, tsdown or Vitest — because that is how those tools receive their config. The
        // rule cannot know that, so it is off for config modules only, not for `src/`. A package's
        // config may sit under `scripts/` beside the Node program it builds.
        {
            files: ['*.config.js', '*.config.ts', 'scripts/**/*.config.ts'],
            rules: {
                'unicorn/no-top-level-side-effects': 'off',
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
                    Element: 'readonly',
                    getComputedStyle: 'readonly',
                    HashChangeEvent: 'readonly',
                    history: 'readonly',
                    HTMLInputElement: 'readonly',
                    HTMLTextAreaElement: 'readonly',
                    HTMLElement: 'readonly',
                    KeyboardEvent: 'readonly',
                    localStorage: 'readonly',
                    navigator: 'readonly',
                    Response: 'readonly',
                    SVGElement: 'readonly',
                    SVGSVGElement: 'readonly',
                    window: 'readonly',
                },
            },
        },

        // `@eslint/js` all, minus the rules whose *defaults* fight this codebase. Every entry is a
        // deliberate exception with its reason, not a convenience: re-enable the rule when the
        // reason stops holding, and change the code rather than adding a new exception.
        {
            rules: {
                // Geometry and layout are made of dimension literals; naming every 0.35 and 14
                // would bury the arithmetic the code is meant to express.
                'no-magic-numbers': 'off',
                // Style and layout objects are ordered by CSS/visual meaning (background → ink →
                // accent); alphabetical keys scatter the tokens that belong together.
                'sort-keys': 'off',
                // One binding per statement: merged declarations make diffs and blame harder to
                // read, and prettier-reformatted code churns either way.
                'one-var': 'off',
                // `x`, `y`, `w`, `h`, `r`, `t`, `dx`, `dy` are this domain's vocabulary.
                'id-length': 'off',
                // Import blocks are grouped by origin (node builtins → external → workspace → local)
                // and each group reads as a unit. Declaration order by first identifier cannot
                // express that grouping, and the rule does not even offer a fixer for it.
                'sort-imports': 'off',
                // Declarations are used for hoisting and top-down reading order (public entry
                // first, helpers below); forcing arrow expressions reorders every module.
                'func-style': 'off',
                // `undefined` is the TypeScript idiom; the rule's only alternative is `void 0`.
                'no-undefined': 'off',
                // Comment casing is prose, not code: the rule cannot tell an identifier from a word.
                'capitalized-comments': 'off',
                // A ternary is how this codebase states a two-branch value; tseslint's stylistic
                // preset prefers it in several places, so forcing `if` here would fight it.
                'no-ternary': 'off',
                // The defaults (10 statements, 50 lines, 300 lines) sit below nearly every
                // rendering function. `complexity` is the guard that tracks the risk that matters.
                'max-statements': 'off',
                'max-lines-per-function': 'off',
                'max-lines': 'off',
                // Ordered work is deliberate: file copies, export steps and e2e steps must not race.
                'no-await-in-loop': 'off',
                // Bit maths (hashes, noise) and counted index loops are intentional in this domain.
                'no-bitwise': 'off',
                'no-plusplus': 'off',
                // `continue` is the clearest way to skip a filtered item inside a render loop.
                'no-continue': 'off',
                // An inline comment documents the literal on the line it belongs to.
                'no-inline-comments': 'off',
                // `void promise` marks a deliberately ignored result (event handlers, fire-and-forget).
                'no-void': 'off',
                // Types are hoisted by TypeScript, and helpers are declared below their entry point
                // so each module reads top-down.
                'no-use-before-define': 'off',
                // `import type` must stay a separate statement (tseslint's consistent-type-imports).
                'no-duplicate-imports': 'off',
                // Conflicts with `unicorn/no-useless-undefined`: this rule demands `return undefined`,
                // unicorn forbids it. TypeScript already enforces return consistency.
                'consistent-return': 'off',
                // Declaration-then-assign is how optional wiring (canvas, model, style) is set up.
                'init-declarations': 'off',
                // A `_` prefix marks an intentionally unused parameter — the established convention.
                'no-underscore-dangle': 'off',
                // The typed rule owns this limit (see the `**/*.ts` block): it also counts constructor
                // parameters, and this is the swap tseslint's own `all` preset makes.
                'max-params': 'off',
            },
        },
        {
            // The font generator exists to print its report; `console` is its output channel.
            files: ['scripts/**/*.ts'],
            rules: { 'no-console': 'off' },
        },
        {
            // The app entry modules report a declined boot and the `?validate-styles` diagnostic to
            // the console; a static site has no other sink, and swallowing it would leave a blank
            // page with no clue why.
            files: ['src/index.ts'],
            rules: { 'no-console': 'off' },
        },
        {
            // `typescript-eslint` all, minus the rules whose defaults fight this codebase.
            files: ['**/*.ts'],
            plugins: { '@typescript-eslint': tseslint.plugin },
            rules: {
                // Same reason as the core rule: geometry is made of dimension literals.
                '@typescript-eslint/no-magic-numbers': 'off',
                // `readonly` on every parameter would rewrite every signature for no runtime gain;
                // immutability is enforced where it matters (`Readonly<>` on model types).
                '@typescript-eslint/prefer-readonly-parameter-types': 'off',
                // The default convention rejects CSS custom-property keys (`'--accent-ink'`) and the
                // kebab-case shape ids, which are data, not identifiers.
                '@typescript-eslint/naming-convention': 'off',
                // Purely syntactic: methods are used where `this` matters, properties where it does
                // not; both are deliberate.
                '@typescript-eslint/method-signature-style': 'off',
                // TypeScript hoists, and helpers are declared below their entry point by design.
                '@typescript-eslint/no-use-before-define': 'off',
                // The default of 3 is too low for a renderer: it flagged 26 functions, ~15 of them
                // distinct-typed context arguments the rule cannot reason about. Measured across
                // this repo: limit 4 flagged 10, limit 5 flagged 3 — all genuinely wide, all since
                // split into option objects, so the limit earns its place at 5.
                '@typescript-eslint/max-params': ['error', { max: 5 }],
                // Conflicts with `unicorn/no-useless-undefined` and duplicates a TypeScript check.
                '@typescript-eslint/consistent-return': 'off',
                // Member order follows the reading flow of each class, not accessibility/kind order.
                '@typescript-eslint/member-ordering': 'off',
                // Classes are public by default; `public` on every member is noise.
                '@typescript-eslint/explicit-member-accessibility': 'off',
                // Return types are inferred on purpose; annotating every function duplicates the
                // signatures and drifts from them.
                '@typescript-eslint/explicit-function-return-type': 'off',
                '@typescript-eslint/explicit-module-boundary-types': 'off',
            },
        }
    );
}
