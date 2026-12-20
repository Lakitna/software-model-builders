# Build & tooling

Index and rules: `model-builders.md`. Site-wide.

- **`pnpm build`** runs `build:tools`, then `pnpm -r build` (each app's `typecheck:config`,
  `typecheck:src` and `tsdown`), then the built `tools/dist/assemble-site.js`. tsdown does not
  typecheck, hence the explicit `tsc`.
- **`defineNodeToolBuild({ entries, outDir = 'dist' })` builds a `tools/*` CLI.** It returns one
  self-contained single-input config per `entries` key: each emits one ESM bundle at
  `<outDir>/<key>.js` with `codeSplitting: false`, `platform: 'node'`, `target: 'node22'`,
  `minify: false`, `dts: false` and `outExtensions: () => ({ js: '.js' })`, so the entry name is
  stable and unhashed even in a `"type": "module"` package. A built `gate` relies on that to spawn
  `verify` from the same folder by name. Every `tools/*` config passes `TOOLS_OUT_DIR`
  (`../../tools/dist`), so all tools emit into the shared `tools/dist/` folder, gitignored by the
  bare `dist` entry. Every config sets `clean: false`: a build overwrites its own files and never
  deletes another tool's entry or one a live process is loading, so concurrent tool builds are safe.
  A stale file from a removed entry is inert and pruned by deleting `tools/dist/` while no gate or
  build runs. The config does not typecheck; the `typecheck` chain stays the typecheck.
  `pnpm build:tools` is `pnpm -r --filter "./tools/*" build`; a single-tool script runs
  `pnpm --filter @repo/tool-<tool> build && node tools/dist/<entry>.js`. A root script that runs a
  built tool usually starts with `build:tools` (or its own tool build); `pnpm gate:wait` is the
  compiled, build-free exception beside a live gate. **Never run `.ts` source with `node`, `tsx` or
  `ts-node`:** type stripping is not the project's build and never typechecks. `pnpm board` builds
  the board's own entry with its scoped `build:cli` into `tools/dist/cli.js` and runs that compiled
  file. The tool tier itself is `monorepo.md`'s. While a Developer edits `tools/board` or
  `tools/gate`, that `build:cli` step can fail transiently on half-written source; read the board
  with the last-built `node tools/dist/cli.js <command>` instead, and never run two `tools/`
  builders at once.
- **The board unit harnesses spawn the compiled CLI.** `tools/board/vitest.config.ts` wires a
  `globalSetup` that builds the board entry once before any spec runs with
  `pnpm --filter @repo/tool-board run build:cli`; the unit specs then spawn `tools/dist/cli.js`
  without building, while the `pnpm board` launch cases rebuild through the root `board` script.
  `fileParallelism: false` keeps spec files serial, so no rebuild overlaps another spec's spawn on
  `tools/dist/cli.js`. `pnpm -r test` stays runnable without a prior `pnpm build:tools`.
