# Build & tooling

Index: `index.md`; rules: `process.md`, `model-builders.md`. Site-wide.

- **`pnpm build`** runs `build:harness`, then `build:tools`, then `pnpm -r build` (each app's
  `typecheck:config`, `typecheck:src` and `tsdown`, plus every tier member's `build` script — the
  CLI entries; `harness/board` has no `build` script and is skipped), then the built
  `tools/dist/assemble-site.js`. tsdown does not typecheck, hence the explicit `tsrs`.
- **`defineNodeToolBuild({ entries, outDir = 'dist' })` in `@repo/harness-node-tool-build` builds a
  Node CLI.** It emits one unhashed self-contained ESM bundle per `entries` key at
  `<outDir>/<key>.js` so a built CLI can spawn a sibling from the same folder by name. Every bare
  package import is bundled through `deps.alwaysBundle` (Node builtins stay external), so a runtime
  dependency in the member's `dependencies` is inlined and the shared `harness/dist/` or
  `tools/dist/` entry loads with no member `node_modules` beside it. The factory sets
  `clean: false`, so concurrent builds over a shared folder never delete another entry or one a live
  process is loading; delete the folder while no gate or build runs to prune a stale file.
  `HARNESS_OUT_DIR` (`../../harness/dist`) is the shared harness output constant; `harness/serve`
  passes it and builds `harness/dist/serve.js`, `harness/board` passes it and builds
  `harness/dist/cli.js`, `harness/gate` passes it and builds its gate entries into `harness/dist/`,
  `harness/scaffold` passes it and builds `harness/dist/scaffold.js`, `tools/site-build`,
  `tools/css-audit`, `tools/baseline-drift` and `tools/builder-scaffold` pass
  `outDir: '../../tools/dist'` and build the product entries (`assemble-site`, `verify-build`,
  `audit-css`, `verify-baseline-drift`, `builder-scaffold`) into `tools/dist/`. `pnpm build:harness`
  builds the `harness/*` packages; `pnpm build:tools` builds the `tools/*` CLI members
  (`builder-scaffold`, `site-build`, `css-audit`, `baseline-drift`; the source-exported JIT
  libraries `web-build` and `app-test-config` plus the tests-only kit `e2e-support` have no build
  script and are skipped). The config does not typecheck; the `typecheck` chain stays the typecheck.
  A root script builds the entries it runs: `serve`, `gate:tree`, `verify:encoding`, `verify:risks`,
  `verify:references`, `check-result` and `scaffold-result` start with `build:harness`; `gate` and
  `verify` start with `build:harness` and `build:tools`; `verify:dist`, `deadcss` and
  `verify:baselines` start with `build:tools`; `create` starts with `build:tools`; `test:prepare`
  runs `build:harness` and `build:tools`; `build` runs `build:harness`, `build:tools`, then
  `pnpm -r build`, then `assemble-site`; `board` runs its scoped `build:cli`; and `gate:wait` is the
  compiled build-free waiter beside a live gate. `deadcss` and `verify:baselines` build
  `build:tools` before running their entry, so the verify plan runs them in the serial
  `product-checks` phase rather than in parallel. **Never run `.ts` source with `node`, `tsx` or
  `ts-node`:** type stripping is not the project's build and never typechecks. `pnpm board` builds
  the board's one entry with its scoped `build:cli` into `harness/dist/cli.js` and runs that file.
  While a Developer edits `harness/board` or `harness/gate`, that `build:cli` step can fail
  transiently on half-written source; read the board with the last-built
  `node harness/dist/cli.js <command>` instead, and never run two package or harness builders at
  once.
- **The board unit harnesses spawn the compiled CLI.** `harness/board/vitest.config.ts` builds the
  board entry once in `globalSetup`, per Vitest invocation; the eight non-rebuild specs run in
  parallel and `board-script.test.ts` runs in its own serial invocation so no rebuild overlaps
  another spec's spawn on `harness/dist/cli.js`. `pnpm -r test` stays runnable without a prior
  `pnpm build:harness`.
