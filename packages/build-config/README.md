# @repo/build-config

The shared tsdown factory for the builder apps: one browser bundle plus the copy-and-minify step for
`index.html` and `styles.css`.

**Exports.** `defineWebBuild(options)` returns the tsdown config for an app; `WebBuildOptions` names
the app-specific bits (entries, output dir, HTML/CSS inputs). The shell helpers - `ShellOptions`,
`ShellOptionsInput`, `createShellOptions`, `SHELL_VALUE_KEYS`, `SHELL_OPTION_KEYS`, `ExportOption`,
`DEFAULT_SHELL_TEMPLATE`, `joinSheets` and `renderShell` - build and render the shared app shell.

**Invariants.** A builder ships as exactly three files, so the factory emits one JS bundle and never
splits chunks. The font copy it adds is for standalone dev only - the assembled site ships one
shared `dist/fonts/` folder and the bundles reference it as `../fonts/`. `@repo/*` runtime imports
must be `devDependencies` of the app - tsdown externalises `dependencies`, which would leave a bare
specifier that fails at boot.

**Belongs elsewhere.** Anything app-specific (entry names, HTML tweaks). This package knows no
builder and no model. The generic Node CLI bundling factory lives in
`@repo/harness-node-tool-build`.

**Product build entries.** This package temporarily hosts the product-side CLI entries until the
tools tier grows its own `site-build` and `css-audit` members: `src/assemble-site.ts`,
`src/verify-build.ts` and `src/audit-css.ts` build into the package's own `dist/`, and
`audit-css-declarations.json` sits at the package root beside the source.
