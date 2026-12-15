# Build & tooling

Index and rules: `model-builders.md`. Site-wide.

- **`pnpm build`** = `build:tools` + `pnpm -r build` (each app's `typecheck:config` +
  `typecheck:src` + `tsdown`) + the built `tools/dist/assemble-site.js`. tsdown does not typecheck,
  hence the explicit `tsc`.
- **`defineNodeToolBuild({ entries, outDir = 'dist' })` builds a `tools/*` CLI (2026-12-06).** It
  returns a `UserConfig[]` with one **self-contained** config per `entries` key: each emits one ESM
  bundle at `<outDir>/<key>.js` with `codeSplitting: false` (a module shared by two entries is
  copied into both, never a hashed chunk), `platform: 'node'`, `target: 'node22'`, `minify: false`,
  `dts: false`, and `outExtensions: () => ({ js: '.js' })`, so the entry name is **stable and
  unhashed** even in a `"type": "module"` package. That is what lets a built `gate` spawn `verify`
  from the same folder by name. Every `tools/*` config passes the exported `TOOLS_OUT_DIR`
  (`../../tools/dist`), so every bundling tool emits into the one shared `tools/dist/` folder
  (gitignored by the bare `dist` entry; outside the package globs). Every config has `clean: false`:
  a build overwrites its own files and never deletes another tool's entry or one a live process is
  loading, so concurrent tool builds are safe. A stale file left by a removed entry is inert (no
  script names it) and pruned by deleting `tools/dist/` while no gate or build runs. Rolldown
  rejects `codeSplitting: false` for more than one input, hence one single-input config per entry.
  It does not typecheck; the `typecheck` chain stays the typecheck. `pnpm build:tools` =
  `pnpm -r --filter "./tools/*" build`; a single-tool script runs
  `pnpm --filter @repo/tool-<tool> build && node tools/dist/<entry>.js`. A root script that runs a
  built tool **usually** starts with `build:tools` (or its own tool build); `pnpm gate:wait` is the
  compiled, build-free exception — it runs `node tools/dist/wait-for-gate.js` beside a live gate and
  never rebuilds. **Never run `.ts` source with `node`, `tsx` or `ts-node`:** type stripping is not
  the project's build and never typechecks. `pnpm board` builds the board's own entry with its
  scoped `build:cli` into `tools/dist/cli.js` and runs that compiled file; its no-bare-`build`
  package keeps `build:tools` from targeting it. The tool tier itself is `monorepo.md`'s.
- **The board unit harnesses spawn the compiled CLI (2026-12-15).** `tools/board/vitest.config.ts`
  wires a `globalSetup` (`tools/board/tests/global-setup.ts`) that builds the board entry once
  before any spec runs with `pnpm --filter @repo/tool-board run build:cli` (Windows-safe shell,
  `status === 0` asserted); the `kanban-*.test.ts` specs under `tools/board/tests/unit/` then spawn
  `tools/dist/cli.js` without building, while `board-script.test.ts`'s `pnpm board` launch cases
  rebuild the entry through the root `board` script (which runs `build:cli`). `tools/board`'s
  `vitest.config.ts` sets `fileParallelism: false`, so spec files run serially and no rebuild
  overlaps another spec's spawn on `tools/dist/cli.js`. `pnpm -r test` stays runnable without a
  prior `pnpm build:tools`, and the specs exercise the bundled entry rather than Node's type
  stripping.
- **`@repo/build-config`'s `defineWebBuild({ outName, chromeStyles, shell })`** owns the pipeline:
  ESM, browser, esnext, minify, and a `build:done` hook that **writes** `dist/web/styles.css` from
  the ordered `chromeStyles` (`styles.md` owns the order), copies the bundled fonts, and renders the
  app shell (`packages/ui/src/app-shell.html` plus the app's `shell.values` and
  `shell.exportOptions`) into `dist/web/index.html`, then minifies both. An app builds `shell` with
  **`createShellOptions({ outName, title, description, canvasId, … })`** (2026-11-08): `BUNDLE` is
  derived from `outName` and `template` defaults to the shared shell, so an app types only its own
  words, ids and file names. `renderShell` throws on an unfilled token.
- **`styles.css` and `fonts/` are owned ONLY by the `build:done` hook, never tsdown `copy`.** `copy`
  carries only `src/index.html` when there is no shared shell.