- **`@repo/web-build`'s `defineWebBuild({ outName, chromeStyles, shell })`** owns the app build:
  ESM, browser, minify, and a `build:done` hook that writes `dist/web/styles.css` from the ordered
  `chromeStyles` (`styles.md` owns the order), copies bundled fonts, and renders the app shell
  (`packages/ui/src/app-shell.html` plus the app's `shell.values` and `shell.exportOptions`) into
  `dist/web/index.html`, then minifies both. An app builds `shell` with
  `createShellOptions({ outName, title, description, canvasId, … })`: `BUNDLE` derives from
  `outName`, and `template` defaults to the shared shell. `renderShell` throws on an unfilled token.
- **`@repo/web-build` minifies HTML with `@swc/html`.** `minifyStaticAssets` calls `minify()` with
  `collapseWhitespaces: 'conservative'`, `removeComments: true` and `tagOmission: true`, then throws
  on a non-empty `errors` array; CSS stays on `clean-css` level 1.
- **`styles.css` and `fonts/` are owned only by the `build:done` hook, never by tsdown `copy`.**
  `copy` carries only `src/index.html` when there is no shared shell.
- Root `*.config.ts` are included by the root `tsconfig.json` project (checked by the root
  `typecheck`). Each member's `tsconfig.node.json` is its own Node project for its `*.config.ts`
  (and a package's `scripts/` TypeScript where it has one), with composite output under
  `node_modules/.cache/tsconfig-node`; app compiler options belong to
  `@repo/harness-typescript-config` (`monorepo.md`).
- **`tsrs` is the workspace typecheck CLI and `tsdown` remains the bundler.** Every `typecheck`,
  `typecheck:src`, `typecheck:config` and `typecheck:tests` script in the root and every workspace
  member, and the scaffold template, invokes `tsrs` in default mode (`--fast` is not enabled; owner
  decision 2026-12-22 — the measured verify summary showed no saving, so re-enabling it needs a new
  decision); every invoking member declares it in `devDependencies` (pinned exact in the catalog);
  `typescript` stays at the root for the editor tsdk. The workspace `typescript` package remains
  installed at the root for `.vscode/settings.json`'s `js/ts.tsdk.path` and its compiler pin is held
  equal to `tsrs.typescriptVersion` by `harness/conformance/tests/typecheck-cli.test.ts`
  (`RISK-harness-conformance-12`). Select the workspace TypeScript version in VS Code so the editor
  and the CLI share one compiler. VS Code still bundles TypeScript 6, so the native TypeScript 7
  language server comes from the `TypeScriptTeam.native-preview` extension (recommended in
  `.vscode/extensions.json`). `.vscode/settings.json` sets `js/ts.experimental.useTsgo: true` and
  `js/ts.tsdk.path: "./node_modules/typescript"` — the package directory, not `lib`, because
  TypeScript 7 has no `lib/tsserver.js` (its sole `bin` is `tsc` and the extension resolves the
  platform executable). A workspace `js/ts.tsdk.path` only registers the compiler: the extension
  prompts once per user to allow it (or run **TypeScript: Select TypeScript Version** and pick **Use
  Workspace Version**), so the owner confirms the switch. TS widened `HTMLElement.hidden` to
  `boolean | "until-found"`, so `Boolean(el.hidden)` at the menu toggles stays. `typescript@7`'s
  classic config-parsing API is gone from its root export, so
  `harness/typescript-config/tests/unit/tsconfig-reader.ts` parses JSONC and resolves `extends` for
  the preset contract, and `tests/workspace/contract/tsconfig-reader.ts` parses the product-side
  consumer tsconfigs. TS 7's declaration emit rejects an exported config whose inferred type needs a
  transitive `.pnpm` path (TS2883): every factory `playwright.config.ts` compiled by
  `tsconfig.node.json` annotates its `config` as `PlaywrightTestConfig` from `@playwright/test`, and
  `tools/builder-scaffold/template-builder/playwright.config.ts.tmpl` carries the same annotation,
  whereas the root `playwright.config.ts` needs none because root `tsconfig.json` includes it with
  `noEmit`.
- **Lint is one root `oxlint` pass (`pnpm lint`; `lint:fix` is `oxlint --fix`):** there are no
  per-member lint scripts or configs. Root `oxlint.config.ts` composes the portable
  `@repo/harness-oxlint-config` factory over the root configs, `tests/`, and the app, harness,
  package and tool tiers; the root config owns the ignores, console overrides and documented
  rule-offs with reasons. It sets
  `options: { typeAware: true, reportUnusedDisableDirectives: 'error' }` through `tsrs` (pinned
  exact with `oxlint`; never `oxlint-tsgolint`); `oxc/no-async-await` is off by owner decision
  because it contradicts `typescript/promise-function-async`. The type-aware backend resolves JIT
  `@repo/*` packages to `src/` with no `dist` or `.d.ts`, and one root config covers both root
  `*.config.ts` and package `tsconfig.node.json` projects, so nested configs are not needed. New
  findings are fixed in code, not silenced by new rule-offs;
  `reportUnusedDisableDirectives: 'error'` turns an inline disable that no longer guards a finding
  into a lint error. The obsolete optional-chain and number-property suppressions are removed in
  code; the remaining inline disables are reasoned exceptions (JSON/DOM null contracts, serialised
  `page.evaluate` helpers, native-method test assertions, the `?validate-styles` console diagnostic,
  and the oxfmt/hex-case conflict), and the standing comment and rule policy is
  `agent_memory/process.md`. The category rules ban object spread/rest, but `Object.assign` with an
  empty object literal conflicts with `prefer-object-spread` and mutating a fresh variable conflicts
  with `unicorn/no-immediate-mutation`, so merges use `Object.assign(<fresh call>, literal)`,
  `Object.assign(structuredClone(base), patch)` for plain data, or explicit fields; the generic
  merges in `packages/styles/src/core/style-factory.ts` constrain their slot types to `object`.
  DOM-bearing or method-bearing records are rebuilt explicitly rather than cloned (`withChips` in
  `packages/ui/src/color-picker/fill-kind.ts`); `require-await`, `typescript/promise-function-async`
  and `typescript/return-await` together need an `await` assigned to a local before returning.
- **Script naming (owner rule):** the bare name runs the whole category, and `:sub` selects a slice.
  No script is named after only one of its parts.
- **Formatting is a gate:** `oxfmt` (`.oxfmtrc.json`) with `format:check` inside `verify`. oxfmt
  lowercases hex literals too, while `unicorn/number-literal-case` demands upper case, so the one
  affected literal (`packages/svg/src/noise.ts:17`) keeps a justified `oxlint-disable`; never
  disable the rule globally. `.vscode/` is oxfmt-managed like the rest of the repo.
- **`oxfmt --check .` reads `.gitignore` and the config's `ignorePatterns` by default.** A root
  scratch file matching either is outside `format:check` and one matching neither is inside; the
  both-entries rule is `process.md`'s. An unparseable stray reddens `format` and `format:check` with
  exit 2 on a clean repository. `.agents/` is in the same scope, so a skill script is oxfmt-managed
  source. The `"/.devtool/**"` entry in `.oxfmtrc.json`'s `ignorePatterns` is load-bearing: ticket
  files are hand-shaped board data (`process.md`), so formatting one would reflow its body; never
  "fix" or remove it.
- **A repo-wide `pnpm format` in a shared tree reflows another session's uncommitted edits.** While
  a sibling session is live, format only the paths you own with `pnpm exec oxfmt <paths>`.
- **Dead code and dead CSS are gates.** `pnpm deadcode` is `knip`, with suppressions in
  `knip.jsonc`. **knip never sees CSS.** `pnpm deadcss` runs the built `tools/dist/audit-css.js`
  over every sheet against all app, package and tool sources, using
  `tools/css-audit/audit-css-declarations.json` (one `declared` list keyed by `file` and `selector`
  with a `reason`; an entry that stops being unused fails). It matches selector text only, so a rule
  naming an attribute used in a `querySelector` survives; a `cursor` rule on a
  `pointer-events: none` node is dead CSS the gate cannot see, so record that decision in the app's
  memory.
- **`pnpm verify`** is the whole gate, run by the built `verify` tool; its phase task list lives in
  `harness/gate/src/verify.ts`. `format:check` runs alone first, the remaining read-only checks run
  in parallel, `deadcss` and `verify:baselines` run serially in the `product-checks` phase (each
  root script builds its own product entry, so two builders must not share the output folder), then
  `build` and `verify:dist` run serially; a failed phase skips the rest (`--keep-going` runs them
  anyway, `--only=` probes one). The `verify:risks` chain is `tests.md`'s. `typecheck` needs no
  built `dist/` because every package exports `./src/*.ts`, and it may not overlap `build` because
  both write the same `tsconfig.node.tsbuildinfo`. `pnpm test` is separate (unit, e2e and site).
  **There is no CI workflow**, so `verify` is the only gate: a new step belongs in
  `harness/gate/src/verify.ts` plus `package.json`, and it must be green before a ticket leaves the
  developer.
- **A scoped `test` gate runs one reviewable selection.** `pnpm gate test --ticket <id>` is the only
  form and decides its own scope; a scope flag is an unknown-argument error (exit 2, no record).
  `selectTestScope` in `harness/gate/src/change-scope.ts` maps the ticket's declared delta to test
  work against the committed member list (`git ls-tree HEAD`): `ticketScopedChanged` in
  `harness/gate/src/ticket-scope.ts` resolves the ticket's `## Work` paths against the changed plus
  tracked paths, falling back to the whole-tree `changedFiles()` when the ticket file is absent or
  unreadable, `## Work` resolves no path, or no resolved Work path intersects the changed set (so
  `--ticket owner` takes the whole-tree fallback). Sibling paths outside the declared delta are
  omitted from the selection input but stay in the record's whole-tree `tree`, `treePaths` and
  `untracked` evidence and the baseline coverage check. A newly added or deleted member is
  unmappable and fails closed. A selection with no runnable `test` script and no root suite fails
  closed; a ledger, docs or config-only delta runs no suite and records why. Root and shared config
  paths, an empty delta and an unmapped workspace path fail closed to the full `pnpm test`.
  Non-selection non-doc `harness/gate` paths scope to the leaf `harness/gate` member; a `.md` doc or
  ledger under it is no-test and selects nothing; the selection/closure core files under
  `harness/gate/src/` (`REFUSED_FILES` in `change-scope-classify.ts`) fail closed. Before accepting
  a changed selection, `findFullTestBaseline` looks for a green full `test` record at the same
  `head` that covers the tree outside `scope.changed`; without one the run executes `pnpm test` and
  records `{ kind: "full", reason }`. That check applies when the selection names a member or root
  suite and to a no-suite selection (`members: []`, `suites: []`) whose whole-tree changed set has a
  path outside `scope.changed`; a no-suite selection whose changed set lies entirely in
  `scope.changed` runs nothing, needs no full baseline, and records why. A `test` record always
  carries `scope`; only a `verify` record or a pre-field record omits it, which reads as full.
  `pnpm verify` is unscoped.
- **A tool entry is its own self-contained bundle, so a main guard can compare module identity only
  where nothing imports the entry.** `harness/gate/src/gate.ts` guards with
  `pathToFileURL(process.argv[1]).href === import.meta.url` because no other tool entry imports the
  gate. `check-result/collect.ts` imports from `../verify-risks`, so `verify-risks` keeps its
  `path.basename(process.argv[1])` in `ENTRY_NAMES` guard. Use the entry-name guard for any CLI
  entry another entry imports.
- **`verify:encoding` and `verify:secrets` are read-only `checks`-phase tasks; `verify:baselines`
  runs in the serial `product-checks` phase.** `verify-encoding.ts` scans the changed set
  (`changedFiles()`: tracked edits against `HEAD` plus untracked non-ignored files, including
  `agent_memory/**`) for U+FFFD or the cp1252 mojibake of an em dash, naming `path:line`; a file
  containing NUL is binary and skipped. `verify:secrets` is the root script `pnpm verify:secrets`
  (`secretlint "**/*"`), scanning the whole non-gitignored tree through `.secretlintrc.json`, unlike
  `verify:encoding`'s changed set. The preset id `@secretlint/secretlint-rule-preset-recommend` in
  `.secretlintrc.json` resolves from `secretlint` 15's built-in recommended rules in
  `@secretlint/core` (`resolveBuiltinRule` in `@secretlint/config-loader`), so no separate preset
  package is installed. `tools/baseline-drift/src/verify-baseline-drift.ts` runs `tests.md`'s one
  pathspec and exits 1 on a moved baseline after the `verify:baselines` root script builds
  `build:tools`, unless `GATE_BASELINE_RESEED=1`, the only reseed signal, passed through `gate`'s
  whole-environment spawn, lists the moved paths and passes. `splitSiblingDrift` in that file logs
  and excludes a moved line another live ticket claims by exact path in its `## Work` or
  `### Changed`, so a sibling ticket's uncommitted reseed does not fail an unrelated ticket's gate;
  `GATE_TICKET` names the gated ticket and unset, empty or `'owner'` keeps every line ticket-owned
  and fail-closed. Read these task logs instead of running them by hand.
- **The baseline-drift entry wiring is proven against the built CLI.** `readLiveTickets` is exported
  for the unit spec, and `tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` spawns
  `tools/dist/verify-baseline-drift.js` in a per-case temporary git fixture, so
  `pnpm run build:tools` must precede that spec or it exercises a stale bundle.
- **`verify.ts` spawns the built harness entries directly and invokes the product-owned checks
  through their root scripts.** `pnpm verify` and `pnpm gate` build `build:harness` and
  `build:tools` once at the top; the `verify:risks`, `verify:references` and `verify:encoding` tasks
  run `node harness/dist/verify-risks.js`, `verify-references.js` and `verify-encoding.js` directly,
  while `deadcss` and `verify:baselines` run `pnpm deadcss` and `pnpm verify:baselines` in the
  serial `product-checks` phase, so the gate names no product path and the product layer owns its
  own build and entry without two builders racing one `dist/`. Each root script builds what it runs
  (the per-entry list is above), and `gate:wait` is the one build-free entry.
- **A gate record is per ticket:** `pnpm gate <verify|test> --ticket <id>` writes
  `tmp/gate/<id>/<gate>.{log,exit.json}`, and `pnpm verify` puts per-task logs in
  `tmp/gate/<id>/verify-parallel/`; the id reaches it as `GATE_TICKET`. The record's `ticket` field
  is the identity check: a record naming another id is not this ticket's evidence. `tree`
  fingerprints the tree's paths and content. `treeReport()` in
  `harness/workspace-state/src/tree-state.ts` is the one producer of `tree`, `treePaths` and
  `untracked`: `treePaths` maps every tracked path except the memory exclusion to a sha256 of its
  working-tree bytes and includes tracked paths only, so untracked `icons/` churn is absent;
  `untrackedDrift()` diffs the stored `untracked` map against a current one. **The producer
  deliberately excludes `agent_memory/**`** via one git pathspec (`MEMORY_EXCLUSION`): memory is
  shared mutable state, so a memory write must not stale another role's gate record or make a scoped
  test baseline look uncovered. New records have no `agent_memory` keys; `MEMORY_EXCLUSION` is
  load-bearing and must not be "fixed" or removed as an oversight. `tree-state.ts` is the one owner
  of `treePaths()`, `changedFiles()`, `treePathDrift()`, `treeReport()`, `untrackedDrift()`,
  `fileMtime()`, `treeFingerprint()` and `readGitExact()`, and every consumer imports
  `@repo/harness-workspace-state`. `pnpm board audit` compares a cited record's `treePaths` and
  `untracked` maps against the checkout and reports the first drifted path; it never compares the
  coarse `tree`, which would red on `icons/`. The comparison is admission-time for `owner-review`
  only: a `done/` ticket's record is history whether present or pruned. `pnpm check-result` still
  blocks drift while the ticket is in review. The owner's prune of `tmp/gate/<id>/` for a closed
  `done/` ticket is cleanup, not a required step. `tmp/gate/owner/` is the non-ticket directory a
  direct run uses; an agent always passes its own id, and any other non-ticket id is a probe
  directory. `pnpm board audit` reports `missing` only for an `owner-review` ticket's own record.
- **The exit record carries no test counts.** The record type and its helpers live in
  `harness/gate/src/gate-record.ts` (`gateDirectory`, `gateRecordPath`, `gateRecordFile` and the
  strict `readGateRecord`/`isGateRecord`). `check-result` keeps a permissive object check because a
  malformed record is absent evidence there. Runner totals are only the summary line in
  `tmp/gate/<id>/<gate>.log`, so a tool quoting counts parses the log, never the JSON.
- **The gate's log names, parallel-log directory, duration format and id grammar each have one
  owner** (`harness/gate/src/gate-record.ts` and `harness/gate/src/ids.ts`). The `verify summary`
  row has one producer and one parser in `harness/gate/src/verify-summary.ts`, covered by a
  round-trip case.
- **The Result scaffold derives the mechanical half and never judges.**
  `harness/gate/src/scaffold-result.ts` (`renderScaffold`) quotes each gate record's `exit`, `tree`,
  `duration` and path, fills `Changed` from `git status --short -- <paths…>`, and leaves the manual
  checklist and `Recorded` empty. The CLI prints `MISSING <gate>: <record path>` and exits 1 when
  `findMissingRecords` reports any. A red record's non-zero `exit` is quoted, never turned green.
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
  ``- `RISKS.md`: modified in the shared working tree by a sibling session, not by this ticket``)
  rather than claiming `M path`; a bare path token in `## Work` still puts that path in the claim
  set. `PATH_TOKEN`'s extension alternation is longest-first, so a nested `apps/x/package.json`
  reads as one whole path. Both `PATH_TOKEN` and `BARE_FILE` include `tmpl`, so a
  `playwright.config.ts.tmpl` path reads whole and `BARE_FILE` matches a single-dot bare name like
  `model.tmpl`. A citation resolves against the working tree and a ticket moves to `done/` on close,
  so a Result's proof/citation cells — including the `### Review-fix table` — never cite the
  ticket's own path (write "ticket line N" or `:N`, not `.devtool/features/<id>.md:N`): a
  features-path self-citation resolves while the ticket is in review and blocks
  `unresolved-citation` once it closes. It blocks a missing or foreign record, a
  claimed-but-unchanged or unclaimed file, an unresolved citation, an undeclared id, an unanswered
  checklist item, a docs-only mismatch and a task log whose `verify summary` row exited non-zero (a
  passing task may print). A scoped `test` record is closure evidence only under `tests.md`'s
  scoped-record rule; `scopeFindings` recomputes the selection and `findFullTestBaseline` finds the
  baseline. A no-suite selection (`members: []`, `suites: []`) needs no full baseline but still
  recomputes, blocking `scope-under-selects` or `scope-unmappable` when the current delta changed; a
  selection naming a member or root suite keeps the baseline rule. A record with no `scope` reads as
  full, but a malformed `scope` blocks. The Developer runs it after writing the Result
  (`developer.md` step 8), the Code Reviewer first (`code-reviewer.md` step 0) and again after the
  closing move (`code-reviewer.md` step 11), and a Blocking finding is a stop; exit 1 on Blocking.
  It runs no gate, test or build and writes nothing.
- **One gate at a time per checkout.** Every gate, `verify` and `test`, shares one lock at
  `tmp/gate/gate.lock`, because both build into the tree's single `dist/` and typecheck against the
  packages' shared `tsconfig.node.tsbuildinfo` with `composite: true`. The Playwright `webServer` in
  each suite's config launches the built `harness/dist/serve.js` (through `createServeCommand()` in
  `@repo/harness-test-config`) with `reuseExistingServer`: the run that spawned the server kills it
  at teardown, and the run that reused it fails with `ERR_CONNECTION_REFUSED` as if every test
  broke. The lock holds `(ticket, pid, startedAt)`, published whole. A second live gate exits 2,
  writes no record and names the holder. A lock whose pid is dead or whose file is non-empty but
  unparseable is replaced; an empty lock is refused, never stolen. A hand-run `playwright test`
  takes no lock, so it must still not overlap a gate. Parallelism is safe only when the partner
  never builds and never starts a server: it only reads, or runs a unit spec.