- **`@repo/build-config`'s `defineWebBuild({ outName, chromeStyles, shell })`** owns the pipeline:
  ESM, browser, esnext, minify, and a `build:done` hook that writes `dist/web/styles.css` from the
  ordered `chromeStyles` (`styles.md` owns the order), copies the bundled fonts, and renders the app
  shell (`packages/ui/src/app-shell.html` plus the app's `shell.values` and `shell.exportOptions`)
  into `dist/web/index.html`, then minifies both. An app builds `shell` with
  `createShellOptions({ outName, title, description, canvasId, … })`: `BUNDLE` is derived from
  `outName`, and `template` defaults to the shared shell, so an app types only its own words, ids
  and file names. `renderShell` throws on an unfilled token.
- **`styles.css` and `fonts/` are owned only by the `build:done` hook, never by tsdown `copy`.**
  `copy` carries only `src/index.html` when there is no shared shell.
- Root `*.config.ts` and a package's `scripts/` TypeScript are their own Node project
  (`tsconfig.node.json`, output under `node_modules/.cache/tsconfig-node`); app compiler options
  belong to `@repo/typescript-config` (`monorepo.md`).
- **TS 7.1 is the workspace compiler (`typescript: ^7.1.0`, resolved 7.1.2) and `tsdown` is
  `^0.23.11`** (peer `^5.0.0 || ^6.0.0 || ^7.0.0`). The workspace version leads: select the
  workspace TypeScript version in VS Code (the workspace compiler) so the IDE and the CLI share one
  compiler. The old TS 6.0.3 pin and its reason (the editor's bundled compiler, plus the
  `typescript-eslint` `<6.1.0` cap) are history; that tooling is gone. TS 6 widened
  `HTMLElement.hidden` to `boolean | "until-found"`, so `Boolean(el.hidden)` at the menu toggles
  stays. `typescript@7`'s root export is `./lib/version.cjs` with the API under subpaths (`./sync`,
  `./async`, `./ast`): the classic config-parsing API is gone, so
  `packages/typescript-config/tests/unit/tsconfig-reader.ts` parses JSONC and resolves `extends` for
  the config-contract tests. TS 7's declaration emit rejects an exported config whose inferred type
  needs a transitive `.pnpm` path (TS2883); the six app/package factory `playwright.config.ts` files
  compiled by `tsconfig.node.json` (apps `shift-left-right`, `test-automation-mindsets`,
  `test-pyramid`; packages `svg`, `ui`, `e2e-support`) annotate their `config` as
  `PlaywrightTestConfig` from `@playwright/test`, and the scaffold template
  `tools/scaffold/template-builder/playwright.config.ts.tmpl` carries the same annotation, whereas
  the root `playwright.config.ts` needs no annotation because root `tsconfig.json` includes it with
  `noEmit`.
- **Lint is one root `oxlint` pass (`pnpm lint`; `lint:fix` is `oxlint --fix`):** there are no
  per-member lint scripts or configs. Root `oxlint.config.ts` composes the portable
  `@repo/oxlint-config` factory over the root configs, `tests/`, and the app, package and tool
  tiers. The factory sets every non-nursery category (`correctness`, `suspicious`, `pedantic`,
  `perf`, `style`, `restriction`) to `error` with `nursery` off and plugins `eslint`, `typescript`,
  `unicorn`, `oxc`, `complexity` at 20 and core `max-params` at 5. Root `oxlint.config.ts` sets
  `options: { typeAware: true, reportUnusedDisableDirectives: 'error' }` through `tsrs@7.1.0`
  (pinned exact with `oxlint@1.98.0`; never `oxlint-tsgolint`) and owns the ignores, console
  overrides and documented rule-offs with reasons; `oxc/no-async-await` is off by owner decision
  because it contradicts `typescript/promise-function-async`. The type-aware backend resolves JIT
  `@repo/*` packages to `src/` with no `dist` or `.d.ts`, and one root config covers both root
  `*.config.ts` and package `tsconfig.node.json` projects (`packages/fonts/scripts/build-font.ts`,
  `packages/fonts/vitest.config.ts` both reported a seeded violation), so nested configs are not
  needed; the spike measured clean `pnpm exec oxlint --type-aware` at 0.74 s (565 files, 89 rules)
  against an 81.6 s `pnpm lint` baseline. The known missing rules vs ESLint are core `max-params`
  replacing typed `@typescript-eslint/max-params` (no constructor-parameter counting) and absent
  `unicorn/isolated-functions`/`unicorn/no-top-level-side-effects`; the old exception names
  `typescript/naming-convention`, `typescript/member-ordering` and
  `unicorn/no-asterisk-prefix-in-documentation-comments` are absent too and dropped. New findings
  are fixed in code, not silenced by new rule-offs. `reportUnusedDisableDirectives: 'error'` turns
  an inline disable that no longer guards a finding into a lint error. The generated
  `packages/fonts/scripts/dist/**` output stays ignored; the console override covers
  `scripts/**/*.ts`, `packages/*/scripts/**/*.ts` and `tools/*/src/**/*.ts`, and the
  `**/src/index.ts` override covers an app entry's console diagnostic. The category rules ban object
  spread/rest (`oxc/no-rest-spread-properties`), but `Object.assign` with an empty object literal
  conflicts with `prefer-object-spread` and mutating a fresh variable conflicts with
  `unicorn/no-immediate-mutation`, so merges use `Object.assign(<fresh call>, literal)`,
  `Object.assign(structuredClone(base), patch)` for plain data, or explicit fields; the generic
  merges in `packages/styles/src/core/style-factory.ts` constrain their slot types to `object`.
  DOM-bearing or method-bearing records are rebuilt explicitly rather than cloned (`withChips` in
  `packages/ui/src/color-picker/fill-kind.ts`); `require-await`, `typescript/promise-function-async`
  and `typescript/return-await` together need an `await` assigned to a local before returning. The
  removed transitional ESLint wrapper's `prefer-optional-chain` conflicted with
  `oxc/no-optional-chaining`, and its `prefer-global-number-constants` with
  `unicorn/prefer-number-properties` on `NaN`; the `oxlint-disable` comments left at those sites are
  obsolete and wait for the separate suppression-removal cleanup.
