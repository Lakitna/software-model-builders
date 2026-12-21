import { strictConfig } from '@repo/harness-oxlint-config';
import { defineConfig } from 'oxlint';

/**
 * Root workspace oxlint config. It lints the whole workspace - the root config files, `tests/`, and
 * the app, harness, package and tool tiers - through the portable `@repo/harness-oxlint-config`
 * factory. Boundary rules live in `oxcruise.config.ts`.
 *
 * `tmp/**` is gitignored probe scratch, outside `treeFingerprint()` and the gate, so a live partner
 * probe must not redden `lint`. `.github/**` is the external modernize runtime, safe while `.github`
 * holds zero tracked files. The rest of the ignore list mirrors the shared build and test outputs.
 *
 * Every `'off'` entry below is a documented, deliberate exception carried forward from the retired
 * ESLint config; a new finding is fixed in code rather than silenced here. The linter option
 * `reportUnusedDisableDirectives` makes a disable that no longer guards a finding a lint error.
 */
export default defineConfig(
    strictConfig({
        ignores: [
            'packages/fonts/scripts/dist/**',
            'tmp/**',
            '.github/**',
            'dist/**',
            'node_modules/**',
            'test-results/**',
            'playwright-report/**',
            'blob-report/**',
            'tests/e2e/__screenshots__/**',
        ],
        rules: {
            // Geometry and layout are made of dimension literals; naming every 0.35 would bury the arithmetic.
            'no-magic-numbers': 'off',
            // Style and layout objects are ordered by visual meaning; alphabetical keys scatter the tokens.
            'sort-keys': 'off',
            // One binding per statement keeps diffs and blame readable.
            'one-var': 'off',
            // `x`, `y`, `w`, `h`, `r`, `t`, `dx`, `dy` are this domain's vocabulary.
            'id-length': 'off',
            // Import blocks are grouped by origin and read as a unit; declaration order cannot express it.
            'sort-imports': 'off',
            // Declarations are used for hoisting and top-down reading order, which must not be reordered.
            'func-style': 'off',
            // `undefined` is the TypeScript idiom; the rule's only alternative is `void 0`.
            'no-undefined': 'off',
            // Comment casing is prose, not code: the rule cannot tell an identifier from a word.
            'capitalized-comments': 'off',
            // A ternary is how this codebase states a two-branch value.
            'no-ternary': 'off',
            // The defaults sit below nearly every rendering function; `complexity` is the real guard.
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
            // Types are hoisted by TypeScript and helpers are declared below their entry point.
            'no-use-before-define': 'off',
            // `import type` must stay a separate statement.
            'no-duplicate-imports': 'off',
            // Conflicts with `unicorn/no-useless-undefined`; TypeScript enforces return consistency.
            'typescript/consistent-return': 'off',
            // Declaration-then-assign is how optional wiring (canvas, model, style) is set up.
            'init-declarations': 'off',
            // A `_` prefix marks an intentionally unused parameter.
            'no-underscore-dangle': 'off',
            // Immutability is enforced where it matters (`Readonly<>` on model types), not every parameter.
            'typescript/prefer-readonly-parameter-types': 'off',
            // Purely syntactic: methods are used where `this` matters, properties where it does not.
            'typescript/method-signature-style': 'off',
            // Classes are public by default; `public` on every member is noise.
            'typescript/explicit-member-accessibility': 'off',
            // Return types are inferred on purpose; annotating every function duplicates signatures.
            'typescript/explicit-function-return-type': 'off',
            'typescript/explicit-module-boundary-types': 'off',
            // `oxc` bans `async`/`await` while `typescript/promise-function-async` requires it; the
            // codebase keeps `async`/`await` (owner decision 2026-12-19).
            'oxc/no-async-await': 'off',
        },
        overrides: [
            {
                // CLI scripts and the product build entries print their report; `console` is their
                // output channel.
                files: [
                    'scripts/**/*.ts',
                    'packages/*/scripts/**/*.ts',
                    'packages/build-config/src/assemble-site.ts',
                    'packages/build-config/src/verify-build.ts',
                    'packages/build-config/src/audit-css.ts',
                    'tools/*/src/**/*.ts',
                    'harness/*/src/**/*.ts',
                ],
                rules: { 'no-console': 'off' },
            },
            {
                // An app's entry reports a declined boot and the `?validate-styles` diagnostic to the console.
                files: ['**/src/index.ts'],
                rules: { 'no-console': 'off' },
            },
        ],
        options: { typeAware: true, reportUnusedDisableDirectives: 'error' },
    })
);