- **A `harness/dist/serve.js` listen failure is one stderr line, not a stack.** The handler names
  the port, root and the error's code and message, sets exit code 1, and does not re-throw. Both
  `webServer` blocks built by `createServeCommand()` (`harness/test-config/src/index.ts`) pipe
  stderr and set `stdout: 'ignore'`, so a refusal printed with `console.log` would be invisible.
- **Read the record after the process exits.** Sampling `tmp/gate/<id>/verify.exit.json` mid-run
  quotes a previous run's `tree`.
- **A gate's record is waited on, never slept through.** Start the gate in the background, then run
  `pnpm gate:wait <gate> --ticket <id>`, which watches `tmp/gate/<id>/` and exits when
  `<gate>.exit.json` lands. It runs the compiled `harness/dist/wait-for-gate.js`, starts no build
  and never rewrites `harness/dist/` beside a live gate. On a checkout where `harness/dist/` was
  never built, a `gate:wait` started before the gate's build fails `MODULE_NOT_FOUND`; start
  `pnpm gate` first and re-issue the wait. It stops at 100 s and exits 3, below the shell's 120 s
  default; `--timeout 0` removes the deadline. `clearGateRecord` in `harness/gate/src/gate.ts`
  removes the previous record when a run starts. The instruction is `.opencode/agents/developer.md`
  step 7. `pnpm gate:tree` is the read-only companion beside `pnpm gate` and `pnpm gate:wait`: it
  prints the current `tree` and artifact content summaries (`--ticket <id>`, `--verbose`, `--json`
  are documented on it), writes nothing, takes no lock, and is not a `GATES` name.