- **tsconfig:** `moduleResolution: bundler`, `lib: [ESNext, DOM, DOM.Iterable]`, `types: []`,
  strict + `verbatimModuleSyntax` + `erasableSyntaxOnly` + `noUnusedLocals/Parameters` +
  `skipLibCheck`, `include: ["src"]`. Root `*.config.ts` and a package's `scripts/` TypeScript are
  their own Node project (`tsconfig.node.json`: `types: ["node"]`, `composite`, output under
  `node_modules/.cache/tsconfig-node`).
- **TS 6.0.3 is deliberate**: it is the compiler the editor bundles, and TS 7 is blocked while
  `typescript-eslint` advertises `<6.1.0`. TS 6 widened `HTMLElement.hidden`, hence
  `Boolean(el.hidden)` at the menu toggles. Keep the IDE and the CLI on one TypeScript version.
- **Lint** (`eslint .`) is one strict, type-aware factory per package
  (`strictConfig({ rootDir, tsconfigNode })`): **rulesets only** (`@eslint/js` all, unicorn
  recommended, typescript-eslint all), with a rule appearing only as a plain `'off'` plus a one-line
  reason, for defaults that conflict with this domain (magic numbers, `sort-keys`, `id-length`,
  `func-style`, `no-undefined`, `no-ternary`, the `max-*` ceilings, …). `complexity` (20) and the
  typed `@typescript-eslint/max-params` (5) are **on** with zero findings (core `max-params` off so
  the typed rule owns the limit), and `no-unsafe-type-assertion` is **on** with two justified inline
  exemptions.
- **Script naming** (owner rule): the bare name runs the whole category, `:sub` selects a slice. No
  script is named after only one of its parts.
- **Formatting is a gate:** `prettier` (`tabWidth: 4`, `printWidth: 100`, `proseWrap: always`, a
  `*.json` override at 2) with `format:check` inside `verify`. Prettier lowercases hex while
  `unicorn/number-literal-case` demands upper case, so the two affected lines carry a justified
  `eslint-disable`; never disable the rule globally. `.prettierrc` (OS "hidden" attribute) and
  `.vscode/` (Peacock rewrites `settings.json`) stay in `.prettierignore`.
- **`prettier --check .` sees everything its ignore files do not.** Prettier 3's default
  `ignorePath` is `['.gitignore', '.prettierignore']`. A scratch file at the repo root that either
  ignore file matches is therefore outside `format:check`, and one that neither matches is inside.
  `FLAKY_TEST.md` and `OWNER_REVIEW.md` carry **both** entries, the `.gitignore` "Temporary agent
  files" block and `.prettierignore`, because the explicit `.prettierignore` entry is the contract
  and relying on `.gitignore` is incidental. An unparseable stray reddens `format` / `format:check`
  with exit 2 on a repository that has no formatting problem. `.agents/` is in the same scope, so a
  skill script is Prettier-managed source: let `pnpm format` own its formatting before it is
  committed.
- **A repo-wide `pnpm format` in a shared tree reflows another session's uncommitted edits.**
  `format` is `prettier --write .`, so it rewrites every matched file, `agent_memory/*.md` and
  `.opencode/agents/*.md` included; the Developer's step 7 owns when it runs, and a file it touched
  that you did not edit is not yours to claim. While a sibling session is live, format only the
  paths you own with `pnpm exec prettier --write <paths>`.
- **Dead code and dead CSS are gates.** `pnpm deadcode` = `knip`, with three legitimate suppressions
  (`@fontsource/*` is resolved by path arithmetic in `packages/fonts/scripts/build-font.ts`;
  `purgecss` is imported by `tools/build`'s source but resolved at runtime from the root by
  `tools/dist/audit-css.js`, so `knip.jsonc` ignores that root dependency; root-only catalog entries
  are invisible because the root package is not a workspace glob). **knip never sees CSS.**
  `pnpm deadcss` = the built `tools/dist/audit-css.js`, in `verify`: one PurgeCSS call over every
  shared and app sheet against the **union** of every app's and package's sources, with
  `tools/build/audit-css-declarations.json` holding **one** `declared` list, never a safelist plus
  an accepted list, keyed by exact `file` + `selector` with a `reason`; an entry that stops being
  unused **fails**. It matches selector **text** only, so a rule naming an attribute that appears in
  a `querySelector` survives even when no element can hit-test it; a `cursor` rule on a
  `pointer-events: none` node is dead CSS the gate cannot see, so that decision is written in the
  app's memory instead. Traps that once went silently green: PurgeCSS treats `\` as a glob escape
  (absolute Windows paths matched nothing, then reported "clean"), and an absolute **content** glob
  hung the run, so content comes from `fs.globSync` as an explicit list, paths are forward-slashed,
  and a short result list throws.
