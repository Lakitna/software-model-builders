# Requirements — tool-site-build

### REQ-tool-site-build-01 — Site assembly writes the deployable site

- `assemble-site` discovers every app under `apps/`, copies each app's `dist/web` without its
  per-app `fonts/` copy, copies `site/index.html`, `site/licenses.html` (and `site/404.html` when
  present), and ships `packages/fonts/src/fonts` once as `dist/fonts/`.

### REQ-tool-site-build-02 — `verify:dist` enforces the deployable output contract

- `verify-build` fails the assembled site when the landing page omits a builder, omits the
  `./licenses.html` link or carries scaffold placeholder copy, when `dist/licenses.html` is missing,
  when a builder directory is not exactly `index.html`, `styles.css` and one JS bundle, when a
  bundle leaks a bare `@repo/*` specifier or does not reference `../fonts/`, when a page uses a
  root-absolute URL, when CSS forces uppercase text, when copied HTML or CSS is not minified, or
  when the shared font set is missing, empty, carries a non-woff2 file or ships byte-identical
  files.
