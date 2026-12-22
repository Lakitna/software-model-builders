# Requirements — harness-scaffold

The `@repo/harness-scaffold` generic template renderer: the template file walk, placeholder
substitution and validation, `oxfmt` formatting, and writing rendered files to a target directory.
It knows no product, app path, bundle name or other product fact.

### REQ-harness-scaffold-01 — A template directory renders in memory or reports every problem

- `renderTemplateDirectory` walks nested template files, strips a `.tmpl` suffix, substitutes the
  supplied placeholders in both the target path and the content, and returns the rendered files
  without writing. An unknown placeholder, an unresolved placeholder left after substitution in
  either the content or the target path, an unparsable `package.json` or a formatter error is
  collected as a problem naming the target.

### REQ-harness-scaffold-02 — Rendered templates write to their targets

- `writeRenderedTemplates` creates missing parent directories and writes every rendered file's exact
  content to its target path.

### REQ-harness-scaffold-03 — A rendered file is formatted as its target file type

- `formatTemplate` runs the repository `oxfmt` CLI in stdin mode with the target path as
  `--stdin-filepath`, so a rendered file follows the repository formatter config and its target
  parser, and throws when oxfmt exits non-zero.