- **`pnpm verify`** is the whole gate, run by the built `verify` tool as three phases:
  `format:check` alone (cheap, fail fast), then `typecheck`, `lint:root`, `lint:packages`,
  `deadcode`, `deadcss`, `verify:risks`, `verify:references`, `verify:encoding`, `verify:baselines`,
  `boundaries` and `verify:workspace` in parallel, then `build` → `verify:dist` serially. A failed
  phase skips the rest (`--keep-going` runs them anyway, `--only=` probes one). `verify:risks` is
  the requirement → risk → test chain gate: every declared `REQ` is named by a risk's `Requirements`
  row, every cited `RISK` is declared, and a `REQ` citation in a test is an error. The one real edge
  is `build` → `verify:dist`; `typecheck` needs no built `dist/` because every package exports
  `./src/*.ts`, and it may not overlap `build` because both write the same
  `tsconfig.node.tsbuildinfo`. `lint:packages` is `pnpm -r --parallel lint`, and lint sets the
  gate's minimum runtime: more workers than 4 do not help. `pnpm test` is separate (unit + e2e +
  site). **There is no CI workflow** (removed 2026-11-14), so `verify` is the only gate: a new step
  belongs in `tools/gate/src/verify.ts` plus `package.json`, and it must be green before a ticket
  leaves the developer.
- **A scoped `test` gate runs one reviewable selection (2026-12-11).**
  `pnpm gate test --ticket <id>` is the only form and always decides its own scope: no scope flag is
  accepted (passing one is an unknown-argument error, exit 2, no record). It maps `changedFiles()`
  to the test work with `selectTestScope` in `tools/gate/src/change-scope.ts`: the member list is
  the committed baseline (`git ls-tree HEAD`), so a newly added or deleted member is unmappable and
  fails closed; a code change runs the member and its dependents through
  `pnpm -r --filter "...{<dir>}"` with `--filter "!<root>"`, so the root's full `test` chain never
  runs there; an app change adds `test:site`; a non-test `packages/` change adds `test:packages` and
  `test:site`; a test-only change runs its member alone, except `packages/{ui,svg,e2e-support}` add
  `test:packages`, and a `tools/scaffold` change adds its `packages/typescript-config` reader. A
  selection whose every member lacks a runnable `test` script, with no root suite selected, fails
  closed. A ledger/docs/config-only delta runs no suite and records why. The root `package.json`,
  `pnpm-workspace.yaml`, `pnpm-lock.yaml`, root `playwright.config.ts`/`vitest.config.ts`,
  `packages/test-config`, `packages/build-config`, `tools/build`, `tools/gate`, `site/` and
  `tests/site` fail closed to the full `pnpm test`, as does an empty delta or a path under a
  workspace tier that names no member. Before spawning a changed selection the run checks for a
  green full `test` record at the same `head` that covers the tree (`findFullTestBaseline`); without
  one it runs `pnpm test` and records `{kind: "full", reason}`, so `check-result`'s
  `scope-no-baseline` now catches only a baseline deleted or a path moved after the run. A `test`
  record always carries `scope`: the changed selection (including the no-suite selection) or
  `{kind: "full", reason}` for a fallback. Only a `verify` record or a record written before the
  field omits `scope`, and that absent scope still reads as full. `pnpm verify` is unscoped.
- **A tool entry is its own self-contained bundle, so a main guard can compare module identity only
  where nothing imports the entry (2026-12-07).** With `codeSplitting: false`, `main()` lands in the
  entry file, so `tools/gate/src/gate.ts` guards with
  `pathToFileURL(process.argv[1]).href === import.meta.url`: no other tool entry imports the gate.
  An entry another entry **does** import cannot use identity, because inlining gives the imported
  module the importer's `import.meta.url` and an identity guard would fire the imported `main()`.
  `check-result/collect.ts` imports `collectRequirements, collectRisks` from `../verify-risks`, so
  `verify-risks` keeps its `path.basename(process.argv[1])`-in-`ENTRY_NAMES` guard, which is
  load-bearing, not redundant. Do the same entry-name guard for any CLI entry another entry imports.
- **The gate's own modules stay under the 400-line budget by sibling seams (2026-12-14).**
  `tools/gate/src/check-result/analyse.ts` keeps the types and `analyseResult`, importing record and
  drift findings from `findings-record.ts` and the Result-shape findings from `findings-result.ts`;
  `verify-risks.ts` keeps the citation check and CLI, importing ledger discovery/parse from
  `verify-risks-ledger.ts` and re-exporting `collectRequirements, collectRisks` for `collect.ts`;
  `change-scope.ts` keeps its types, `selectTestScope` and `testCommand`, importing path
  classification from `change-scope-classify.ts`; `gate-tree.ts` keeps the report, exit code and
  CLI, importing the artifact report helpers from `gate-tree-artifacts.ts`.
