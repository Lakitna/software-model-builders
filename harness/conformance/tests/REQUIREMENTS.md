# Requirements - harness-conformance

### REQ-harness-conformance-01 — The source size budget holds across the workspace tiers

- Every `.ts` file under `apps/*/src`, `packages/*/src`, `harness/*/src` and `tools/*/src` stays at
  or under 400 lines, and each app's `src/editor.ts` entry — the module an app manifest imports with
  `from './editor'` — stays at or under 120. Every tier's discovered source list is asserted
  non-empty, and the entry budget measures the shipped builders and nothing else.

### REQ-harness-conformance-02 — Generic tier readers classify members and fail loudly

- `harness/conformance/helpers.ts` resolves the checkout root from its own module path and owns the
  recursive file reader, the `appNames`, `packageNames`, `harnessNames` and `toolNames` classifiers,
  `nonEmpty` and `withoutComments`. A workspace member is a directory carrying `package.json`; an
  app also carries `src/` and is named when it has lost it. `nonEmpty` returns the collection
  unchanged or throws naming it. The product style, registry and suite scanners stay in
  `tests/workspace/helpers.ts`.

### REQ-harness-conformance-03 — Tier bundling configs emit into shared output folders without cleaning

- Every `harness/*` bundling config emits into `harness/dist/` and every bundled `tools/*` config
  emits into `tools/dist/` through `defineNodeToolBuild` with `clean: false`, unique entry names
  within each shared folder, and every `harness/dist/<entry>.js` / `tools/dist/<entry>.js` citation
  in the root scripts and owning tests names a declared entry. The product tools tier is the seven
  committed members: the bundled CLI members and the config-free JIT or tests-only members.

### REQ-harness-conformance-04 — The workspace typechecks with one compiler pair

- Every `typecheck`, `typecheck:src`, `typecheck:config` and `typecheck:tests` script in the root
  and every workspace member invokes `tsrs` and none invokes `tsc`, and the scaffold template's
  typecheck scripts do the same. The installed `typescript` version equals the `typescriptVersion`
  reported by the installed `tsrs`.

### REQ-harness-conformance-05 — The verify gate runs a secret scan

- The root `verify:secrets` script runs `secretlint "**/*"` through `.secretlintrc.json`'s
  `@secretlint/secretlint-rule-preset-recommend` preset, `harness/gate/src/verify.ts` runs it as the
  `checks`-phase `verify:secrets` task with command `pnpm verify:secrets`, and the installed CLI
  fails on a secret-shaped fixture and passes a clean file.
