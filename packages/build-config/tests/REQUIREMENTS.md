# Requirements → test traceability

What `@repo/build-config` promises: one tsdown recipe for a browser app, so the parts of a build
that must be identical (chrome sheet order, shell rendering, minification) exist once.

**Tiers.**

| Tier | Tool                                               | Location | Encodes                                            |
| ---- | -------------------------------------------------- | -------- | -------------------------------------------------- |
| —    | none                                               | —        | A build recipe is proven by the build it produces. |
| —    | `pnpm build` + `pnpm verify:dist` + the site suite | —        | Both apps build through it on every gate run.      |

**Why no tests here.** The factory's whole output is files on disk and a working page; a unit test
would have to fabricate those and would then be testing the fabrication. The gate builds both apps
with it, `verify:dist` inspects the artefacts (single font copy, no absolute font URLs), and the
site suite loads the assembled result in two engines.

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — One web bundle per app

- `defineWebBuild({ entry, outName })` bundles the app's entry (default `src/index.ts`) to
  `dist/web/<outName>.js` as an ES module for the browser, minified.

### REQ-02 — The shared chrome sheet loads first

- `chromeStyles` is concatenated **before** the app's own stylesheet, so an app rule of equal
  specificity still wins. Reversing the order would let the shared reset override an app's decision.

### REQ-03 — The shell is generated, not copied

- `shell: { template, values }` renders `dist/web/index.html` from the shared template.
- Every `{{TOKEN}}` must be filled: an unfilled token is an error, because a typo here would
  otherwise ship a page with no title or no canvas id.
- Values are inserted literally — a `$&` in a title is text, not a replacement pattern.

### REQ-04 — Static assets are minified

- Copied HTML and CSS are minified on `build:done`, which fires after the bundle and the copied
  files are on disk — in build and watch mode alike.

### REQ-05 — Watch mode has one documented blind spot

- `tsdown -w` copies `src/` only: a change to the shared chrome sheet or the shell template needs a
  restart. This is a limitation, documented here so it is not rediscovered as a "CSS bug".

## Traceability

| REQ | Proven by                                                                    |
| --- | ---------------------------------------------------------------------------- |
| 01  | `pnpm build` for both apps · the site suite loads the bundle                 |
| 02  | `verify:dist` (one chrome block per bundle) · each app's visual baselines    |
| 03  | `verify:dist` (shell ids present) · every GUI suite boots the generated page |
| 04  | `verify:dist` (minified CSS/HTML)                                            |
| 05  | documented here only — it is a tool limitation, not behaviour to assert      |