- **`verify:encoding` and `verify:baselines` are the gate's encoding and baseline checks
  (2026-12-05).** Both are read-only `checks`-phase tasks. `verify-encoding.ts` scans the changed
  set (`changedFiles()` — tracked edits against `HEAD` plus untracked non-ignored files, which still
  names `agent_memory/**` even though the fingerprint excludes it) for a U+FFFD replacement
  character or the cp1252 mojibake of an em dash, naming `path:line`; a file whose bytes contain a
  NUL is treated as binary and skipped, because a PNG's compressed bytes decode to U+FFFD and would
  red every intentional reseed. `verify-baseline-drift.ts` runs `tests.md`'s one pathspec and exits
  1 on a moved baseline, unless `GATE_BASELINE_RESEED=1`, the only reseed signal, passed through
  `gate`'s whole-environment spawn, lists the moved paths and passes. The developer and reviewer
  read these task logs instead of running the checks by hand.
- **`verify.ts` spawns the built risks/encoding/baseline entries, not their `pnpm` scripts
  (2026-12-06).** Every root script that runs a built tool starts with its own build, except
  `gate:wait` (`package.json`, no build), so two `checks`-phase tasks calling those scripts would
  each start a concurrent build racing the gate's output (the shared `tools/dist/` folder is no
  longer cleaned, but a second build has no place in the gate). `pnpm verify` and `pnpm gate` build
  once at the top; the tasks run `node tools/dist/verify-risks.js`, `verify-references.js`,
  `verify-encoding.js`, `verify-baseline-drift.js` and `audit-css.js` directly.
