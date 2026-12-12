# Build & tooling

Index and rules: `model-builders.md`. Site-wide.

- **`pnpm build`** = `build:tools` + `typecheck:config` + `typecheck:src` (`tsc --noEmit`) +
  `tsdown` per app, then the built `tools/build/dist/assemble-site.js`. tsdown does not typecheck,
  hence the explicit `tsc`.
- **`defineNodeToolBuild({ entries, outDir = 'dist' })` builds a `tools/*` CLI (2026-12-06).** It
  returns a `UserConfig[]` with one **self-contained** config per `entries` key: each emits one ESM
  bundle at `<outDir>/<key>.js` with `codeSplitting: false` (so a module shared by two entries is
  copied into both, never a hashed chunk), `platform: 'node'`, `target: 'node22'`, `minify: false`,
  `dts: false`, and `outExtensions: () => ({ js: '.js' })` so the entry name is **stable and
  unhashed** even in a `"type": "module"` package — that is what lets a built `gate` spawn `verify`
  from the same `dist/` by name. tsdown runs the array as one build — every config through
  `Promise.all` after one shared `cleanOutDir` over the common `outDir` — so the clean happens once,
  up front: the first config keeps `clean: true` and the rest set `clean: false`, a later `true`
  being deduplicated rather than deleting the entries already emitted. Rolldown rejects
  `codeSplitting: false` for more than one input, hence one single-input config per entry. It does
  not typecheck; the `typecheck` chain stays the typecheck, the same split the apps use.
  `pnpm build:tools` = `pnpm -r --filter "./tools/*" build`; every root script that runs a built
  tool runs `pnpm run build:tools && node tools/<tool>/dist/<entry>.js` (`pnpm board` is the
  exception: `tools/board` is build-free and source-run). `pnpm -r build` also builds the tools. The
  tools are workspace-tier machinery, not product members, but they carry the same ledgers as a
  package: every `tools/<name>/` carries `tests/REQUIREMENTS.md` and `tests/RISKS.md`, and
  `verify:risks` fails a missing one.