- **When a record's `tree` has drifted because a sibling wrote, adjudicate by file mtime:** the run
  as a whole still needs a matching `tree`, but a particular file can be adjudicated by comparing
  its mtime with the record's `startedAt`. A sibling write after a gate stales the record and the
  fix is a re-run; the cheapest ordering is for the writer (a ledger edit included) to finish before
  the gate starts.
- **Per-ticket records never prove the combined tree.** Gate cost grows with the tree, so a stretch
  of work needs one combined `verify` and `test` run before anyone commits it.
- **Test configs cannot live in `@repo/web-build`** (tsdown's config loader imports that package and
  breaks if the graph pulls `vitest/config`), and the `@repo/harness-test-config` and
  `@repo/app-test-config` entries must each be one self-contained file: vitest and Playwright load
  them with plain Node ESM, which cannot resolve an extensionless relative import, and subpath
  exports are unavailable. `@repo/harness-test-config` owns the generic half —
  `defineUnitTestConfig({ setupFiles })`, `defineComponentTestConfig({ port, webServer? })` and
  `createServeCommand(build, root, port)`. `@repo/app-test-config` owns the app-shaped half —
  `defineBrowserTestConfig({ port, viewport?, crossEngineSpecs? })`, `installCanvasStub()` and the
  baseline tolerance — and gets its serve command from the harness package. The three config
  packages that cannot depend on the factory (`harness/test-config` itself,
  `harness/typescript-config` and `harness/oxlint-config`) hand-write the same knobs:
  `harness/test-config` owns the factories, while `harness/typescript-config` breaks the
  devDependency cycle and `harness/oxlint-config` stays self-contained by package boundary. A
  hand-written `defineConfig` anywhere else is a bug.
