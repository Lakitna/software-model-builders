/**
 * Module-boundary rules for `pnpm boundaries` (`oxcruise apps harness packages tools`).
 * The rule set matches the former `.dependency-cruiser.mjs`: no app to app, package to app,
 * tool to app, package to tool, app to tool or tool to tool; no src into e2e-support; no deep
 * imports into packages; no runtime cycles; no path into node_modules. Every `forbid` rule has
 * `typeOnly: false` because dependency-cruiser erased `import type` edges before evaluating
 * rules; the five `correctness` rules besides `circular-dependencies` are off for the same
 * parity reason (only cycles and the boundaries above run; unused-code checks stay with Knip).
 */
import { defineConfig } from 'oxcruise';

export default defineConfig({
    entries: ['apps', 'harness', 'packages', 'tools'],
    ignorePatterns: ['**/dist/**', '**/node_modules/.pnpm/**', '**/.baseline/**'],
    doNotFollow: ['**/node_modules/**'],
    resolve: {
        conditions: ['import', 'require', 'node', 'default'],
    },
    // Unused-code checks stay with Knip; only the cycle and boundary rules run here.
    categories: {
        suspicious: 'off',
    },
    rules: {
        'circular-dependencies': 'error',
        // dependency-cruiser did not run these checks; keep their defaults (correctness: error) off.
        'undeclared-packages': 'off',
        'dev-dependencies-in-production': 'off',
        'dependencies-on-tests': 'off',
        'cross-package-relative-dependencies': 'off',
        'unresolved-dependencies': 'off',
    },
    forbid: [
        {
            name: 'no-app-to-app',
            level: 'error',
            message:
                'The three builders are independent apps: none may import another. Shared behaviour belongs in @repo/*.',
            from: 'apps/{c1}/**',
            to: { path: ['apps/**', '!apps/{c1}/**'], typeOnly: false },
        },
        {
            name: 'no-package-to-app',
            level: 'error',
            message: 'A shared package must never depend on an app.',
            from: 'packages/**',
            to: { path: 'apps/**', typeOnly: false },
        },
        {
            name: 'no-tool-to-app',
            level: 'error',
            message: 'A workspace tool is machinery; it must never depend on a builder app.',
            from: 'tools/**',
            to: { path: 'apps/**', typeOnly: false },
        },
        {
            name: 'no-package-to-tool',
            level: 'error',
            message: 'Tools are CLI packages, not libraries: no package may import one.',
            from: 'packages/**',
            to: { path: 'tools/**', typeOnly: false },
        },
        {
            name: 'no-app-to-tool',
            level: 'error',
            message: 'Tools are CLI packages, not libraries: no builder app may import one.',
            from: 'apps/**',
            to: { path: 'tools/**', typeOnly: false },
        },
        {
            name: 'no-tool-to-tool',
            level: 'error',
            message:
                'Tools are independent CLIs: none may import another. Shared process code belongs in a package.',
            from: 'tools/{c1}/**',
            to: { path: ['tools/**', '!tools/{c1}/**'], typeOnly: false },
        },
        {
            name: 'no-src-into-e2e-support',
            level: 'error',
            message:
                'REQ-pkg-e2e-06: @repo/e2e-support is Playwright plumbing for the suites only. It is a workspace devDependency, so an import from src/ would still resolve and bundle — the rule is enforced here rather than trusted.',
            from: ['{apps,packages}/*/src/**', '!packages/e2e-support/src/**'],
            to: { path: 'packages/e2e-support/**', typeOnly: false },
        },
        {
            name: 'no-deep-imports-into-packages',
            level: 'error',
            message:
                'Packages expose only their public entries: import `@repo/<name>`, never a file inside a package. Imports within the same package stay allowed.',
            from: 'packages/{c1}/**',
            to: {
                path: [
                    'packages/**',
                    '!packages/{c1}/**',
                    '!packages/*/src/index.ts',
                    '!packages/*/src/theme.ts',
                    '!packages/*/src/fonts.ts',
                    '!packages/*/src/tsdown.ts',
                    '!packages/*/src/chrome/sheets.ts',
                ],
                typeOnly: false,
            },
        },
        {
            name: 'no-deep-imports-from-app-or-tool',
            level: 'error',
            message:
                'An app or tool may import a package only through its public entries, never a file inside it.',
            from: '{apps,tools}/**',
            to: {
                path: [
                    'packages/**',
                    '!packages/*/src/index.ts',
                    '!packages/*/src/theme.ts',
                    '!packages/*/src/fonts.ts',
                    '!packages/*/src/tsdown.ts',
                    '!packages/*/src/chrome/sheets.ts',
                ],
                typeOnly: false,
            },
        },
        {
            name: 'no-path-into-node-modules',
            level: 'error',
            message: 'Never reach into node_modules by path; import the package specifier.',
            from: '{apps,packages,tools}/**',
            to: {
                path: ['**/node_modules/**', '!**/node_modules/.pnpm/**'],
                typeOnly: false,
            },
        },
    ],
});