- **`@repo/build-config`'s `defineWebBuild({ outName, chromeStyles, shell })`** owns the pipeline:
  ESM, browser, esnext, minify, and a `build:done` hook that **writes** `dist/web/styles.css`
  (ordered shared sheets: `@repo/theme` `tokens.css` then `@repo/styles` chrome, then the app
  sheet), copies the bundled fonts, and renders the app shell (`packages/ui/src/app-shell.html` +
  the app's `shell.values` + `shell.exportOptions`) into `dist/web/index.html`, then minifies both.
  An app builds `shell` with **`createShellOptions({ outName, title, description, canvasId, … })`**
  (2026-11-08): `BUNDLE` is derived from `outName` and `template` defaults to the shared shell, so
  an app types only its own words, ids and file names. `renderShell` throws on an unfilled token.
- **`styles.css` and `fonts/` are owned ONLY by the `build:done` hook, never tsdown `copy`.** `copy`
  carries only `src/index.html` when there is no shared shell.
- **tsconfig:** `moduleResolution: bundler`, `lib: [ESNext, DOM, DOM.Iterable]`, `types: []`,
  strict + `verbatimModuleSyntax` + `erasableSyntaxOnly` + `noUnusedLocals/Parameters` +
  `skipLibCheck`, `include: ["src"]`. Root `*.config.ts` and a package's `scripts/` TypeScript are
  their own Node project (`tsconfig.node.json`: `types: ["node"]`, `composite`, output under
  `node_modules/.cache/tsconfig-node`).
- **TS 6.0.3 is deliberate** — the compiler the editor bundles; TS 7 is blocked while
  `typescript-eslint` advertises `<6.1.0`. TS 6 widened `HTMLElement.hidden`, hence
  `Boolean(el.hidden)` at the menu toggles. Keep the IDE and the CLI on one TypeScript version.
- **Lint** (`eslint .`) is one strict, type-aware factory per package
  (`strictConfig({ rootDir, tsconfigNode })`): **rulesets only** — `@eslint/js` all, unicorn
  recommended, typescript-eslint all — with a rule appearing only as a plain `'off'` plus a one-line
  reason, for defaults that conflict with this domain (magic numbers, `sort-keys`, `id-length`,
  `func-style`, `no-undefined`, `no-ternary`, the `max-*` ceilings, …). `complexity` (20) and the
  typed `@typescript-eslint/max-params` (5) are **on** with zero findings (core `max-params` off so
  the typed rule owns the limit), and `no-unsafe-type-assertion` is **on** with two justified inline
  exemptions — both rewrites changed behaviour.
- **Script naming** (owner rule): the bare name runs the whole category, `:sub` selects a slice —
  `lint`/`lint:fix`, `typecheck` (`:src` + `:config` + `:tests`), `test` (`:unit` + `:e2e`) /
  `test:unit:watch` / `test:e2e:update`, `build`/`build:fonts`, `dev`, `serve`/`serve:web`,
  `format`/`format:check`, `verify`/`verify:dist`. No script is named after only one of its parts.
- **Formatting is a gate:** `prettier` (`tabWidth: 4`, `printWidth: 100`, `proseWrap: always`, a
  `*.json` override at 2) with `format:check` inside `verify`. Prettier lowercases hex while
  `unicorn/number-literal-case` demands upper case, so the two affected lines carry a justified
  `eslint-disable` — never disable the rule globally. `.prettierrc` (OS "hidden" attribute) and
  `.vscode/` (Peacock rewrites `settings.json`) stay in `.prettierignore`.
- **`prettier --check .` sees everything its ignore files do not.** Prettier 3.9.10's default
  `ignorePath` is `['.gitignore', '.prettierignore']`
  (`node_modules/prettier/internal/legacy-cli.mjs:955-961`). A scratch file at the repo root that
  either ignore file matches is therefore outside `format:check`, and one that neither matches is
  inside. `FLAKY_TEST.md` and `OWNER_REVIEW.md` carry **both** entries — `.gitignore`'s "Temporary
  agent files" block and `.prettierignore` — because relying on `.gitignore` is incidental: the
  explicit `.prettierignore` entry is the contract. An unparseable stray (2026-11-16) reddened
  `format` / `format:check` with exit 2 on a repository that had no formatting problem, until the
  file was deleted. `.agents/` is in that same scope, so a skill script is Prettier-managed source:
  let `pnpm format` own its formatting before it is committed.
- **A repo-wide `pnpm format` in a shared tree reflows another session's uncommitted edits.**
  `format` is `prettier --write .` (`package.json:30`), so it rewrites every matched file,
  `agent_memory/*.md` and `.opencode/agents/*.md` included; the Developer's step 7 owns when it
  runs, and a file it touched that you did not edit is not yours to claim. While a sibling session
  is live, format only the paths you own with `pnpm exec prettier --write <paths>`.
- **Dead code and dead CSS are gates.** `pnpm deadcode` = `knip`, with two legitimate suppressions
  (`@fontsource/*` is resolved by path arithmetic in `packages/fonts/scripts/build-font.ts`;
  root-only catalog entries are invisible because the root package is not a workspace glob). **knip
  never sees CSS.** `pnpm deadcss` = the built `tools/build/dist/audit-css.js`, in `verify`: one
  PurgeCSS call over every shared and app sheet against the **union** of every app's and package's
  sources, with `tools/build/audit-css-declarations.json` holding **one** `declared` list — never a
  safelist plus an accepted list — keyed by exact `file` + `selector` with a `reason`; an entry that
  stops being unused **fails**. It matches selector **text** only, so a rule naming an attribute
  that appears in a `querySelector` survives even when no element can hit-test it — a `cursor` rule
  on a `pointer-events: none` node is dead CSS the gate cannot see, so that decision is written in
  the app's memory instead. Traps that once went silently green: PurgeCSS treats `\` as a glob
  escape (absolute Windows paths matched nothing → "clean"), and an absolute **content** glob hung
  the run — so content comes from `fs.globSync` as an explicit list, paths are forward-slashed, and
  a short result list throws.
- **`pnpm verify`** is the whole gate, run by the built `verify` tool as three phases:
  `format:check` alone (cheap, fail fast), then `typecheck`, `lint:root`, `lint:packages`,
  `deadcode`, `deadcss`, `verify:risks`, `verify:references`, `verify:encoding`, `verify:baselines`,
  `boundaries` and `verify:workspace` in parallel, then `build` → `verify:dist` serially. A failed
  phase skips the rest (`--keep-going` runs them anyway, `--only=` probes one). `verify:risks` is
  the requirement→risk→test chain gate: requirements declare, the coverage reviewer derives a risk,
  tests cite the risk; it checks that every declared `REQ` is named by a risk's `Requirements` row,
  every cited `RISK` is declared, and a `REQ` citation in a test is an error. The one real edge is
  `build` → `verify:dist`; `typecheck` needs no built `dist/` because every package exports
  `./src/*.ts`, and it may not overlap `build` because both write the same
  `tsconfig.node.tsbuildinfo`. `lint:packages` is `pnpm -r --parallel lint` (no dependency order
  needed, worth ~5s) and lint sets the gate's minimum runtime: ~5s of ESLint startup per package,
  and `--workspace-concurrency` 4, 8 and 12 all take about 50s; more workers do not help.
  `pnpm test` is separate (unit + e2e + site). **There is no CI workflow** (removed 2026-11-14), so
  `verify` is the only gate: a new step belongs in `tools/gate/src/verify.ts` plus `package.json`,
  and it must be green before a ticket leaves the developer.
- **A scoped `test` gate runs one reviewable selection (2026-12-11).** `pnpm gate test --changed`
  maps `changedFiles()` to the test work with `selectTestScope` in `tools/gate/src/change-scope.ts`:
  the member list is the committed baseline (`git ls-tree HEAD`), so a newly added or deleted member
  is unmappable and fails closed; a code change runs the member and its dependents through
  `pnpm -r --filter "...{<dir>}"` with `--filter "!<root>"`, so the root's full `test` chain never
  runs there; an app change adds `test:site`; a non-test `packages/` change adds `test:packages` and
  `test:site`; a test-only change runs its member alone, except `packages/{ui,svg,e2e-support}` add
  `test:packages`, and a `tools/scaffold` change adds its `packages/typescript-config` reader. A
  selection whose every member lacks a runnable `test` script, with no root suite selected, fails
  closed. A ledger/docs/config-only delta runs no suite and records why. The root `package.json`,
  `pnpm-workspace.yaml`, `pnpm-lock.yaml`, root `playwright.config.ts`/`vitest.config.ts`,
  `packages/test-config`, `packages/build-config`, `tools/build`, `tools/gate`, `site/` and
  `tests/site` fail closed to the full `pnpm test`, as does an empty delta or a path under a
  workspace tier that names no member. A scoped record carries `scope` on `GateRecord`; an unflagged
  full run omits it, and a `--changed` run that falls back records `scope: {kind: "full", reason}`.
  A record written before the field reads as full. The full `pnpm gate test` remains the
  plan-boundary regression; `pnpm verify` is unscoped.
- **A tool entry is its own self-contained bundle, so a main guard can compare module identity only
  where nothing imports the entry (2026-12-07).** `defineNodeToolBuild()` builds one config per
  entry with `codeSplitting: false`, so `main()` lands in the entry file. `tools/gate/src/gate.ts`
  therefore guards with `pathToFileURL(process.argv[1]).href === import.meta.url` — no other tool
  entry imports the gate. An entry another entry **does** import cannot use identity:
  `codeSplitting: false` inlines the imported module into the importer's bundle, where its
  `import.meta.url` is the _importer's_ URL, so an identity guard would fire the imported `main()`.
  `tools/gate/src/check-result/collect.ts:18` imports `collectRequirements, collectRisks` from
  `../verify-risks`, so `verify-risks`'s inlined guard would run inside `check-result.js`.
  `tools/gate/src/verify-risks.ts` therefore keeps its
  `path.basename(process.argv[1])`-in-`ENTRY_NAMES` guard, and that guard is load-bearing, not
  redundant. General rule: do the same entry-name guard for any CLI entry another entry imports.
- **`verify:encoding` and `verify:baselines` are the gate's encoding and baseline checks
  (2026-12-05).** Both are read-only `checks`-phase tasks. `tools/gate/src/verify-encoding.ts` scans
  the changed set (tracked edits against `HEAD` plus untracked non-ignored files — the fingerprint's
  set) for a U+FFFD replacement character or the cp1252 mojibake of an em dash, naming `path:line`;
  a file whose bytes contain a NUL is treated as binary and skipped, because a PNG's compressed
  bytes decode to U+FFFD and would red every intentional reseed.
  `tools/gate/src/verify-baseline-drift.ts` runs `tests.md`'s one pathspec and exits 1 on a moved
  baseline, unless `GATE_BASELINE_RESEED=1` — the only reseed signal, passed through `gate`'s
  whole-environment spawn — lists the moved paths and passes. The developer and reviewer read these
  task logs instead of running the checks by hand.
- **`verify.ts` spawns the built risks/encoding/baseline entries, not their `pnpm` scripts
  (2026-12-06).** Every root script that runs a built tool starts with `pnpm run build:tools`, and
  `defineNodeToolBuild()`'s first config sets `clean: true`, so two `checks`-phase tasks calling
  those scripts would each start a concurrent build that cleans and rewrites the shared
  `tools/gate/dist` entry files, deleting the other's output. `pnpm verify` and `pnpm gate` build
  once at the top; the tasks run `node tools/gate/dist/verify-risks.js`,
  `node tools/gate/dist/verify-references.js`, `node tools/gate/dist/verify-encoding.js` and
  `node tools/gate/dist/verify-baseline-drift.js` directly.
- **A gate record is per ticket:** `pnpm gate <verify|test> --ticket <id>` writes
  `tmp/gate/<id>/<gate>.{log,exit.json}`, and `pnpm verify` puts its per-task logs in
  `tmp/gate/<id>/verify-parallel/` — the id reaches it as `GATE_TICKET`, set by `gate`. Two runs'
  **records** on one tree then do not collide; the runs themselves must still be serialised (next
  bullet). The record's `ticket` field is the identity check: a record naming another id is not this
  ticket's evidence. The `tree` field fingerprints the tree's paths _and_ content
  (`treeFingerprint()` in `packages/workspace-state/src/tree-state.ts`), so a content edit inside an
  already-dirty file invalidates a record too. In `treeFingerprint()`, the untracked list is read
  NUL-separated (`-z`, untrimmed) so a quoted path is the file on disk, and a git call that fails
  refuses the run — exit 2, no directory, no record, because a degraded value would prove nothing.
  Each untracked content line carries the full 64-character sha256; only the final `tree` value is
  sliced to 12, so the coarse hash keeps `HEAD`'s semantics. Beside it, `treePaths` maps every
  tracked path (`git ls-files`) to a 12-character sha256 of its working-tree bytes — `null` when the
  path is absent on disk — and includes tracked paths only, so the untracked `icons/` churn is
  absent by construction. `treeReport()` is the one producer of all three — `tree`, `treePaths` and
  `untracked` (the same `git ls-files --others --exclude-standard` listing, each file at the
  12-character digest) — so the gate writes one report and no consumer re-implements the listing or
  the digest; `untrackedDrift()` compares a stored `untracked` map to a current one, naming a
  changed digest and a path present in only one. The digest is sha256 of the file's working-tree
  bytes, lowercase hex, first 12 characters; `packages/workspace-state/src/tree-state.ts` is the one
  owner of the primitives - `treePaths()`, `changedFiles()`, `treePathDrift()`, `treeReport()`,
  `untrackedDrift()`, `fileMtime()`, `treeFingerprint()` and `readGitExact()` live there and leave
  only through the package entry `@repo/workspace-state` - and every other consumer imports that
  entry - `tools/gate/src/gate.ts`, `tools/gate/src/verify-encoding.ts` (`changedFiles`),
  `tools/gate/src/verify-baseline-drift.ts` and `tools/gate/src/scaffold-result.ts`
  (`readGitExact`), and `tools/gate/src/check-result/collect.ts` (`treePathDrift`, `treeReport`,
  `untrackedDrift`, `changedFiles`, `fileMtime`) — so `tools/board/tests/unit/kanban-audit.test.ts`
  pins the boundary by writing the gate's own output into a cited record, and `tree-state.test.ts`
  pins the literal. `tools/board` and `tools/gate` import the package entry directly; each bundling
  tool is bundled by `defineNodeToolBuild()`, while `packages/workspace-state/tests/unit` imports it
  by path under Vitest. The map stays per-file, not folder-aggregated (owner, 2026-12-03): the
  record is then self-contained, verified by the primitive `treePathDrift()`/`treePaths()` with no
  git state, while a folder digest would make the audit know its members — either storing the
  per-file list (no size win) or re-deriving, grouping, sorting and joining from `git ls-files` in a
  second file that cannot share the gate's code. `icons/` immunity comes from building the map from
  `git ls-files`, not a path exception, so granularity cannot change it. The residual in its general
  form: the tracked map compares the paths the record names, so a path tracked only after the gate —
  including one that already existed untracked at gate time - is not compared as a tracked path;
  before it is tracked it is the `untracked` map's business.
  `packages/workspace-state/tests/unit/tree-state.test.ts` pins both fields' sensitivities against a
  throwaway repository in the package's own unit tier (`pnpm -r test`, not `verify:workspace`).
  `pnpm board audit` compares a cited record's `treePaths` and `untracked` maps against the checkout
  (one `treeReport()`) and reports the first drifted path as
  `no longer matches the checkout at <path> … re-run the gate`; it never compares the coarse `tree`
  (which would red on `icons/`), and a record without either map — everything written before the
  field — is not a finding (an absent or malformed `untracked` is history, as an absent `treePaths`
  is). The comparison is admission-time, not historical: a `done/` ticket's record that was not
  pruned drifts on the next commit that touches any tracked path it names, or that tracks a path its
  `untracked` map names (the file leaves `git ls-files --others`, so the map no longer holds it),
  and the audit reports it with the `re-run the gate` wording written for an `owner-review` ticket —
  the board preflight then stays red until the record is pruned. `tmp/gate/owner/` is the non-ticket
  directory a direct run uses, from a `pnpm verify` (`GATE_TICKET` unset) or
  `pnpm gate verify --ticket owner`; an agent always passes its own id, and any other non-ticket id
  handed to `gate` is a probe directory. The owner prunes `tmp/gate/<id>/` for a `done/` ticket once
  it closes, so `pnpm board audit` reports `missing` only for an `owner-review` ticket's own record,
  where admission happens; a `done/` ticket's pruned record is history. `foreign ticket` still
  applies to any closing ticket. A probe directory (an id that is not a board ticket) stays until
  the owner deletes it.
- **The exit record carries no test counts.** `GateRecord` is
  `{ gate, ticket, exit, startedAt, finishedAt, durationMs, duration, head, tree, treePaths, untracked }`,
  owned with `gateDirectory`/`gateRecordPath`/`gateRecordFile` and the strict
  `readGateRecord`/`isGateRecord` by `tools/gate/src/gate-record.ts`; `gate.ts`'s `startGate` builds
  the opening record through the pure `initialGateRecord({ gate, ticket, startedAt, head, report })`
  from one `treeReport()` and closes it, `wait-for-gate.ts` keeps its own gate + ticket + exit
  narrowing, `scaffold-result.ts` reads through the strict reader, and `check-result` keeps a
  permissive object check (a malformed record is absent evidence there, not a throw). The runner's
  passed/failed totals are only the summary line in `tmp/gate/<id>/<gate>.log`, so a tool that
  quotes counts parses the log, never the JSON.
- **The gate's log names, parallel-log directory, duration format and RISK/REQ id grammar each have
  one owner (2026-12-07).** `tools/gate/src/gate-record.ts` owns `gateLogName(gate)` (`<gate>.log`),
  `taskLogName(taskName)` (the `:`→`-` mapping for `verify-parallel/<task>.log`),
  `parallelLogDirectory(ticket)` and `formatDuration(milliseconds)`, so the writers (`gate.ts`,
  `verify.ts`) and readers (`check-result`, `scaffold-result`) cannot desync when a `PHASES` task is
  renamed; `check-result/collect.ts`'s `LOG_TASKS` is a task-name list whose file names are derived,
  and a unit case ties each name to `PHASES` (RISK-tool-gate-17). `tools/gate/src/ids.ts` owns the
  `RISK`/`REQ` marker (`MARKER`) and the `isRequirementId`/`isRiskId` prefix tests, imported by
  `verify-risks.ts` and `check-result`'s parser/analyser, so a future id shape is one edit
  (`agent_memory/tests.md`).
- **The `verify summary` row has one producer and one parser.** `tools/gate/src/verify-summary.ts`'s
  `formatSummaryRow` is what `verify.ts` prints and `taskExitOf` parses; `check-result/collect.ts`
  imports the parser, and `tools/gate/tests/unit/check-result.test.ts` builds its `verify.log`
  fixture with the formatter plus a round-trip case (RISK-tool-gate-05), so a status-token or
  `FAILED` change reds rather than silently starving `taskExitOf`.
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
  never turned green (`tools/gate/tests/unit/scaffold-result.test.ts`, RISK-tool-gate-05).
- **`pnpm check-result <ticket-id> [--json]` is the read-only structural check of a Result
  (2026-12-06).** The entry at `tools/gate/src/check-result.ts` parses the arguments and calls
  `collectResult()` (`check-result/collect.ts`, which reads the ticket, its
  `tmp/gate/<id>/<gate>.exit.json` records, `git status`'s changed set, the two `verify-parallel`
  logs and the declared `RISK`/`REQ` ids), `parseResult()` (pure, `check-result/parse.ts`) and
  `analyseResult()` (pure, `check-result/analyse.ts`) which compares them. The drift baseline is
  each record's `treePaths` — never `git diff`/`HEAD` — so a drift in the ticket's write set
  (`## Work` edit targets ∪ `### Changed` claims ∪ Result `path:line` paths) is Blocking while a
  path outside it is reported; an added untracked file is judged by its mtime against the record's
  `startedAt`. A ticket path written after the record is named once, by the mtime `added-drift`
  branch — the same path's untracked-map drift is not also `ticket-drift` — while an unclaimed
  untracked path stays `reported`. A Result `path:line` is a reference, not a write: only `## Work`
  ∪ `### Changed` is the claim set an `unclaimed-change` or a docs-only mismatch is judged against.
  A `## Work` `path:line` citation or `<rev>:<path>` object read (`git show`/`git diff`/`HEAD`/a hex
  abbreviation, root or nested) is likewise a reference: `extractPathTokens` strips both spans
  before extracting paths, so a quoted read never becomes an unclaimed change. A bare file-name
  token that exactly names a changed/tracked candidate resolves to that root path first (so a root
  `RISKS.md`/`package.json` is not dropped among nested namesakes); only then does the
  unique-basename rule apply. `PATH_TOKEN`'s extension alternation is longest-first (`json` before
  `js`, `tsx` before `ts`), so a nested `apps/x/package.json` or `apps/x/tsconfig.json` reads as one
  whole path rather than truncating to `…/package.js`/`…/tsconfig.js` and blocking
  `claimed-unchanged` while dropping the Work claim. An explicit `none` answers only a ticket with
  no checklist items (or an item that is itself `none`); a real item needs `verified`/`subjective`,
  and a URL's `host:port` is not read as a `path:line`. It also blocks a missing or foreign record,
  a claimed-but-unchanged or unclaimed file, an unresolved citation, an undeclared id, an unanswered
  checklist item, a docs-only mismatch and a task log whose `verify summary` row in `verify.log`
  exited non-zero (a passing task may print). A scoped `test` record is closure evidence only when a
  green full `test` record proves the same `head`, its tree differs from the scoped record only on
  paths in the scoped `scope.changed`, and the recorded `scope` covers the current delta;
  `scopeFindings` (`tools/gate/src/check-result/scope.ts`) recomputes the selection with
  `selectTestScope` and `isFullTestBaseline`/`findFullTestBaseline`
  (`tools/gate/src/test-baseline.ts`) finds the baseline, blocking with a finding that names the
  full `pnpm gate test`. A record with no `scope` reads as full, but a present-but-malformed `scope`
  blocks rather than reading as full or throwing. The Developer runs it after writing the Result
  (`developer.md` step 8), the Code Reviewer first (`code-reviewer.md` step 0), and a Blocking
  finding is a stop; exit 1 on Blocking. It runs no gate, test or build and writes nothing
  (`tools/gate/tests/unit/check-result.test.ts`, RISK-tool-gate-05).