- **`pnpm run create builder <name> [--dry-run]`** runs the product `builder-scaffold` CLI
  (`tools/dist/builder-scaffold.js`). Its generic renderer lives in `@repo/harness-scaffold`
  (`harness/scaffold/src/index.ts`, CLI entry `harness/dist/scaffold.js`): it walks the template,
  substitutes placeholders in paths and contents, formats each rendered file through the repo's
  `oxfmt` CLI (`--stdin-filepath` per rendered file from the working directory so it reads
  `.oxfmtrc.json`), then refuses unknown tokens, unresolved placeholders or an unparsable
  `package.json` before writing anything. The product tool owns the template asset
  (`tools/builder-scaffold/template-builder/`), the post-steps and the root `create` script. Never
  run oxfmt over the `*.tmpl` source: `.tmpl` has no inferred parser, and forcing the Markdown
  parser reads a bare `__APP_NAME__` as emphasis; the rendered tree is what `format:check` sees.
  `writeAgentMemory` emits its `agent_memory/<name>.md` through the same CLI. A scaffold is expected
  to pass `typecheck`, `test`, `format:check`, `verify:risks`, `build` and
  `pnpm exec oxlint apps/<name>` unchanged (the generated app carries no `lint` script; the root
  pass covers `apps/**`), so prove it after touching it. `tests/RISKS.md.tmpl` ships one risk per
  generated requirement plus the inherited shell risk; a requirement added to the template needs its
  risk in the same edit. `__DATE__` fills every `Verified` row. The one deliberate exception: the
  inserted card text is `TODO: one sentence describing this builder.`, and `verify-build` fails on
  that string (and on "scaffolded builder" or "describe it here"), so `verify:dist` stays red until
  a human writes the card. To prove the scaffold, create a throwaway app
  (`pnpm run create builder zz-probe`), run `pnpm install` and those gates on it, then delete
  `apps/zz-probe`, `agent_memory/zz-probe.md` and its card in `site/index.html`, and run
  `pnpm install --lockfile-only`. Linting the rendered output inside the scaffolder is not an
  option: the typed rules need the app linked into the workspace.