- **A gate record is per ticket:** `pnpm gate <verify|test> --ticket <id>` writes
  `tmp/gate/<id>/<gate>.{log,exit.json}`, and `pnpm verify` puts its per-task logs in
  `tmp/gate/<id>/verify-parallel/`; the id reaches it as `GATE_TICKET`, set by `gate`. Two runs'
  **records** on one tree do not collide, but the runs themselves must still be serialised. The
  record's `ticket` field is the identity check: a record naming another id is not this ticket's
  evidence. The `tree` field fingerprints the tree's paths **and** content (`treeFingerprint()` in
  `packages/workspace-state/src/tree-state.ts`), so a content edit inside an already-dirty file
  invalidates a record too. `treeReport()` is the one producer of `tree`, `treePaths` and
  `untracked`, so no consumer re-implements the listing or the digest. `treePaths` maps every
  tracked path outside the `agent_memory/**` exclusion to a 12-character sha256 of its working-tree
  bytes (`null` when absent on disk) and includes non-excluded tracked paths only, so untracked
  `icons/` churn is absent by construction; `untrackedDrift()` compares a stored `untracked` map to
  a current one. The map stays per-file, not folder-aggregated (owner, 2026-12-03), because a
  per-file record verifies with no git state and `icons/` immunity comes from building the map from
  `git ls-files`, not a path exception. The producer deliberately excludes `agent_memory/**` via one
  git pathspec in `packages/workspace-state/src/tree-state.ts` (`MEMORY_EXCLUSION`, spread into
  `treeFingerprint`'s `status`/`diff`/`diff --cached` reads, `treePaths`' `ls-files`, and
  `untrackedPaths`' `ls-files --others`): `agent_memory/` is shared mutable memory written by many
  roles, not source, so a memory write must not stale another role's gate record or make a scoped
  test baseline look uncovered. The accepted trade-off is that a genuinely broken verify inside
  `agent_memory/` may go unnoticed; the one exclusion predicate `isFingerprintExcluded` is exported
  beside the pathspec, and `check-result`'s added-path detection applies it because `changedFiles`
  still names memory paths for scope and encoding, so a post-record memory write stays clean while a
  non-memory new file still blocks. New records simply have no `agent_memory` keys; the stored-map
  comparisons (`treePathDrift`, `untrackedDrift`, `isBaselineTreeCovered`) carry no permanent
  exemption — do not "fix" this as an oversight. `packages/workspace-state/src/tree-state.ts` is the
  one owner of `treePaths()`, `changedFiles()`, `treePathDrift()`, `treeReport()`,
  `untrackedDrift()`, `fileMtime()`, `treeFingerprint()` and `readGitExact()`, and every other
  consumer imports `@repo/workspace-state`. `pnpm board audit` compares a cited record's `treePaths`
  and `untracked` maps against the checkout (one `treeReport()`) and reports the first drifted path
  as `no longer matches the checkout at <path> … re-run the gate`; it never compares the coarse
  `tree`, which would red on `icons/`, and a record without either map is not a finding. The
  comparison is admission-time, not historical: a `done/` ticket's record drifts on the next commit
  that touches a tracked path it names, and the audit reports it until the record is pruned.
  `tmp/gate/owner/` is the non-ticket directory a direct run uses; an agent always passes its own
  id, and any other non-ticket id handed to `gate` is a probe directory. The owner prunes
  `tmp/gate/<id>/` for a `done/` ticket once it closes, so `pnpm board audit` reports `missing` only
  for an `owner-review` ticket's own record, where admission happens. A probe directory stays until
  the owner deletes it.
- **The exit record carries no test counts.** `GateRecord` is
  `{ gate, ticket, exit, startedAt, finishedAt, durationMs, duration, head, tree, treePaths, untracked }`,
  owned with `gateDirectory`/`gateRecordPath`/`gateRecordFile` and the strict
  `readGateRecord`/`isGateRecord` by `tools/gate/src/gate-record.ts`. `gate.ts`'s `startGate` builds
  the opening record through the pure `initialGateRecord(...)` from one `treeReport()` and closes
  it; `check-result` keeps a permissive object check, because a malformed record is absent evidence
  there, not a throw. The runner's passed/failed totals are only the summary line in
  `tmp/gate/<id>/<gate>.log`, so a tool that quotes counts parses the log, never the JSON.
- **The gate's log names, parallel-log directory, duration format and RISK/REQ id grammar each have
  one owner.** `tools/gate/src/gate-record.ts` owns `gateLogName(gate)`, `taskLogName(taskName)`
  (`:`→`-` for `verify-parallel/<task>.log`), `parallelLogDirectory(ticket)` and
  `formatDuration(milliseconds)`, so writers and readers cannot desync when a `PHASES` task is
  renamed; `check-result/collect.ts`'s `LOG_TASKS` derives its file names, and a unit case ties each
  name to `PHASES` (RISK-tool-gate-17). `tools/gate/src/ids.ts` owns the `RISK`/`REQ` marker and the
  `isRequirementId`/`isRiskId` prefix tests, so a future id shape is one edit
  (`agent_memory/tests.md`).
- **The `verify summary` row has one producer and one parser.** `tools/gate/src/verify-summary.ts`'s
  `formatSummaryRow` is what `verify.ts` prints and `taskExitOf` parses; `check-result/collect.ts`
  imports the parser, and `tools/gate/tests/unit/check-result.test.ts` builds its `verify.log`
  fixture with the formatter plus a round-trip case (RISK-tool-gate-05), so a status-token change
  reds rather than silently starving `taskExitOf`.
- **The verify runner's stop/count/exit half lives in a sibling module (2026-12-12).**
  `tools/gate/src/verify.ts` executes at import (it parses `process.argv`, creates the log directory
  and runs the phases), so its failure accounting is in `tools/gate/src/verify-runner.ts`:
  `runPhases` takes the injected phase runner and returns `{ results, stoppedAt }`, `countFailures`
  feeds `printSummary` and `exitCodeFor` sets `process.exitCode`;
  `tools/gate/tests/unit/verify-runner.test.ts` drives all three without spawning a suite
  (RISK-tool-gate-23).
- **The Result scaffold derives the mechanical half and never judges.**
  `tools/gate/src/scaffold-result.ts` (`renderScaffold`) quotes each gate record's `exit`, `tree`,
  `duration` and path, fills `Changed` from `git status --short -- <paths…>`, and leaves the manual
  checklist and `Recorded` empty; the CLI prints `MISSING <gate>: <record path>` and exits 1 when
  `findMissingRecords` reports any (the present records still render), and `parseTestTotals` sums
  the runner summary lines while skipping `Test Files`. A red record's non-zero `exit` is quoted,
  never turned green (RISK-tool-gate-05).
- **`pnpm check-result <ticket-id> [--json]` is the read-only structural check of a Result
  (2026-12-06).** The entry at `tools/gate/src/check-result.ts` calls `collectResult()`
  (`check-result/collect.ts`, which reads the ticket, its records, `git status`'s changed set, the
  `verify-parallel` logs and the declared `RISK`/`REQ` ids), `parseResult()` (pure) and
  `analyseResult()` (pure). The drift baseline is each record's `treePaths`, never
  `git diff`/`HEAD`, so a drift in the ticket's write set (`## Work` edit targets ∪ `### Changed`
  claims ∪ Result `path:line` paths) is Blocking while a path outside it is reported; an added
  untracked file is judged by its mtime against the record's `startedAt`. A Result `path:line` is a
  reference, not a write: only `## Work` ∪ `### Changed` is the claim set an `unclaimed-change` or a
  docs-only mismatch is judged against, and an extracted `<rev>:<path>` read never becomes an
  unclaimed change. `PATH_TOKEN`'s extension alternation is longest-first (`json` before `js`, `tsx`
  before `ts`), so a nested `apps/x/package.json` reads as one whole path. It blocks a missing or
  foreign record, a claimed-but-unchanged or unclaimed file, an unresolved citation, an undeclared
  id, an unanswered checklist item, a docs-only mismatch and a task log whose `verify summary` row
  in `verify.log` exited non-zero (a passing task may print). A scoped `test` record is closure
  evidence only when a green full `test` record proves the same `head`, its tree differs from the
  scoped record only on paths in the scoped `scope.changed`, and the recorded `scope` covers the
  current delta; `scopeFindings` (`check-result/scope.ts`) recomputes the selection and
  `findFullTestBaseline` (`tools/gate/src/test-baseline.ts`) finds the baseline, blocking with a
  finding telling the reader to re-run `pnpm gate test` for the ticket, which runs the full suite
  itself. A record with no `scope` reads as full, but a present-but-malformed `scope` blocks rather
  than reading as full or throwing. The Developer runs it after writing the Result (`developer.md`
  step 8), the Code Reviewer first (`code-reviewer.md` step 0), and a Blocking finding is a stop;
  exit 1 on Blocking. It runs no gate, test or build and writes nothing (RISK-tool-gate-05).