- **One gate at a time per checkout.** Every gate — `verify` and `test` — shares one lock at
  `tmp/gate/gate.lock`, because both build into the tree's single `dist/` and typecheck against the
  packages' shared `tsconfig.node.tsbuildinfo` with `composite: true` (`tools/gate/src/verify.ts`,
  `PHASES`; `gate` spawns both in the same cwd). The Playwright `webServer` in each suite's
  Playwright config launches the built `tools/build/dist/serve.js` (through `createServeCommand()`
  in `@repo/test-config`) with `reuseExistingServer`: the run that **spawned** the server kills it
  at teardown, and the run that **reused** it fails, reporting dozens of `ERR_CONNECTION_REFUSED` as
  if every test broke. The lock holds (ticket, pid, startedAt), published whole — written to a
  pid-unique staging file and linked into place — so no reader can see a half-written lock. A second
  live gate **exits 2 and writes no record**, naming the holder, instead of racing it. A lock whose
  pid is dead (killed run) or whose file is non-empty but unparseable is replaced rather than
  blocking the next gate; an empty lock is refused, never stolen
  (`tools/gate/tests/unit/gate-lock.test.ts` pins
  acquire/refuse/stale-recovery/empty-refusal/release, and a source-shape case pins that `runGate`
  takes the lock for both gate kinds). A hand-run `playwright test` takes no lock, so it must still
  not overlap a gate. A per-ticket record can certify a raced build unless the runs themselves are
  serialised. Parallelism is safe only when the partner never builds and never starts a server — it
  only reads, or runs a unit spec (an Analyzer, or a Reviewer reading a diff).
