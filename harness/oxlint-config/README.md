# @repo/harness-oxlint-config

The one portable, category-first strict oxlint config factory for the workspace.

**Exports.** `strictConfig(options)` returns the base config with every non-nursery category at
`error`: `correctness`, `suspicious`, `pedantic`, `perf`, `style`, `restriction` (and `nursery`
off). Its explicit plugin namespaces are `eslint`, `typescript`, `unicorn` and `oxc`; `import`,
`promise`, `node`, `vitest` and `nursery` are not enabled by default. `complexity` is capped at 20
and the core `max-params` rule at 5. `StrictConfigOptions` takes the caller's extra `ignores`,
`rules`, `overrides` and linter `options`; `OxlintRuleOverride` is the override shape.

**Portable contract.** The package encodes no repo path, repo directory name, app/package/tool glob
or workspace-specific rule exception. The repo-local root `oxlint.config.ts` supplies the ignore
list, the documented rule exceptions (each with its reason) and the console overrides.

**Type-aware backend.** The root config sets
`options: { typeAware: true, reportUnusedDisableDirectives: 'error' }`; oxlint resolves the
type-aware backend through `tsrs` (pinned at the repo root), which embeds the TypeScript compiler
and resolves JIT `@repo/*` packages to their `src/` without a `dist` or `.d.ts`. An inline disable
that no longer guards a finding is a lint error.

**Known missing rules versus the old ESLint stack.** `@typescript-eslint/max-params` is replaced by
the core `max-params` (it does not count constructor parameters); `unicorn/isolated-functions` and
`unicorn/no-top-level-side-effects` are absent in oxlint 1.98.0 and dropped. The old exception list
also named `@typescript-eslint/naming-convention`, `@typescript-eslint/member-ordering` and
`unicorn/no-asterisk-prefix-in-documentation-comments`; oxlint 1.98.0 implements no such rules, so
those entries are dropped rather than approximated.

**Adding a documented exception.** Put the rule `'off'` with a one-line reason in the caller's own
config (`rules` or an `overrides` block), not in this package: the package stays reusable outside
this workspace.
