# Requirements — pkg-buildcfg

### REQ-pkg-buildcfg-01 — One web bundle per app

- `defineWebBuild({ entry, outName })` bundles the app's entry (default `src/index.ts`) to
  `dist/web/<outName>.js` as an ES module for the browser, minified.

### REQ-pkg-buildcfg-02 — The shared chrome sheet loads first

- `chromeStyles` is concatenated **before** the app's own stylesheet, so an app rule of equal
  specificity still wins. Reversing the order would let the shared reset override an app's decision.

### REQ-pkg-buildcfg-03 — The shell is generated, not copied

- `shell: { template, values }` renders `dist/web/index.html` from the shared template.
- Every `{{TOKEN}}` must be filled: an unfilled token is an error, because a typo here would
  otherwise ship a page with no title or no canvas id.
- Values are inserted literally — a `$&` in a title is text, not a replacement pattern.

### REQ-pkg-buildcfg-04 — Static assets are minified

- Copied HTML and CSS are minified on `build:done`, which fires after the bundle and the copied
  files are on disk — in build and watch mode alike.

### REQ-pkg-buildcfg-05 — Watch mode has one documented blind spot

- `tsdown -w` copies `src/` only: a change to the shared chrome sheet or the shell template needs a
  restart. This is a limitation, documented here so it is not rediscovered as a "CSS bug".

### REQ-pkg-buildcfg-06 — An app types its own words, not the shell's plumbing

- `createShellOptions({ outName, title, … })` returns the `ShellOptions` `defineWebBuild` needs:
  `BUNDLE` is derived from `outName` and `template` defaults to the shared shell, so an app cannot
  forget or typo either. Everything an app passes is genuinely its own (its words, canvas id, file
  names); it never repeats the template path or the bundle-with-extension.

### REQ-pkg-buildcfg-07 — `dev` is `build`, still watching

- Every app's `dev` script is its `build` script plus the trailing ` -w`, so a watch session runs
  the same typechecks a one-shot build does. The two drifted twice (`build` gained a typecheck step
  `dev` never got), which let watch mode hide errors the build would reject; the parity is asserted
  for every app and for the scaffold template, so a new builder cannot reintroduce the gap.

### REQ-pkg-buildcfg-08 — A Node tool build emits stable ESM bundles

- `defineNodeToolBuild({ entries, outDir })` returns one self-contained tsdown config per entry,
  each emitting one ESM bundle at `<outDir>/<key>.js` for Node 22, unminified and without type
  declarations, with code splitting off and `clean: false` on every config. The `.js` extension is
  fixed, not content-hashed, so a built tool can spawn a sibling by name. Each `tools/*` config
  passes the shared `TOOLS_OUT_DIR` (`../../tools/dist`) so every tool builds into one folder; the
  factory never cleans it, because a clean would delete another tool's entry or one a live process
  is loading. The trade-off is a stale file left by a removed entry, pruned by deleting
  `tools/dist/` while no gate or build runs.