- **A `tools/build/dist/serve.js` listen failure is one stderr line, not a stack.** The handler
  names the requested port, the root and the error's code/message, sets exit code 1, and does not
  re-throw; a taken port is the realistic case. Both `webServer` blocks built by
  `createServeCommand()` pipe stderr and set `stdout: 'ignore'`
  (`packages/test-config/src/index.ts`), so a refusal printed with `console.log` would be invisible
  in `tmp/gate/<id>/test.log`.
- **Read the record after the process exits.** Two rounds quoted a previous run's `tree` because
  they sampled `tmp/gate/<id>/verify.exit.json` mid-run.
- **A gate's record is waited on, never slept through.** Start the gate in the background, then run
  `pnpm gate:wait <gate> --ticket <id>`, which watches `tmp/gate/<id>/` and exits the moment
  `<gate>.exit.json` lands — no sleep and no polling interval. It stops itself at 100 s and exits 3,
  below the shell's 120 s foreground default, so the same command is re-issued at once;
  `--timeout 0` removes the deadline. `clearGateRecord` in `tools/gate/src/gate.ts` removes the
  gate's previous record when a run starts, so a stale record is never accepted. The instruction is
  `.opencode/agents/developer.md` step 7; "Read the record after the process exits" still says what
  the record must show. `pnpm gate:tree` is the read-only companion beside `pnpm gate` and
  `pnpm gate:wait`: with no arguments it prints the current `tree`, the tracked and untracked counts
  and the unstaged `git diff` byte length, and with `--ticket <id>` it adds one block per artifact
  naming its tree, time, drift count and each tracked or untracked path the ticket's `verify`/`test`
  records and `tmp/review/<id>/verified.json` no longer match. The default output is summary-first
  and never prints the full `treePaths` map; `--verbose` appends the current
  `{ tree, treePaths, untracked }` maps, and `--json` prints only that object — the shape a reviewer
  pastes into the snapshot — with the two flags mutually exclusive. With `--ticket`, each drifted
  path is followed by an `attribution:` line naming `ticket-path`, `sibling-pre-record` or
  `sibling-post-record` against the artifact's own reference time (`startedAt`, falling back to
  `finishedAt`, for a record; `verdictTime` for the snapshot), with its mtime inline; a non-ticket
  path with no reference time reads `unknown`, and a missing path prints `mtime: absent` and no
  class. Its exit code separates the states: `0` clean or a `--ticket`-less report, `1` a drift
  finding (which outranks everything), `4` an artifact that exists but could not be read (which
  outranks an absent snapshot), `3` a first review with no snapshot yet and no drift, and `2` a
  usage error; the output format never changes the code, so `--json --ticket <id>` exits on the same
  mapping as the human report. An absent snapshot prints `no snapshot yet — first review`, distinct
  from a missing gate record's `absent`. With `--ticket`, a content block follows the three artifact
  blocks: `renderContentBlock` in `tools/gate/src/gate-tree-content.ts` prints `verify: exit <n>`
  and one `formatSummaryRow` line per `verify summary` task, a red task's `reason:` taken from its
  parallel log's first `path:line` line (so `firstFillTab` wins over the `Unused exports (1)`
  header; the matcher in `tools/gate/src/check-result/collect.ts` takes an optional directory path
  with a repo source/doc extension and a boundary, so both `packages/…/fills-panel.ts:26:10` and a
  bare `file.ts:12` read while a dotted host with a port like `example.com:3000` is not a reason),
  and `test: exit <n>` with the summed `passed:`/`failed:` totals from `test.log` plus a `failure:`
  line per `FAIL <title>`; an absent or unreadable record, log or totals block is stamped
  `absent`/`unreadable`/`not parsed`, never guessed, and the content never changes the exit code.
  `--json` still prints only `{ tree, treePaths, untracked }`. It writes nothing and takes no lock,
  and it is not a `GATES` name.
