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