- **`pnpm dev`** is `build` plus `tsdown -w`: it runs the same `typecheck:config` and
  `typecheck:src` first, so watch mode cannot hide an error `pnpm build` would reject, then watches
  (root `pnpm dev` runs it in every app). Every app and the scaffold template carry the same `dev`
  script (`build` plus `tsdown -w`). Watch covers `src/` only, so a chrome-sheet or shell edit needs
  a restart. **`pnpm serve:web`** serves one app's `dist/web` on 8080; **`pnpm serve`** serves the
  assembled site on 8080. Both resolve their root argument relative to the CWD, and
  `pnpm --filter <app> build` does not refresh the assembled `dist/<app>/`.
- **Windows tooling traps:** `Get-Content | Measure-Object -Line` undercounts; trust
  `(await readFile(f,'utf8')).split('\n').length`. PowerShell encodes bytes badly (`process.md`
  §"Report only what the tooling can prove"), so read git output through
  `execFileSync(…, { encoding: 'utf8' })`. `String.replace` with a string replaces only the first
  match, so use `replaceAll`. A scratch `.mjs` left in the checkout is inside `lint` whether or not
  git ignores it, while `format:check` skips it via `.gitignore`'s `/tmp/` entry. For scratch
  outside `tmp/`, run a probe and delete it in the same command.