- **Script naming (owner rule):** the bare name runs the whole category, and `:sub` selects a slice.
  No script is named after only one of its parts.
- **Formatting is a gate:** `oxfmt` (`.oxfmtrc.json`: `singleQuote`, `semi`, `bracketSpacing`,
  `trailingComma: "es5"`, `printWidth: 100`, `proseWrap: always`, `tabWidth: 4`,
  `sortPackageJson: false`, and a `*.json` override at `tabWidth: 2`) with `format:check` inside
  `verify`. oxfmt lowercases hex literals too (verified on `packages/svg/src/noise.ts`), while
  `unicorn/number-literal-case` demands upper case, so the one affected literal
  (`packages/svg/src/noise.ts:17`) keeps a justified `oxlint-disable`; never disable the rule
  globally. `.vscode/extensions.json` recommends and `.vscode/settings.json` selects
  `oxc.oxc-vscode`, and `.vscode/` is oxfmt-managed like the rest of the repo; `.prettierignore` is
  deleted and its entries live in `.oxfmtrc.json`'s `ignorePatterns`, with `.oxfmtrc.json` itself.
- **`oxfmt --check .` sees everything its ignore sources do not.** oxfmt reads `.gitignore` and the
  config's `ignorePatterns` by default (`--no-ignore=vcs,config` disables either), so a root scratch
  file matching either is outside `format:check` and one matching neither is inside. The
  both-entries rule is `model-builders.md`'s. `FLAKY_TEST.md` and `OWNER_REVIEW.md` carry both
  entries. An unparseable stray reddens `format` and `format:check` with exit 2 on a clean
  repository. `.agents/` is in the same scope, so a skill script is oxfmt-managed source.
- **A repo-wide `pnpm format` in a shared tree reflows another session's uncommitted edits.** While
  a sibling session is live, format only the paths you own with `pnpm exec oxfmt <paths>`.
- **Dead code and dead CSS are gates.** `pnpm deadcode` is `knip`; its three suppressions in
  `knip.jsonc` cover `@fontsource/*` path arithmetic, the root-resolved `purgecss` import and
  root-only catalog entries. **knip never sees CSS.** `pnpm deadcss` runs the built
  `tools/dist/audit-css.js` over every shared and app sheet against the union of all app and package
  sources, with `tools/build/audit-css-declarations.json` holding one `declared` list keyed by exact
  `file` and `selector` with a `reason`; an entry that stops being unused fails. It matches selector
  text only, so a rule naming an attribute used in a `querySelector` survives even when no element
  can hit-test it; a `cursor` rule on a `pointer-events: none` node is dead CSS the gate cannot see,
  so that decision is recorded in the app's memory.
