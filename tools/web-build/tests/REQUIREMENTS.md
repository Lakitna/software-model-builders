# Requirements — tool-web-build

### REQ-tool-web-build-01 — One web bundle per app

- `defineWebBuild({ entry, outName })` bundles the app's entry (default `src/index.ts`) to
  `dist/web/<outName>.js` as an ES module for the browser, minified.

### REQ-tool-web-build-02 — The shared chrome sheet loads first

- `chromeStyles` is concatenated **before** the app's own stylesheet, so an app rule of equal
  specificity still wins. Reversing the order would let the shared reset override an app's decision.

### REQ-tool-web-build-03 — The shell is generated, not copied

- `shell: { template, values }` renders `dist/web/index.html` from the shared template.
- Every `{{TOKEN}}` must be filled: an unfilled token is an error, because a typo here would
  otherwise ship a page with no title or no canvas id.
- Values are inserted literally — a `$&` in a title is text, not a replacement pattern.

### REQ-tool-web-build-04 — Static assets are minified

- Copied HTML and CSS are minified on `build:done`, which fires after the bundle and the copied
  files are on disk — in build and watch mode alike.

### REQ-tool-web-build-05 — Watch mode has one documented blind spot

- `tsdown -w` copies `src/` only: a change to the shared chrome sheet or the shell template needs a
  restart. This is a limitation, documented here so it is not rediscovered as a "CSS bug".

### REQ-tool-web-build-06 — An app types its own words, not the shell's plumbing

- `createShellOptions({ outName, title, … })` returns the `ShellOptions` `defineWebBuild` needs:
  `BUNDLE` is derived from `outName` and `template` defaults to the shared shell, so an app cannot
  forget or typo either. Everything an app passes is genuinely its own (its words, canvas id, file
  names); it never repeats the template path or the bundle-with-extension.

### REQ-tool-web-build-07 — `dev` is `build`, still watching

- Every app's `dev` script is its `build` script plus the trailing ` -w`, so a watch session runs
  the same typechecks a one-shot build does. The two drifted twice (`build` gained a typecheck step
  `dev` never got), which let watch mode hide errors the build would reject; the parity is asserted
  for every app and for the scaffold template, so a new builder cannot reintroduce the gap.
