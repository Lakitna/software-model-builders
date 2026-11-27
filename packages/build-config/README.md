# @repo/build-config

The shared tsdown factory the three builders build with: one browser bundle, plus the
copy-and-minify step for `index.html` and `styles.css`.

**Exports.** `defineWebBuild(options)` returns the tsdown config for an app; `WebBuildOptions` names
the app-specific bits (entries, output dir, HTML/CSS inputs).

**Invariants.** A builder ships as exactly three files, so the factory emits one JS bundle and never
splits chunks. The font copy it adds is for standalone dev only — the assembled site ships one
shared `dist/fonts/` folder and the bundles reference it as `../fonts/`. `@repo/*` runtime imports
must be `devDependencies` of the app — tsdown externalises `dependencies`, which would leave a bare
specifier that fails at boot.

**Belongs elsewhere.** Anything app-specific (entry names, HTML tweaks). This package knows no
builder and no model.