- **One gate at a time per checkout.** Every gate, `verify` and `test`, shares one lock at
  `tmp/gate/gate.lock`, because both build into the tree's single `dist/` (app/native output, not
  the non-destructive `tools/dist/`) and typecheck against the packages' shared
  `tsconfig.node.tsbuildinfo` with `composite: true`. The Playwright `webServer` in each suite's
  config launches the built `tools/dist/serve.js` (through `createServeCommand()` in
  `@repo/test-config`) with `reuseExistingServer`: the run that **spawned** the server kills it at
  teardown, and the run that **reused** it fails, reporting dozens of `ERR_CONNECTION_REFUSED` as if
  every test broke. The lock holds (ticket, pid, startedAt), published whole, so no reader sees a
  half-written lock. A second live gate **exits 2 and writes no record**, naming the holder. A lock
  whose pid is dead (killed run) or whose file is non-empty but unparseable is replaced rather than
  blocking the next gate; an empty lock is refused, never stolen
  (`tools/gate/tests/unit/gate-lock.test.ts`). A hand-run `playwright test` takes no lock, so it
  must still not overlap a gate. Parallelism is safe only when the partner never builds and never
  starts a server: it only reads, or runs a unit spec (an Analyzer, or a Reviewer reading a diff).
- **A `tools/dist/serve.js` listen failure is one stderr line, not a stack.** The handler names the
  requested port, the root and the error's code/message, sets exit code 1, and does not re-throw; a
  taken port is the realistic case. Both `webServer` blocks built by `createServeCommand()` pipe
  stderr and set `stdout: 'ignore'` (`packages/test-config/src/index.ts`), so a refusal printed with
  `console.log` would be invisible in `tmp/gate/<id>/test.log`.
- **Read the record after the process exits.** Sampling `tmp/gate/<id>/verify.exit.json` mid-run
  quotes a previous run's `tree`.
