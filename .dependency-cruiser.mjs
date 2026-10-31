/**
@type {import('dependency-cruiser').IConfiguration}
*/
export default {
    forbidden: [
        {
            name: 'no-app-to-app',
            severity: 'error',
            comment:
                'The two builders are independent apps: neither may import the other. Shared behaviour belongs in @repo/*.',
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
            from: { path: '^(apps|packages)/([^/]+)/' },
            to: {
                path: '^packages/([^/]+)/',
                // Same-package imports are fine; cross-package imports may only land on the single
                // exports["."] target. Every package uses src/index.ts except theme/fonts/
                // build-config, whose entries keep the names their native-ESM config loading needs.
                pathNot: [
                    '^packages/$2/',
                    String.raw`^packages/[^/]+/src/(index|theme|fonts|tsdown)\.ts$`,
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
            from: { path: '^(apps|packages)/' },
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
            path: String.raw`^(dist|node_modules|\.baseline)/`,
        },
        reporterOptions: {
            text: { highlightFocused: true },
        },
    },
};
