/**
@type {import('dependency-cruiser').IConfiguration}
*/
export default {
    forbidden: [
        {
            name: 'no-app-to-app',
            severity: 'error',
            comment:
                'The three builders are independent apps: none may import another. Shared behaviour belongs in @repo/*.',
            from: { path: '^apps/([^/]+)/' },
            to: { path: '^apps/(?!$1/)([^/]+)/' },
        },
        {
            name: 'no-package-to-app',
            severity: 'error',
            comment: 'A shared package must never depend on an app.',
            from: { path: '^packages/' },
            to: { path: '^apps/' },
        },
        {
            name: 'no-tool-to-app',
            severity: 'error',
            comment: 'A workspace tool is machinery; it must never depend on a builder app.',
            from: { path: '^tools/' },
            to: { path: '^apps/' },
        },
        {
            name: 'no-package-to-tool',
            severity: 'error',
            comment: 'Tools are CLI packages, not libraries: no package may import one.',
            from: { path: '^packages/' },
            to: { path: '^tools/' },
        },
        {
            name: 'no-app-to-tool',
            severity: 'error',
            comment: 'Tools are CLI packages, not libraries: no builder app may import one.',
            from: { path: '^apps/' },
            to: { path: '^tools/' },
        },
        {
            name: 'no-tool-to-tool',
            severity: 'error',
            comment:
                'Tools are independent CLIs: none may import another. Shared process code belongs in a package.',
            from: { path: '^tools/([^/]+)/' },
            to: { path: '^tools/(?!$1/)' },
        },
        {
            name: 'no-src-into-e2e-support',
            severity: 'error',
            comment:
                'REQ-pkg-e2e-06: @repo/e2e-support is Playwright plumbing for the suites only. It is a workspace devDependency, so an import from src/ would still resolve and bundle — the rule is enforced here rather than trusted.',
            from: {
                path: '^(apps|packages)/[^/]+/src/',
                // The package's own modules import each other; only an OUTSIDE `src/` is a violation.
                pathNot: '^packages/e2e-support/src/',
            },
            to: { path: '^packages/e2e-support/' },
        },
        {
            name: 'no-deep-imports-into-packages',
            severity: 'error',
            comment:
                'Packages expose exactly one entry point — the target of their exports["."]: import `@repo/<name>`, never a file inside a package. Imports within the same package stay allowed.',
            from: { path: '^packages/([^/]+)/' },
            to: {
                path: '^packages/([^/]+)/',
                // Same-package imports are fine; cross-package imports may only land on the single
                // exports["."] target. Every package uses src/index.ts except theme/fonts/
                // build-config and styles' chrome-sheets subpath, whose entries keep the names
                // their native-ESM config loading needs.
                // `$1` is the importer's own package: `from` is scoped to `packages/`, so the
                // exemption cannot leak to an app or tool named like a package (rule below).
                pathNot: [
                    '^packages/$1/',
                    String.raw`^packages/[^/]+/src/(index|theme|fonts|tsdown|chrome/sheets)\.ts$`,
                ],
            },
        },
        {
            name: 'no-deep-imports-from-app-or-tool',
            severity: 'error',
            comment:
                'An app or tool may import a package only through its exports["."] entry, never a file inside it. This rule has no importer-name exemption: a tier name that happens to equal a package name (`tools/build-config`, `apps/build-config`) must not become an exemption from `packages/build-config` internals. The self-contained `chrome-sheets` subpath is the one deliberate exception, for native-ESM config loading.',
            from: { path: '^(apps|tools)/' },
            to: {
                path: '^packages/([^/]+)/',
                pathNot: [
                    String.raw`^packages/[^/]+/src/(index|theme|fonts|tsdown|chrome/sheets)\.ts$`,
                ],
            },
        },
        {
            name: 'no-circular',
            severity: 'error',
            comment: 'Circular imports make boot order and bundling fragile.',
            from: {},
            to: { circular: true },
        },
        {
            name: 'no-path-into-node-modules',
            severity: 'error',
            comment: 'Never reach into node_modules by path; import the package specifier.',
            from: { path: '^(apps|packages|tools)/' },
            to: { path: 'node_modules', pathNot: String.raw`node_modules/\.pnpm/` },
        },
    ],
    options: {
        doNotFollow: { path: 'node_modules' },
        enhancedResolveOptions: {
            exportsFields: ['exports'],
            conditionNames: ['import', 'require', 'node', 'default'],
        },
        exclude: {
            path: String.raw`(^|/)(dist|node_modules|\.baseline)/`,
        },
        reporterOptions: {
            text: { highlightFocused: true },
        },
    },
};