- **When a record's `tree` has drifted because a sibling wrote, adjudicate by file mtime:** the run
  as a whole still needs a matching `tree` to prove it, but a **particular file** can be adjudicated
  by comparing its mtime with the record's `startedAt`.
- **Test configs cannot live in `@repo/build-config`** (tsdown's config loader imports that package
  and breaks if the graph pulls `vitest/config`), and the `@repo/test-config` entry must be ONE
  self-contained file — vitest and Playwright load it with plain Node ESM, which cannot resolve an
  extensionless relative import, and subpath exports are unavailable under the one-entry-point rule.
  It exports three factories; **every project with a test tier that can depend on
  `@repo/test-config` uses one**: `defineUnitTestConfig({ setupFiles })` (pass `setupFiles: []`
  where there is no `tests/unit/setup.ts`),
  `defineBrowserTestConfig({ port, viewport?, crossEngineSpecs? })` for an app, and
  `defineComponentTestConfig({ port })` for a package's GUI tier (one engine, no baselines,
  `build:e2e` → `dist/e2e`). The three config packages that cannot (`eslint-config`, `test-config`
  itself and `typescript-config`) hand-write the same knobs to break the devDependency cycle
  (`monorepo.md`); a hand-written `defineConfig` anywhere else is a bug.
- **`pnpm run create builder <name> [--dry-run]`** renders every template, formats it with the
  repo's own Prettier (`resolveConfig` first — `format()` does not read `.prettierrc`), then refuses
  unresolved placeholders or unparsable `package.json` before writing anything. Never run Prettier
  over the `*.tmpl` source itself: `.tmpl` has no inferred parser, and forcing the Markdown parser
  reads a bare `__APP_NAME__` as emphasis and writes `**APP_NAME**`; the rendered tree is what
  `format:check` sees. The port is parsed from each app's `defineBrowserTestConfig({ port })`, and
  the landing card is inserted at the marker line's own indentation. `writeAgentMemory` emits its
  `agent_memory/<name>.md` through the same `resolveConfig` + `format` pair: `proseWrap: always`
  re-wraps its paragraphs, so neither a hand-wrapped literal nor one long line passes `format:check`
  on its own. A scaffold is expected to pass `typecheck`, `lint`, `test`, `format:check`,
  `verify:risks` and `build` unchanged — that is what the template is for, so prove it after
  touching it. `tests/RISKS.md.tmpl` ships one risk per generated requirement
  (`RISK-app-<name>-01..05`) plus the inherited shell risk `-06` naming `REQ-07`, and every
  generated test or docblock cites a risk id, so a requirement added to the template needs its risk
  in the same edit. `__DATE__` (substituted with the scaffold date) fills every `Verified` row, and
  `writeAgentMemory` tells the new builder which RISK each suite cites and which requirement its row
  names. **The one deliberate exception:** the card text it inserts is
  `TODO: one sentence describing this builder.`, and `verify-build` fails on that string (and on
  "scaffolded builder" / "describe it here"), so `verify:dist` stays red until a human writes the
  card. Shipping a placeholder sentence to the published landing page is the worse failure, and the
  scaffolder prints this reminder as the last line of its output. **How to prove it:** scaffold a
  throwaway app (`pnpm run create builder zz-probe`), run those gates on it, then delete
  `apps/zz-probe`, `agent_memory/zz-probe.md` and its card in `site/index.html`, and
  `pnpm install --lockfile-only`. Linting the rendered output inside the scaffolder is not an
  option: the typed rules need the app linked into the workspace (`pnpm install`), which the render
  step cannot do.
