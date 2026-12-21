# Requirements — harness-oxlintcfg

### REQ-harness-oxlintcfg-01 — The portable strict base

- The factory returns every non-nursery category (`correctness`, `suspicious`, `pedantic`, `perf`,
  `style`, `restriction`) at `error` and `nursery` at `off`.
- Its plugin namespaces are exactly `eslint`, `typescript`, `unicorn` and `oxc`; `nursery`,
  `import`, `node`, `vitest` and `promise` are not enabled by the base.
- `complexity` is on with `max: 20` and core `max-params` is on with `max: 5`; the base carries no
  other rule entries and no rule exception.
- The factory output and source embed no repo path, repo directory name, app/package/tool glob or
  workspace-specific rule exception.

### REQ-harness-oxlintcfg-02 — Caller-owned options

- `StrictConfigOptions` accepts the caller's extra `ignores`, `rules`, `overrides` and linter
  `options`; the returned config applies them over the base without dropping the base limits.
- A documented rule exception belongs in the caller's own config (`rules` or an `overrides` block),
  not in this package.

### REQ-harness-oxlintcfg-03 — Inline disables carry a reason

- Every inline `oxlint-disable` or `eslint-disable` directive in an app, harness, package or tool
  source or test file has a reason on the same line (after `--`) or on the line immediately above
  it.