- **A gate's record is waited on, never slept through.** Start the gate in the background, then run
  `pnpm gate:wait <gate> --ticket <id>`, which watches `tmp/gate/<id>/` and exits the moment
  `<gate>.exit.json` lands. `pnpm gate:wait` runs the compiled `tools/dist/wait-for-gate.js` and
  starts no build, so it never cleans or rewrites `tools/dist/` beside a live gate; every tool
  config has `clean: false`, so the gate's own build overwrites its entries without deleting the
  waiter a live process is loading. On a checkout where `tools/dist/` was never built, a `gate:wait`
  started before the gate's build emits the waiter still fails `MODULE_NOT_FOUND`: the documented
  flow starts `pnpm gate` first, and the developer instruction re-issues the wait on that error.
  That is a first-build ordering fact, not the deletion race the shared folder removes. It stops
  itself at 100 s and exits 3, below the shell's 120 s foreground default, so the same command is
  re-issued at once; `--timeout 0` removes the deadline. `clearGateRecord` in
  `tools/gate/src/gate.ts` removes the gate's previous record when a run starts, so a stale record
  is never accepted. The instruction is `.opencode/agents/developer.md` step 7. `pnpm gate:tree` is
  the read-only companion beside `pnpm gate` and `pnpm gate:wait`: with no arguments it prints the
  current `tree`, the tracked and untracked counts and the unstaged `git diff` byte length; with
  `--ticket <id>` it adds one block per artifact naming its tree, time, drift count and each drifted
  path, followed by an `attribution:` line naming `ticket-path`, `sibling-pre-record` or
  `sibling-post-record` against the artifact's own reference time. Its exit code separates the
  states: `0` clean or a `--ticket`-less report, `1` a drift finding (which outranks everything),
  `4` an artifact that exists but could not be read, `3` a first review with no snapshot yet and no
  drift, and `2` a usage error; the output format never changes the code. An absent snapshot prints
  `no snapshot yet — first review`, distinct from a missing gate record's `absent`. With `--ticket`,
  a content block follows: `renderContentBlock` in `tools/gate/src/gate-tree-content.ts` prints
  `verify: exit <n>` and one `formatSummaryRow` line per `verify summary` task, a red task's
  `reason:` from its parallel log's first `path:line` line (the matcher takes an optional directory
  path with a repo source/doc extension and a boundary, so `example.com:3000` is not a reason), and
  `test: exit <n>` with the summed `passed:`/`failed:` totals plus a `failure:` line per
  `FAIL <title>`; an absent or unreadable record, log or totals block is stamped
  `absent`/`unreadable`/`not parsed`, never guessed. `--verbose` appends the current
  `{ tree, treePaths, untracked }` maps and `--json` prints only that object, the shape a reviewer
  pastes into the snapshot; the two flags are mutually exclusive. It writes nothing, takes no lock,
  and is not a `GATES` name.
- **When a record's `tree` has drifted because a sibling wrote, adjudicate by file mtime:** the run
  as a whole still needs a matching `tree` to prove it, but a **particular file** can be adjudicated
  by comparing its mtime with the record's `startedAt`.
- **Test configs cannot live in `@repo/build-config`** (tsdown's config loader imports that package
  and breaks if the graph pulls `vitest/config`), and the `@repo/test-config` entry must be ONE
  self-contained file: vitest and Playwright load it with plain Node ESM, which cannot resolve an
  extensionless relative import, and subpath exports are unavailable under the one-entry-point rule.
  It exports three factories, and **every project with a test tier that can depend on
  `@repo/test-config` uses one**: `defineUnitTestConfig({ setupFiles })` (pass `setupFiles: []`
  where there is no `tests/unit/setup.ts`),
  `defineBrowserTestConfig({ port, viewport?, crossEngineSpecs? })` for an app, and
  `defineComponentTestConfig({ port })` for a package's GUI tier (one engine, no baselines,
  `build:e2e` → `dist/e2e`). The three config packages that cannot (`eslint-config`, `test-config`
  itself and `typescript-config`) hand-write the same knobs to break the devDependency cycle
  (`monorepo.md`); a hand-written `defineConfig` anywhere else is a bug.
- **`pnpm run create builder <name> [--dry-run]`** renders every template, formats it with the
  repo's own Prettier (`resolveConfig` first, because `format()` does not read `.prettierrc`), then
  refuses unresolved placeholders or an unparsable `package.json` before writing anything. Never run
  Prettier over the `*.tmpl` source itself: `.tmpl` has no inferred parser, and forcing the Markdown
  parser reads a bare `__APP_NAME__` as emphasis and writes `**APP_NAME**`; the rendered tree is
  what `format:check` sees. The port is parsed from each app's `defineBrowserTestConfig({ port })`,
  and the landing card is inserted at the marker line's own indentation. `writeAgentMemory` emits
  its `agent_memory/<name>.md` through the same `resolveConfig` + `format` pair: `proseWrap: always`
  re-wraps its paragraphs, so neither a hand-wrapped literal nor one long line passes `format:check`
  on its own. A scaffold is expected to pass `typecheck`, `lint`, `test`, `format:check`,
  `verify:risks` and `build` unchanged: that is what the template is for, so prove it after touching
  it. `tests/RISKS.md.tmpl` ships one risk per generated requirement (`RISK-app-<name>-01..05`) plus
  the inherited shell risk `-06` naming `REQ-07`, and every generated test or docblock cites a risk
  id, so a requirement added to the template needs its risk in the same edit. `__DATE__` fills every
  `Verified` row, and `writeAgentMemory` tells the new builder which RISK each suite cites and which
  requirement its row names. **The one deliberate exception:** the card text it inserts is
  `TODO: one sentence describing this builder.`, and `verify-build` fails on that string (and on
  "scaffolded builder" / "describe it here"), so `verify:dist` stays red until a human writes the
  card; shipping a placeholder sentence to the published landing page is the worse failure, and the
  scaffolder prints this reminder as the last line of its output. **How to prove it:** scaffold a
  throwaway app (`pnpm run create builder zz-probe`), run those gates on it, then delete
  `apps/zz-probe`, `agent_memory/zz-probe.md` and its card in `site/index.html`, and
  `pnpm install --lockfile-only`. Linting the rendered output inside the scaffolder is not an
  option: the typed rules need the app linked into the workspace (`pnpm install`), which the render
  step cannot do.