- **Moving code between files:** capture the block to a file and move it verbatim. Imports must use
  paths relative to the new location and exclude names the module declares itself; verify with
  `tsrs`, not by eye.
- **The shell contract is typed and tested at three layers.** `ShellOptions.values` is
  `Record<ShellValueKey, string>` (`tools/web-build/src/tsdown.ts`), so an app's `tsdown.config.ts`
  cannot typo or omit a token: `tsrs` fails. A `{{TOKEN}}` added to `packages/ui/src/app-shell.html`
  without a key fails `tools/web-build/tests/unit/shell-contract.test.ts`. `renderShell` throws at
  build time if any placeholder survives. A new token means three edits at once: the template,
  `SHELL_VALUE_KEYS`, and every app's `values`.
- **A scaffold's `styles.css` holds only canvas and editor rules.** The frame's ownership and the
  `shell-drift.test.ts` rule are `chrome-ui.md`'s §Shell frame; the template sheet keeps
  `.canvas-column` (stacking is per builder) and the canvas card.
- **The scaffold must be knip-clean.** Template files export exactly what the generated app's tests
  import: no `export` on helper interfaces, no re-export of `contrastRatio` or `validateStyle`, and
  `tests/e2e/helpers.ts` only re-exports what its specs use. A new template export that nothing uses
  fails `pnpm deadcode`.
