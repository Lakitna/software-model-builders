import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory. This package is a devDependency of the GUI suites only:
 * nothing under any app's `src/` may import it, and `tsdown` never sees it.
 *
 * `tsconfigNode: true` — `playwright.config.ts` is type-checked through `tsconfig.node.json`.
 */
export default [
    ...strictConfig({
        rootDir: import.meta.dirname,
        tsconfigNode: true,
    }),
    {
        // Same reason as the apps' `tests/e2e/**` override: these callbacks are serialised and run
        // in the browser, so the browser globals they touch really are in scope. Rule patterns are
        // package-relative, which is why this cannot live in the shared config.
        files: ['src/**'],
        languageOptions: {
            globals: {
                document: 'readonly',
                localStorage: 'readonly',
                navigator: 'readonly',
                window: 'readonly',
            },
        },
    },
];