- **`pnpm dev`** = `build` plus `tsdown -w`: it runs the same `typecheck:config` + `typecheck:src`
  first, so watch mode cannot hide an error `pnpm build` would reject, then watches (root `pnpm dev`
  runs it in every app). A **pkg-buildcfg test (`RISK-pkg-buildcfg-04 dev is build, still watching`)
  pins `dev` to `build` + `" -w"`** for every app and the scaffold template — change one and the
  test fails. Watch covers `src/` only, so a chrome-sheet or shell edit needs a restart.
  **`pnpm serve:web`** serves one app's `dist/web` on 8080; **`pnpm serve`** serves the assembled
  site on 8080. Both resolve their root argument relative to the CWD — and
  `pnpm --filter <app> build` does NOT refresh the assembled `dist/<app>/`.
- **Windows tooling traps:** `Get-Content | Measure-Object -Line` **undercounts** — trust
  `(await readFile(f,'utf8')).split('\n').length`. PowerShell encodes bytes badly
  (`model-builders.md` §"Report only what the tooling can prove"), so read git output through
  `execFileSync(…, { encoding: 'utf8' })`; `String.replace` with a string replaces only the
  **first** match (use `replaceAll`); and a scratch `.mjs` left in the checkout is inside
  `lint:root` whether or not git ignores it, while `format:check` skips it because Prettier 3's
  default `ignorePath` includes `.gitignore`, whose `/tmp/` entry covers it, and `.prettierignore`
  names it too. For scratch outside `tmp/`, still run a probe and delete it in the same command.
