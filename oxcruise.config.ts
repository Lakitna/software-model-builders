/**
 * Module-boundary rules for `pnpm boundaries` (`oxcruise apps harness packages tools`).
 * Product members (apps, packages, tools) may import `@repo/harness-*` public entries and an app may
 * import a product tool library's public entry; no harness member imports apps, packages or tools;
 * no package imports an app or a tool; no tool imports an app or another tool; no app imports
 * another app; no `src/` imports `@repo/e2e-support`; only the listed public entries may be
 * imported (no deep imports); no runtime cycles; no path into node_modules.
 * Every `forbid` rule sets `typeOnly: false`, so only runtime imports are boundary edges: an
 * `import type` edge is not a boundary violation. The five `correctness` rules besides
 * `circular-dependencies` are off so only cycles and the boundaries above run; unused-code checks
 * stay with Knip.
 */
import { defineConfig } from 'oxcruise';

/**
 * Harness package entries that a product member may import: only the packages that export source
 * through their package manifest are listed, so a deep import into a harness member is forbidden.
 */
const HARNESS_PUBLIC_ENTRIES = [
    '!harness/node-tool-build/src/index.ts',
    '!harness/oxlint-config/src/index.ts',
    '!harness/scaffold/src/index.ts',
    '!harness/test-config/src/index.ts',
    '!harness/workspace-state/src/index.ts',
];

export default defineConfig({
    entries: ['apps', 'packages', 'tools', 'harness'],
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
        // Deliberately off: the boundary contract is cycles plus the forbid rules below; Knip owns
        // unused-code checks.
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
            message: 'A product tool must never depend on a builder app.',
            from: 'tools/**',
            to: { path: 'apps/**', typeOnly: false },
        },
        {
            name: 'no-package-to-tool',
            level: 'error',
            message:
                'Product tooling is a separate tier: no product runtime package may import a tool.',
            from: 'packages/**',
            to: { path: 'tools/**', typeOnly: false },
        },
        {
            name: 'no-tool-to-tool',
            level: 'error',
            message:
                'Product tools are independent workspace members: none may import another. Shared product-side primitives belong in a package.',
            from: 'tools/{c1}/**',
            to: { path: ['tools/**', '!tools/{c1}/**'], typeOnly: false },
        },
        {
            name: 'no-harness-to-product',
            level: 'error',
            message:
                'The harness is product-free: no harness member may import an app, package or tool. Product members may import @repo/harness-* instead.',
            from: 'harness/**',
            to: { path: ['apps/**', 'packages/**', 'tools/**'], typeOnly: false },
        },
        {
            name: 'no-src-into-e2e-support',
            level: 'error',
            message:
                'REQ-tool-e2e-support-06: @repo/e2e-support is Playwright plumbing for the suites only. It is a workspace devDependency, so an import from src/ would still resolve and bundle — the rule is enforced here rather than trusted.',
            from: ['{apps,packages,tools}/*/src/**', '!tools/e2e-support/src/**'],
            to: { path: 'tools/e2e-support/**', typeOnly: false },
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
            name: 'no-deep-imports-into-harness',
            level: 'error',
            message:
                'A harness member exposes only its public source entries: import a harness public entry, never a file inside a harness package.',
            from: 'harness/{c1}/**',
            to: {
                path: ['harness/**', '!harness/{c1}/**', ...HARNESS_PUBLIC_ENTRIES],
                typeOnly: false,
            },
        },
        {
            name: 'no-deep-imports-from-product-into-harness',
            level: 'error',
            message:
                'A product member may import a harness package only through its public source entries, never a file inside it.',
            from: '{apps,packages,tools}/**',
            to: {
                path: ['harness/**', ...HARNESS_PUBLIC_ENTRIES],
                typeOnly: false,
            },
        },
        {
            name: 'no-deep-imports-into-tools',
            level: 'error',
            message:
                'A product-layer tool exposes only its public entries: import `@repo/<name>`, never a file inside a tool.',
            from: '{apps,packages,harness}/**',
            to: {
                path: [
                    'tools/**',
                    '!tools/*/src/index.ts',
                    '!tools/web-build/src/tsdown.ts',
                    '!tools/app-test-config/src/index.ts',
                    '!tools/e2e-support/src/index.ts',
                ],
                typeOnly: false,
            },
        },
        {
            name: 'no-path-into-node-modules',
            level: 'error',
            message: 'Never reach into node_modules by path; import the package specifier.',
            from: '{apps,harness,packages,tools}/**',
            to: {
                path: ['**/node_modules/**', '!**/node_modules/.pnpm/**'],
                typeOnly: false,
            },
        },
    ],
});
