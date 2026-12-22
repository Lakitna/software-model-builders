# Requirements — tool-css-audit

### REQ-tool-css-audit-01 — The dead-CSS audit rejects undeclared and stale selectors

- `audit-css` runs PurgeCSS over the shared chrome sheets and every app's `styles.css` against all
  app, package and tool sources, and exits 1 for any unused selector not declared in
  `tools/css-audit/audit-css-declarations.json` and for any declaration that is no longer unused.
  The declarations resolve from the package root for both the source tree and the built
  `tools/dist/audit-css.js` entry and are never copied into the output folder.