- **Moving code between files:** capture the block to a file and move it verbatim. Imports must use
  paths relative to the _new_ location **and** exclude names the module declares itself — verify
  with `tsc`, not by eye.
- **The shell contract is typed and tested at three layers.** `ShellOptions.values` is
  `Record<ShellValueKey, string>` (`packages/build-config/src/tsdown.ts`), so an app's
  `tsdown.config.ts` cannot typo or omit a token — `tsc` fails. A `{{TOKEN}}` added to
  `packages/ui/src/app-shell.html` without a key fails
  `packages/build-config/tests/unit/shell-contract.test.ts`. And `renderShell` throws at build time
  if any placeholder survives. So a new token means three edits at once: the template,
  `SHELL_VALUE_KEYS`, and every app's `values`. `packages/build-config` has a vitest tier of its
  own; its REQ-04 (minification) is proven by `verify:dist`'s assertions that the copied CSS carries
  no comments or line breaks and the copied HTML no optional closing tags, and REQ-05 (the watch
  blind spot) is documentation. Both are named by `RISK-pkg-buildcfg-06` and `-07`'s `Requirements`
  rows: `-06` carries the ledger's `gate — pnpm verify:dist — "<what it rejects>"` `**Tests**`
  bullet, while `-07` is `untestable` (a watch session copies `src/` only, so a shared-sheet or
  template edit needs a restart) and its `**Tests**` section is empty
  (`packages/build-config/tests/RISKS.md`), not a `REQ` exemption or citation. Re-probe by copying
  the built `tools/build/dist/verify-build.js` to `tmp/<id>/tools/build/dist/` (its `root` is three
  directories above itself) and the assembled `dist/` to `tmp/<id>/dist/`; restoring
  `</body>`/`</html>` in one copied page, CSS left minified, reds only the optional-closing-tag
  clause in `verifyMinifiedAssets` (`tools/build/src/verify-build.ts:165`, 2026-12-11).
- **A scaffold's `styles.css` holds only canvas/editor rules.** The frame's ownership and the
  `shell-drift.test.ts` rule are `chrome-ui.md`'s "Shell frame is fully shared"; the template sheet
  keeps `.canvas-column` (stacking is per builder) and the canvas card.
- **The scaffold must be knip-clean.** Template files export exactly what the generated app's tests
  import: no `export` on helper interfaces, no re-export of `contrastRatio`/ `validateStyle`, and
  `tests/e2e/helpers.ts` only re-exports what its specs use (they import the rest straight from
  `@repo/e2e-support`). A new template export that nothing uses fails `pnpm deadcode`.