- **`pnpm dev`** = `build` plus `tsdown -w`: it runs the same `typecheck:config` + `typecheck:src`
  first, so watch mode cannot hide an error `pnpm build` would reject, then watches (root `pnpm dev`
  runs it in every app). A **pkg-buildcfg test (`RISK-pkg-buildcfg-04 dev is build, still watching`)
  pins `dev` to `build` + `" -w"`** for every app and the scaffold template; change one and the test
  fails. Watch covers `src/` only, so a chrome-sheet or shell edit needs a restart.
  **`pnpm serve:web`** serves one app's `dist/web` on 8080; **`pnpm serve`** serves the assembled
  site on 8080. Both resolve their root argument relative to the CWD, and
  `pnpm --filter <app> build` does NOT refresh the assembled `dist/<app>/`.
- **Windows tooling traps:** `Get-Content | Measure-Object -Line` **undercounts**; trust
  `(await readFile(f,'utf8')).split('\n').length`. PowerShell encodes bytes badly
  (`model-builders.md` §"Report only what the tooling can prove"), so read git output through
  `execFileSync(…, { encoding: 'utf8' })`; `String.replace` with a string replaces only the
  **first** match (use `replaceAll`); and a scratch `.mjs` left in the checkout is inside
  `lint:root` whether or not git ignores it, while `format:check` skips it because Prettier 3's
  default `ignorePath` includes `.gitignore`, whose `/tmp/` entry covers it, and `.prettierignore`
  names it too. For scratch outside `tmp/`, still run a probe and delete it in the same command.
- **Moving code between files:** capture the block to a file and move it verbatim. Imports must use
  paths relative to the _new_ location **and** exclude names the module declares itself; verify with
  `tsc`, not by eye.
- **The shell contract is typed and tested at three layers.** `ShellOptions.values` is
  `Record<ShellValueKey, string>` (`packages/build-config/src/tsdown.ts`), so an app's
  `tsdown.config.ts` cannot typo or omit a token: `tsc` fails. A `{{TOKEN}}` added to
  `packages/ui/src/app-shell.html` without a key fails
  `packages/build-config/tests/unit/shell-contract.test.ts`. And `renderShell` throws at build time
  if any placeholder survives. So a new token means three edits at once: the template,
  `SHELL_VALUE_KEYS`, and every app's `values`. `packages/build-config`'s REQ-04 (minification) is
  proven by `verify:dist`'s assertions that the copied CSS carries no comments or line breaks and
  the copied HTML no optional closing tags, and REQ-05 (the watch blind spot) is documentation; both
  are named by `RISK-pkg-buildcfg-06` and `-07`'s `Requirements` rows, and `-07` is `untestable`
  with an empty `**Tests**` section. Re-probe by copying the built `tools/dist/verify-build.js` to
  `tmp/<id>/tools/dist/` (its `root` is two directories above itself) and the assembled `dist/` to
  `tmp/<id>/dist/`; restoring `</body>`/`</html>` in one copied page, CSS left minified, reds only
  the optional-closing-tag clause in `verifyMinifiedAssets` (`tools/build/src/verify-build.ts`).
- **A scaffold's `styles.css` holds only canvas/editor rules.** The frame's ownership and the
  `shell-drift.test.ts` rule are `chrome-ui.md`'s "Shell frame is fully shared"; the template sheet
  keeps `.canvas-column` (stacking is per builder) and the canvas card.
- **The scaffold must be knip-clean.** Template files export exactly what the generated app's tests
  import: no `export` on helper interfaces, no re-export of `contrastRatio`/`validateStyle`, and
  `tests/e2e/helpers.ts` only re-exports what its specs use (they import the rest straight from
  `@repo/e2e-support`). A new template export that nothing uses fails `pnpm deadcode`.