- **`pnpm verify`** is the whole gate, run by the built `verify` tool in three phases:
  `format:check` alone; then `typecheck`, `lint`, `deadcode`, `deadcss`, `verify:risks`,
  `verify:references`, `verify:encoding`, `verify:baselines`, `boundaries` and `verify:workspace` in
  parallel; then `build` and `verify:dist` serially. A failed phase skips the rest (`--keep-going`
  runs them anyway, `--only=` probes one). The `verify:risks` chain is `tests.md`'s. `typecheck`
  needs no built `dist/` because every package exports `./src/*.ts`, and it may not overlap `build`
  because both write the same `tsconfig.node.tsbuildinfo`. `lint` is one root `pnpm lint` (`oxlint`)
  pass. `pnpm test` is separate (unit, e2e and site). **There is no CI workflow**, so `verify` is
  the only gate: a new step belongs in `tools/gate/src/verify.ts` plus `package.json`, and it must
  be green before a ticket leaves the developer.
- **A scoped `test` gate runs one reviewable selection.** `pnpm gate test --ticket <id>` is the only
  form and decides its own scope; passing a scope flag is an unknown-argument error (exit 2, no
  record). `selectTestScope` in `tools/gate/src/change-scope.ts` maps `changedFiles()` to the test
  work. The member list is the committed baseline (`git ls-tree HEAD`), so a newly added or deleted
  member is unmappable and fails closed. A code change runs the member and its dependents with
  `pnpm -r --filter "...{<dir>}" --filter "!<root>"`; an app change adds `test:site`; a non-test
  `packages/` change adds `test:packages` and `test:site`; a test-only change runs its member alone,
  except `packages/{ui,svg,e2e-support}` add `test:packages` and `tools/scaffold` adds its
  `typescript-config` reader. A selection with no runnable `test` script and no root suite fails
  closed. A ledger, docs or config-only delta runs no suite and records why. Root and shared config
  paths (`package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, root
  `playwright.config.ts`/`vitest.config.ts`, `packages/test-config`, `packages/build-config`,
  `tools/build`, `tools/gate`, `site/`, `tests/site`), an empty delta and an unmapped workspace path
  fail closed to the full `pnpm test`. Before spawning a changed selection, `findFullTestBaseline`
  looks for a green full `test` record at the same `head` that covers the tree; without one the run
  executes `pnpm test` and records `{ kind: "full", reason }`. A `test` record always carries
  `scope` (the changed selection, including a no-suite selection, or `{ kind: "full", reason }`);
  only a `verify` record or a pre-field record omits it, which reads as full. `pnpm verify` is
  unscoped.
- **A tool entry is its own self-contained bundle, so a main guard can compare module identity only
  where nothing imports the entry.** With `codeSplitting: false`, `main()` lands in the entry file,
  so `tools/gate/src/gate.ts` guards with `pathToFileURL(process.argv[1]).href === import.meta.url`
  because no other tool entry imports the gate. An entry another entry imports cannot use identity,
  because inlining gives the imported module the importer's `import.meta.url`.
  `check-result/collect.ts` imports `collectRequirements, collectRisks` from `../verify-risks`, so
  `verify-risks` keeps its `path.basename(process.argv[1])` in `ENTRY_NAMES` guard. Do the same
  entry-name guard for any CLI entry another entry imports.
- **`verify:encoding` and `verify:baselines` are read-only `checks`-phase tasks.**
  `verify-encoding.ts` scans the changed set (`changedFiles()`: tracked edits against `HEAD` plus
  untracked non-ignored files, including `agent_memory/**`) for a U+FFFD replacement character or
  the cp1252 mojibake of an em dash, naming `path:line`; a file whose bytes contain a NUL is binary
  and skipped so a PNG does not red every reseed. `verify-baseline-drift.ts` runs `tests.md`'s one
  pathspec and exits 1 on a moved baseline, unless `GATE_BASELINE_RESEED=1`, the only reseed signal,
  passed through `gate`'s whole-environment spawn, lists the moved paths and passes. The developer
  and reviewer read these task logs instead of running the checks by hand.
- **`verify.ts` spawns the built risk, encoding and baseline entries, not their `pnpm` scripts.**
  Every root script that runs a built tool starts with its own build, except `gate:wait`, so two
  `checks`-phase tasks calling those scripts would each start a concurrent build racing the gate's
  output. `pnpm verify` and `pnpm gate` build once at the top; the tasks run
  `node tools/dist/verify-risks.js`, `verify-references.js`, `verify-encoding.js`,
  `verify-baseline-drift.js` and `audit-css.js` directly.
- **A gate record is per ticket:** `pnpm gate <verify|test> --ticket <id>` writes
  `tmp/gate/<id>/<gate>.{log,exit.json}`, and `pnpm verify` puts per-task logs in
  `tmp/gate/<id>/verify-parallel/`; the id reaches it as `GATE_TICKET`. Two runs' records on one
  tree do not collide, but the runs themselves must be serialised. The record's `ticket` field is
  the identity check: a record naming another id is not this ticket's evidence. `tree` fingerprints
  the tree's paths and content, so a content edit inside an already-dirty file invalidates a record.
  `treeReport()` in `packages/workspace-state/src/tree-state.ts` is the one producer of `tree`,
  `treePaths` and `untracked`: `treePaths` maps every tracked path (except the memory exclusion) to
  a 12-character sha256 of its working-tree bytes and includes tracked paths only, so untracked
  `icons/` churn is absent by construction; `untrackedDrift()` diffs the stored `untracked` map
  against a current one. **The producer deliberately excludes `agent_memory/**`** via one git
  pathspec (`MEMORY_EXCLUSION`): memory is shared mutable state written by many roles, so a memory
  write must not stale another role's gate record or make a scoped test baseline look uncovered. New
  records have no `agent_memory` keys; do not "fix" this as an oversight.
  `packages/workspace-state/src/tree-state.ts` is the one owner of `treePaths()`, `changedFiles()`,
  `treePathDrift()`, `treeReport()`, `untrackedDrift()`, `fileMtime()`, `treeFingerprint()` and
  `readGitExact()`, and every consumer imports `@repo/workspace-state`. `pnpm board audit` compares
  a cited record's `treePaths` and `untracked` maps against the checkout and reports the first
  drifted path; it never compares the coarse `tree`, which would red on `icons/`. The comparison is
  admission-time for `owner-review` only: a `done/` ticket's record is history whether present or
  pruned, so a later ledger write or commit does not flag it. `pnpm check-result` still blocks drift
  while the ticket is in review. The owner's prune of `tmp/gate/<id>/` for a `done/` ticket once it
  closes is cleanup, not a required step. `tmp/gate/owner/` is the non-ticket directory a direct run
  uses; an agent always passes its own id, and any other non-ticket id is a probe directory.
  `pnpm board audit` reports `missing` only for an `owner-review` ticket's own record. A probe
  directory stays until the owner deletes it.
- **The exit record carries no test counts.** `GateRecord` is
  `{ gate, ticket, exit, startedAt, finishedAt, durationMs, duration, head, tree, treePaths, untracked }`,
  owned with `gateDirectory`, `gateRecordPath`, `gateRecordFile` and the strict
  `readGateRecord`/`isGateRecord` by `tools/gate/src/gate-record.ts`. `check-result` keeps a
  permissive object check because a malformed record is absent evidence there. Runner passed and
  failed totals are only the summary line in `tmp/gate/<id>/<gate>.log`, so a tool that quotes
  counts parses the log, never the JSON.
- **The gate's log names, parallel-log directory, duration format and id grammar each have one
  owner** (`tools/gate/src/gate-record.ts` and `tools/gate/src/ids.ts`), so writers and readers
  cannot desync when a `PHASES` task or id shape changes. The `verify summary` row has one producer
  and one parser in `tools/gate/src/verify-summary.ts`, covered by a round-trip case.
- **The Result scaffold derives the mechanical half and never judges.**
  `tools/gate/src/scaffold-result.ts` (`renderScaffold`) quotes each gate record's `exit`, `tree`,
  `duration` and path, fills `Changed` from `git status --short -- <paths…>`, and leaves the manual
  checklist and `Recorded` empty. The CLI prints `MISSING <gate>: <record path>` and exits 1 when
  `findMissingRecords` reports any, and `parseTestTotals` sums the runner summary lines while
  skipping `Test Files`. A red record's non-zero `exit` is quoted, never turned green.
- **`pnpm check-result <ticket-id> [--json]` is the read-only structural check of a Result.** It
  collects the ticket, its records, `git status`'s changed set, the `verify-parallel` logs and the
  declared `RISK`/`REQ` ids, then parses and analyses them. The drift baseline is each record's
  `treePaths`, never `git diff` or `HEAD`, so drift in the ticket's write set (`## Work` edit
  targets, `### Changed` claims and Result `path:line` paths) is Blocking while a path outside it is
  reported. An added untracked file is judged by its mtime against the record's `startedAt`. A
  Result `path:line` is a reference, not a write: only `## Work` and `### Changed` are the claim set
  an `unclaimed-change` or docs-only mismatch is judged against. When a sibling session's edit makes
  a path dirty without this ticket touching it, put a sibling-attributed bullet under `### Changed`
  (e.g.
  ``- `RISKS.md` — modified in the shared working tree by a sibling session, not by this ticket``)
  rather than claiming `M path`; a bare path token in `## Work` still puts that path in the claim
  set. `PATH_TOKEN`'s extension alternation is longest-first, so a nested `apps/x/package.json`
  reads as one whole path. Both `PATH_TOKEN` and `BARE_FILE` include the `tmpl` extension;
  `BARE_FILE`'s lookbehind excludes `.` and its stem allows no dot, so a dotted template name enters
  the claim set only through `PATH_TOKEN`. It blocks a missing or foreign record, a
  claimed-but-unchanged or unclaimed file, an unresolved citation, an undeclared id, an unanswered
  checklist item, a docs-only mismatch and a task log whose `verify summary` row exited non-zero (a
  passing task may print). A scoped `test` record is closure evidence only under `tests.md`'s
  scoped-record rule; `scopeFindings` recomputes the selection and `findFullTestBaseline` finds the
  baseline, blocking with a finding to re-run `pnpm gate test`. A record with no `scope` reads as
  full, but a malformed `scope` blocks. The Developer runs it after writing the Result
  (`developer.md` step 8), the Code Reviewer first (`code-reviewer.md` step 0), and a Blocking
  finding is a stop; exit 1 on Blocking. It runs no gate, test or build and writes nothing.
- **One gate at a time per checkout.** Every gate, `verify` and `test`, shares one lock at
  `tmp/gate/gate.lock`, because both build into the tree's single `dist/` and typecheck against the
  packages' shared `tsconfig.node.tsbuildinfo` with `composite: true`. The Playwright `webServer` in
  each suite's config launches the built `tools/dist/serve.js` (through `createServeCommand()` in
  `@repo/test-config`) with `reuseExistingServer`: the run that spawned the server kills it at
  teardown, and the run that reused it fails with `ERR_CONNECTION_REFUSED` as if every test broke.
  The lock holds `(ticket, pid, startedAt)`, published whole. A second live gate exits 2, writes no
  record and names the holder. A lock whose pid is dead or whose file is non-empty but unparseable
  is replaced; an empty lock is refused, never stolen. A hand-run `playwright test` takes no lock,
  so it must still not overlap a gate. Parallelism is safe only when the partner never builds and
  never starts a server: it only reads, or runs a unit spec.
- **A `tools/dist/serve.js` listen failure is one stderr line, not a stack.** The handler names the
  requested port, the root and the error's code and message, sets exit code 1, and does not
  re-throw. Both `webServer` blocks built by `createServeCommand()` pipe stderr and set
  `stdout: 'ignore'` (`packages/test-config/src/index.ts`), so a refusal printed with `console.log`
  would be invisible in `tmp/gate/<id>/test.log`.
- **Read the record after the process exits.** Sampling `tmp/gate/<id>/verify.exit.json` mid-run
  quotes a previous run's `tree`.
- **A gate's record is waited on, never slept through.** Start the gate in the background, then run
  `pnpm gate:wait <gate> --ticket <id>`, which watches `tmp/gate/<id>/` and exits when
  `<gate>.exit.json` lands. It runs the compiled `tools/dist/wait-for-gate.js`, starts no build and
  never rewrites `tools/dist/` beside a live gate. On a checkout where `tools/dist/` was never
  built, a `gate:wait` started before the gate's build fails `MODULE_NOT_FOUND`; start `pnpm gate`
  first, and re-issue the wait on that error. It stops at 100 s and exits 3, below the shell's 120 s
  default; `--timeout 0` removes the deadline. `clearGateRecord` in `tools/gate/src/gate.ts` removes
  the gate's previous record when a run starts. The instruction is `.opencode/agents/developer.md`
  step 7. `pnpm gate:tree` is the read-only companion beside `pnpm gate` and `pnpm gate:wait`: it
  prints the current `tree`, tracked and untracked counts and unstaged `git diff` byte length; with
  `--ticket <id>` it adds one block per artifact naming its tree, time, drift count, drifted paths,
  an `attribution:` line and a content block of exit codes, `verify summary` rows, red task reasons
  and `test` totals; `--verbose` appends the current `{ tree, treePaths, untracked }` maps and
  `--json` prints only that object (mutually exclusive). Its exit codes are `0` clean or no-ticket
  report, `1` drift, `4` unreadable artifact, `3` first review with no snapshot, `2` usage error. It
  writes nothing, takes no lock, and is not a `GATES` name.
- **When a record's `tree` has drifted because a sibling wrote, adjudicate by file mtime:** the run
  as a whole still needs a matching `tree`, but a particular file can be adjudicated by comparing
  its mtime with the record's `startedAt`.
- **Test configs cannot live in `@repo/build-config`** (tsdown's config loader imports that package
  and breaks if the graph pulls `vitest/config`), and the `@repo/test-config` entry must be one
  self-contained file: vitest and Playwright load it with plain Node ESM, which cannot resolve an
  extensionless relative import, and subpath exports are unavailable. It exports three factories,
  and every project with a test tier that can depend on `@repo/test-config` uses one:
  `defineUnitTestConfig({ setupFiles })` (pass `setupFiles: []` where there is no
  `tests/unit/setup.ts`), `defineBrowserTestConfig({ port, viewport?, crossEngineSpecs? })` for an
  app, and `defineComponentTestConfig({ port })` for a package's GUI tier (one engine, no baselines,
  `build:e2e` to `dist/e2e`). The three config packages that cannot (`test-config` itself,
  `typescript-config` and `oxlint-config`) hand-write the same knobs; `test-config` and
  `typescript-config` break the devDependency cycle, while `oxlint-config` stays self-contained with
  no `@repo/test-config` dependency by package boundary (no cycle involved). A hand-written
  `defineConfig` anywhere else is a bug.
- **`pnpm run create builder <name> [--dry-run]`** renders every template, formats it through the
  repo's `oxfmt` CLI (`--stdin-filepath` per rendered file, run from the working directory so the
  CLI reads `.oxfmtrc.json` and its overrides), then refuses unresolved placeholders or an
  unparsable `package.json` before writing anything. Never run oxfmt over the `*.tmpl` source
  itself: `.tmpl` has no inferred parser, and forcing the Markdown parser reads a bare
  `__APP_NAME__` as emphasis; the rendered tree is what `format:check` sees. `writeAgentMemory`
  emits its `agent_memory/<name>.md` through the same CLI. A scaffold is expected to pass
  `typecheck`, `test`, `format:check`, `verify:risks`, `build` and `pnpm exec oxlint apps/<name>`
  unchanged (the generated app carries no `lint` script; the root `pnpm exec oxlint` pass covers
  `apps/**`), so prove it after touching it. `tests/RISKS.md.tmpl` ships one risk per generated
  requirement (`RISK-app-<name>-01..05`) plus the inherited shell risk `-06` naming `REQ-07`; a
  requirement added to the template needs its risk in the same edit. `__DATE__` fills every
  `Verified` row. The one deliberate exception: the card text it inserts is
  `TODO: one sentence describing this builder.`, and `verify-build` fails on that string (and on
  "scaffolded builder" or "describe it here"), so `verify:dist` stays red until a human writes the
  card. To prove the scaffold, create a throwaway app (`pnpm run create builder zz-probe`), run
  `pnpm install` and those gates on it (including `pnpm exec oxlint apps/zz-probe`), then delete
  `apps/zz-probe`, `agent_memory/zz-probe.md` and its card in `site/index.html`, and run
  `pnpm install --lockfile-only`. Linting the rendered output inside the scaffolder is not an
  option: the typed rules need the app linked into the workspace.
- **`pnpm dev`** is `build` plus `tsdown -w`: it runs the same `typecheck:config` and
  `typecheck:src` first, so watch mode cannot hide an error `pnpm build` would reject, then watches
  (root `pnpm dev` runs it in every app). A pkg-buildcfg test pins `dev` to `build` plus `" -w"` for
  every app and the scaffold template. Watch covers `src/` only, so a chrome-sheet or shell edit
  needs a restart. **`pnpm serve:web`** serves one app's `dist/web` on 8080; **`pnpm serve`** serves
  the assembled site on 8080. Both resolve their root argument relative to the CWD, and
  `pnpm --filter <app> build` does not refresh the assembled `dist/<app>/`.
- **Windows tooling traps:** `Get-Content | Measure-Object -Line` undercounts; trust
  `(await readFile(f,'utf8')).split('\n').length`. PowerShell encodes bytes badly
  (`model-builders.md` §"Report only what the tooling can prove"), so read git output through
  `execFileSync(…, { encoding: 'utf8' })`. `String.replace` with a string replaces only the first
  match, so use `replaceAll`. A scratch `.mjs` left in the checkout is inside `lint` whether or not
  git ignores it, while `format:check` skips it via `.gitignore`'s `/tmp/` entry. For scratch
  outside `tmp/`, run a probe and delete it in the same command.
- **Moving code between files:** capture the block to a file and move it verbatim. Imports must use
  paths relative to the new location and exclude names the module declares itself; verify with
  `tsc`, not by eye.
- **The shell contract is typed and tested at three layers.** `ShellOptions.values` is
  `Record<ShellValueKey, string>` (`packages/build-config/src/tsdown.ts`), so an app's
  `tsdown.config.ts` cannot typo or omit a token: `tsc` fails. A `{{TOKEN}}` added to
  `packages/ui/src/app-shell.html` without a key fails
  `packages/build-config/tests/unit/shell-contract.test.ts`. `renderShell` throws at build time if
  any placeholder survives. A new token means three edits at once: the template, `SHELL_VALUE_KEYS`,
  and every app's `values`.
- **A scaffold's `styles.css` holds only canvas and editor rules.** The frame's ownership and the
  `shell-drift.test.ts` rule are `chrome-ui.md`'s §Shell frame; the template sheet keeps
  `.canvas-column` (stacking is per builder) and the canvas card.
- **The scaffold must be knip-clean.** Template files export exactly what the generated app's tests
  import: no `export` on helper interfaces, no re-export of `contrastRatio` or `validateStyle`, and
  `tests/e2e/helpers.ts` only re-exports what its specs use. A new template export that nothing uses
  fails `pnpm deadcode`.
