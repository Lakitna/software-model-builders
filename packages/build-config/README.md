# @repo/build-config

The shared tsdown factory both apps build with: one browser bundle, plus the copy-and-minify step
for `index.html` and `styles.css`.

**Exports.** `defineWebBuild(options)` returns the tsdown config for an app; `WebBuildOptions` names
the app-specific bits (entries, output dir, HTML/CSS inputs).

**Invariants.** A builder ships as exactly three files plus `fonts/`, so the factory emits one JS
bundle and never splits chunks. `@repo/*` runtime imports must be `devDependencies` of the app —
tsdown externalises `dependencies`, which would leave a bare specifier that fails at boot.

**Belongs elsewhere.** Anything app-specific (entry names, HTML tweaks). This package knows no
builder and no model.
