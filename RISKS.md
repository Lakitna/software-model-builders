# Risks — app shell and workspace (`root`)

The shell's cross-app contract (`REQUIREMENTS.md`), the workspace conformance gates
(`tests/workspace`) and the assembled-site suite (`tests/site`). Shell behaviour whose test lives in
a package or an app (`theme`, `ui`, `styles`, `e2e-support`, `build-config`) is recorded in that
member's ledger; this file owns the workspace and site gates and does not restate those rows.

The workspace gates, the board scripts and the site suite have no declared `REQ` id in
`REQUIREMENTS.md`; those entries carry `—`. `ARCHITECTURE.md` §6 calls a claim with no requirement,
or a requirement with no test, debt.

Medium+ totals: 54 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk      | Tier   | Kind           | Status   |
| --------- | ------ | -------------- | -------- |
| `RISK-01` | medium | test-integrity | tested   |
| `RISK-02` | high   | test-integrity | tested   |
| `RISK-03` | high   | test-integrity | tested   |
| `RISK-04` | high   | test-integrity | tested   |
| `RISK-05` | high   | test-integrity | tested   |
| `RISK-06` | high   | test-integrity | tested   |
| `RISK-07` | high   | test-integrity | tested   |
| `RISK-08` | medium | test-integrity | tested   |
| `RISK-09` | high   | test-integrity | tested   |
| `RISK-10` | high   | test-integrity | tested   |
| `RISK-11` | high   | test-integrity | tested   |
| `RISK-12` | medium | test-integrity | tested   |
| `RISK-13` | medium | test-integrity | tested   |
| `RISK-14` | low    | test-integrity | low_risk |
| `RISK-15` | low    | test-integrity | low_risk |
| `RISK-16` | high   | model          | tested   |
| `RISK-17` | medium | test-integrity | tested   |
| `RISK-18` | high   | model          | tested   |
| `RISK-19` | high   | test-integrity | tested   |
| `RISK-20` | high   | test-integrity | tested   |
| `RISK-21` | high   | test-integrity | tested   |
| `RISK-22` | high   | model          | tested   |
| `RISK-23` | medium | test-integrity | tested   |
| `RISK-24` | high   | test-integrity | tested   |
| `RISK-25` | medium | test-integrity | tested   |
| `RISK-26` | medium | model          | tested   |
| `RISK-27` | medium | test-integrity | tested   |
| `RISK-28` | high   | model          | tested   |
| `RISK-29` | medium | test-integrity | tested   |
| `RISK-30` | medium | test-integrity | tested   |
| `RISK-31` | high   | test-integrity | tested   |
| `RISK-32` | high   | test-integrity | tested   |
| `RISK-33` | high   | test-integrity | tested   |
| `RISK-34` | high   | test-integrity | tested   |
| `RISK-35` | medium | test-integrity | tested   |
| `RISK-36` | medium | test-integrity | tested   |
| `RISK-37` | medium | test-integrity | tested   |
| `RISK-38` | medium | test-integrity | tested   |
| `RISK-39` | high   | test-integrity | tested   |
| `RISK-40` | medium | render         | tested   |
| `RISK-41` | medium | render         | tested   |
| `RISK-42` | medium | render         | tested   |
| `RISK-43` | medium | storage        | tested   |
| `RISK-44` | medium | storage        | tested   |
| `RISK-45` | medium | render         | tested   |
| `RISK-46` | medium | render         | tested   |
| `RISK-47` | medium | render         | tested   |
| `RISK-48` | low    | test-integrity | low_risk |
| `RISK-49` | high   | model          | tested   |
| `RISK-50` | medium | test-integrity | tested   |
| `RISK-51` | medium | test-integrity | tested   |
| `RISK-52` | medium | test-integrity | tested   |
| `RISK-53` | medium | model          | tested   |
| `RISK-54` | low    | model          | tested   |
| `RISK-55` | low    | model          | tested   |
| `RISK-56` | low    | model          | tested   |
| `RISK-57` | low    | model          | tested   |
| `RISK-58` | high   | test-integrity | tested   |
| `RISK-59` | low    | model          | tested   |
| `RISK-60` | medium | test-integrity | tested   |
| `RISK-61` | low    | test-integrity | low_risk |
| `RISK-62` | medium | test-integrity | tested   |
| `RISK-63` | medium | test-integrity | tested   |

### RISK-01 — A style × theme × engine loses its baseline

| Field        | Value                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                      |
| Failure      | A committed baseline PNG is deleted or renamed, or a style is added without its two theme × two engine captures, so one advertised look has no characterization baseline; nobody notices until a pixel regression ships uncompared. |
| Impact       | 3 (Moderate): the look ships unproven and a later render regression is invisible until someone looks; re-seeding the missing capture recovers the proof.                                                                            |
| Likelihood   | 2 (Unlikely): a baseline is deleted by hand or a registry grows without the matching captures; every shipped app has the full set today.                                                                                            |
| Tier         | medium                                                                                                                                                                                                                              |
| Requirements | `REQ-09`                                                                                                                                                                                                                            |
| Red if       | `apps/test-pyramid/tests/e2e/__screenshots__/firefox/visual.spec.ts/style-classic-dark.png` is missing and the matrix suite is green.                                                                                               |
| Mutation     | Delete that one committed baseline.                                                                                                                                                                                                 |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                              |

**Tests**

- unit — `tests/workspace/baselines.test.ts` — "test-pyramid has a baseline for every id × theme ×
  engine"

### RISK-02 — Two `test` gates race one checkout's server

| Field        | Value                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                          |
| Failure      | The `test` gate's lock is not taken, or a live owner is treated as stale, so a second `test` gate reuses the shared serve server the first run's build spawned (`tools/build/dist/serve.js`); the run that spawned it kills it at teardown and the second reports a burst of `net::ERR_CONNECTION_REFUSED` as test failures while both rebuild `dist/`. |
| Impact       | 4 (Major): a whole suite reads red for infrastructure and neither record is evidence; re-running alone after the first finishes recovers.                                                                                                                                                                                                               |
| Likelihood   | 3 (Possible): two agents on one checkout is the ordinary parallel workflow this repo documents, and the lock is the only guard.                                                                                                                                                                                                                         |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                       |
| Red if       | `acquireGateLock` on a path held by a live pid returns `{ acquired: true }`, or a release/stale path deletes a lock another pid still holds.                                                                                                                                                                                                            |
| Mutation     | Make `acquireGateLock` ignore `isAlive(owner.pid)` and take the stale branch every time.                                                                                                                                                                                                                                                                |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "refuses while this process holds the lock,
  naming the owner"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "never deletes a lock that belongs to another
  run"

### RISK-03 — A wait accepts a record from another run

| Field        | Value                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                             |
| Failure      | `waitForRecord` resolves on the first `tmp/gate/<ticket>/<gate>.exit.json` it can parse without checking the record's `ticket`, or `clearGateRecord` leaves the previous run's record, so an agent reads a finished run's exit as the one it just started. |
| Impact       | 4 (Major): the evidence names a run that did not happen on this tree; a red or green is attributed to the wrong code, and only noticing the timestamps recovers.                                                                                           |
| Likelihood   | 2 (Unlikely): needs a leftover record or a wait against a directory another ticket wrote.                                                                                                                                                                  |
| Tier         | high                                                                                                                                                                                                                                                       |
| Requirements | —                                                                                                                                                                                                                                                          |
| Red if       | A wait started for `alpha-ticket` resolves on a record whose `ticket` is `beta-ticket`, or a run's `clearGateRecord` leaves the previous `<gate>.exit.json`.                                                                                               |
| Mutation     | Delete the `value.ticket === ticket` clause from `isRecordFor` in `tools/gate/src/wait-for-gate.ts`, so `readRecord` accepts a record addressed to another ticket.                                                                                         |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                     |

**Tests**

- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "does not accept a record that belongs to
  another ticket"
- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "clearGateRecord removes a record left by
  an earlier run"

### RISK-04 — A source file over the 400-line budget ships

| Field        | Value                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                               |
| Failure      | The per-file comparison does not red a source file over 400 lines, so a file that crosses the budget passes the gate and the monolith returns one edit at a time.            |
| Impact       | 4 (Major): the size rule is the only thing keeping the editor split; a file that passes at 900 lines is not noticed until the next reader, and splitting it later is rework. |
| Likelihood   | 3 (Possible): every edit grows a file; the gate is the only thing that stops one crossing.                                                                                   |
| Tier         | high                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                            |
| Red if       | A `src/**/*.ts` file is 401 lines and the suite is green.                                                                                                                    |
| Mutation     | Append 401 lines to `packages/styles/src/core/fills.ts`.                                                                                                                     |
| Verified     | read, 2026-12-01                                                                                                                                                             |
| Status       | tested                                                                                                                                                                       |

**Tests**

- unit — `tests/workspace/file-size.test.ts` — "%s is within the 400-line source budget"

### RISK-05 — The closing-column review rule is unenforced by any test

| Field        | Value                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | `closingRefusal` (shared by `pnpm board move` and `pnpm board audit`) accepts a ticket body with no `## Dev lead review` heading (and, for `done`, neither `## Wontfix` nor `## Superseded`), so a ticket reaches `done/` or `owner-review` with nobody recorded as having checked it; the audit that exists to catch the writer's blind spot certifies the close. |
| Impact       | 4 (Major): an unreviewed change is admitted as done; the only repair is to reopen and review it by hand, and the board's evidence chain says it was checked.                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): the rule is correct today; the failure is a regression in `tools/board/src/model/policy.ts` or a closing column keyed on the wrong field.                                                                                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                               |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                  |
| Red if       | `--audit` exits 0 for a `done/` or `owner-review` ticket whose body carries no `## Dev lead review` (and no `## Wontfix` or `## Superseded` for done), or `move`/`new --status done` accepts one.                                                                                                                                                                  |
| Mutation     | Make `closingRefusal` return `undefined` (or `bodyHasHeading` return `true`) regardless of the body.                                                                                                                                                                                                                                                               |
| Verified     | read, 2026-12-02                                                                                                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `tests/workspace/kanban-audit.test.ts` — "fails a done ticket whose body has no review
  section, naming the ticket"
- unit — `tests/workspace/kanban-audit.test.ts` — "fails an owner-review ticket whose body has no
  review section, naming the ticket"
- unit — `tests/workspace/kanban-audit.test.ts` — "fails when the only review heading sits inside a
  fenced block"
- unit — `tests/workspace/kanban-write.test.ts` — "refuses a review ticket with no review section,
  leaving it in place"
- unit — `tests/workspace/kanban-write.test.ts` — "allows a Wontfix to move into done"
- unit — `tests/workspace/kanban-write.test.ts` — "refuses a Wontfix into owner-review, where only a
  review section admits"
- unit — `tests/workspace/kanban-write.test.ts` — "refuses a new ticket into done with no review
  section, writing nothing" (generated for done and owner-review)

### RISK-06 — Two `verify` runs share `dist/` and `.tsbuildinfo`

| Field        | Value                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                          |
| Failure      | `runGate` does not take the checkout lock for every gate, so two `verify` runs on one tree both run `build` and `verify:dist`; each writes the tree's single `dist/` and the packages' `tsconfig.node.tsbuildinfo`, and both can write `exit: 0` records that describe a build the other process wrote. |
| Impact       | 4 (Major): a green record certifies a raced build or a corrupted incremental file; the deployable artifact is the thing under review, and a clean re-run is the only recovery.                                                                                                                          |
| Likelihood   | 3 (Possible): the repo runs several agents on one checkout, and `build.md` says the runs must still be serialised; the lock is the only enforcement, and a conditional lock would skip `verify`.                                                                                                        |
| Tier         | high                                                                                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                                                                                       |
| Red if       | Two `verify` gates started together on one tree both write a record; the second is not refused (exit 2, no record) and its `build` window overlaps the first's.                                                                                                                                         |
| Mutation     | Keep `runGate`'s lock conditional on `gate === 'test'` — a `verify` run takes no lock.                                                                                                                                                                                                                  |
| Verified     | run, 2026-12-03                                                                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "locks every gate, not only test"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "acquires an absent lock and leaves nothing
  behind on release"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "refuses while this process holds the lock,
  naming the owner"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "replaces a stale lock from a killed run and
  reports it"

### RISK-07 — The size gate stops weighing app sources

| Field        | Value                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                 |
| Failure      | The size gate stops weighing app sources: the app half's filter or guard is lost, so the combined list is still non-empty through packages and every case passes while the 400-line rule covers no app source. |
| Impact       | 4 (Major): the editor split's only gate silently measures the wrong half; app files can grow unchecked and the failure is invisible in the gate's output.                                                      |
| Likelihood   | 2 (Unlikely): the app half is populated today; it takes a filter or discovery edit (a `.tsx`/`src` rename) to empty it.                                                                                        |
| Tier         | high                                                                                                                                                                                                           |
| Requirements | —                                                                                                                                                                                                              |
| Red if       | `SOURCE_FILES` contains no `apps/` path and the suite is green, or `nonEmpty` is not applied to the app half.                                                                                                  |
| Mutation     | Change the app half's filter from `.endsWith('.ts')` to a suffix no app file has (e.g. `.endsWith('.tsx')`).                                                                                                   |
| Verified     | read, 2026-12-07                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                         |

**Tests**

- unit — `tests/workspace/file-size.test.ts` — "the 400-line budget covers app, package and tool
  sources"

### RISK-08 — A commented-out shell suite satisfies the registration gate

| Field        | Value                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                    |
| Failure      | The shell-registration gate looks for the call's text, so a call that has been commented out still counts as registered; the app loses the one shared shell-frame suite and the gate stays green.                                 |
| Impact       | 3 (Moderate): that app's body reset, sticky header, title weight, control layout, hidden warning banner and dialog radius go unproven; a shell regression ships in one builder only, and re-enabling the call recovers the proof. |
| Likelihood   | 2 (Unlikely): needs a debug leftover or a refactor that comments the call rather than deleting it.                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                            |
| Requirements | —                                                                                                                                                                                                                                 |
| Red if       | An app's only `describeShellFrame(` occurrence is inside a comment and the gate is green.                                                                                                                                         |
| Mutation     | Comment out `describeShellFrame({ gotoApp });` in `apps/test-pyramid/tests/e2e/shell.spec.ts`.                                                                                                                                    |
| Verified     | read, 2026-12-02                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                            |

**Tests**

- unit — `tests/workspace/suites.test.ts` — "every builder registers the shared suites > %s
  registers the shared shell frame" (generated for each app)
- unit — `tests/workspace/suites.test.ts` — "every builder registers the shared suites > rejects a
  spec whose only shell registration is commented out"
- unit — `tests/workspace/helpers.test.ts` — "the shell registration reader reads an import and a
  call, not a comment > rejects a call that is only commented out"
- unit — `tests/workspace/helpers.test.ts` — "the shell registration reader reads an import and a
  call, not a comment > rejects a call that appears only inside a string literal"
- unit — `tests/workspace/helpers.test.ts` — "the shell registration reader reads an import and a
  call, not a comment > rejects a call with no import from the shared package"
- unit — `tests/workspace/helpers.test.ts` — "the shell registration reader reads an import and a
  call, not a comment > rejects a docblock mention of the call"

### RISK-09 — The baseline-drift pathspec reaches no baseline

| Field        | Value                                                                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                        |
| Failure      | The documented drift check is `git status --short -- "apps/*/tests/e2e/__screenshots__/**"`; a wildcarded pathspec that ends at the directory matches no tracked file, so a moved baseline prints nothing, exits 0, and reads as "no baseline moved" to the reviewer. |
| Impact       | 4 (Major): a reseeded or accidentally changed baseline escapes review; the visual suite then compares against a picture nobody approved, and the regression is hidden by its own baseline.                                                                            |
| Likelihood   | 2 (Unlikely): a doc/pathspec edit; the failure has already happened once and is recorded.                                                                                                                                                                             |
| Tier         | high                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-09`                                                                                                                                                                                                                                                              |
| Red if       | The drift check prints nothing for a moved baseline because the pathspec matches no tracked file; `git ls-files "<pathspec>"` lists zero baselines.                                                                                                                   |
| Mutation     | Drop the trailing `/**` from the pathspec in `agent_memory/tests.md` (to `apps/*/tests/e2e/__screenshots__`).                                                                                                                                                         |
| Verified     | probe (`git ls-files -- "apps/*/tests/e2e/__screenshots__"` → 0, red), 2026-12-02                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                |

**Tests**

- unit — `tests/workspace/baselines.test.ts` — "reads one pathspec from agent_memory/tests.md that
  ends in /* or /**"
- unit — `tests/workspace/baselines.test.ts` — "reaches every baseline the matrix reports"

### RISK-10 — A gate record's tree is never checked against the tree it claims

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                |
| Failure      | `tools/board/src/commands/audit.ts` checks a cited record's existence, `ticket` and discussed exit, but not its `tree`; a record taken before a source edit, or before a sibling write, is accepted as this ticket's evidence, and the `tree` field that exists to catch exactly that is never compared. The untracked `icons/` directory an outside process writes makes a raw hash drift for reasons unrelated to the code. |
| Impact       | 4 (Major): a ticket is admitted on a gate run that did not prove the delivered bytes; the record is the review's only evidence, and a clean re-run is the only recovery.                                                                                                                                                                                                                                                      |
| Likelihood   | 3 (Possible): gates run for minutes, siblings and the outside icon writer touch the tree, and a close can quote a record taken before the last edit.                                                                                                                                                                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Red if       | A closing ticket cites its own record whose `treePaths` map names a path whose content differs from the checkout and `--audit` exits 0 (or no reviewer-facing check reports the difference).                                                                                                                                                                                                                                  |
| Mutation     | `treePathDrift()` in `packages/workspace-state/src/tree-state.ts` returns `[]`, so `citationRefusals` in `tools/board/src/commands/audit.ts` ignores `record.treePaths`.                                                                                                                                                                                                                                                      |
| Verified     | probe (vitest tree-state + kanban-audit, `treePathDrift` returns `[]`, red), 2026-12-03                                                                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                        |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "moves for a content edit in an
  already-dirty tracked file, and back on revert" (`treePaths`)
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "does not move when an untracked
  file is created, edited or deleted" (`treePaths`)
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "does not move for a file
  matched by .gitignore" (`treePaths`)
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "records null for a tracked file
  deleted on disk"
- unit — `tests/workspace/kanban-audit.test.ts` — "passes when the cited record treePaths map
  matches the checkout"
- unit — `tests/workspace/kanban-audit.test.ts` — "fails when a tracked path drifted after the gate,
  naming the path and re-run"
- unit — `tests/workspace/kanban-audit.test.ts` — "fails when a path named in treePaths is missing
  from the checkout"
- unit — `tests/workspace/kanban-audit.test.ts` — "passes a matching map while an untracked file
  sits beside it"
- unit — `tests/workspace/kanban-audit.test.ts` — "passes a record without treePaths, because an
  older record is history"

### RISK-11 — A failed git call is recorded as a fingerprint

| Field        | Value                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                              |
| Failure      | `treeFingerprint()` uses `readGitExact`, which throws, and `main` turns that into exit 2 with no record. If the fingerprint were built with a swallowing reader (an empty string for a failed call), a checkout where git is missing or a `diff` fails would record a `tree` that never saw the content, and the gate would run and write a record over it. |
| Impact       | 4 (Major): the record certifies bytes it never read; a degraded environment is indistinguishable from a clean one, and the whole gate evidence is void.                                                                                                                                                                                                     |
| Likelihood   | 2 (Unlikely): needs a missing/failing git call; the code exists precisely for that case.                                                                                                                                                                                                                                                                    |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                        |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                           |
| Red if       | `treeFingerprint()` in a directory that is not a git repository (or with a failing git call) returns a hash instead of throwing.                                                                                                                                                                                                                            |
| Mutation     | Replace the four `readGitExact` reads in `treeFingerprint` with a swallowing reader.                                                                                                                                                                                                                                                                        |
| Verified     | probe (vitest tree-state, four readers → readGit, red), 2026-12-02                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "refuses a directory that is not
  a git repository instead of returning a hash"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "refuses when the unstaged diff
  fails"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "refuses when the staged diff
  fails"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "keeps the ls-files read on the
  throwing reader"

### RISK-12 — Ignored files are not pinned out of the fingerprint

| Field        | Value                                                                                                                                                                                                                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                    |
| Failure      | The untracked half of the fingerprint reads `git ls-files --others --exclude-standard`; if `--exclude-standard` were dropped, the gate's own `tmp/gate` logs (written after the fingerprint is taken) would enter the tree, so every record's `tree` would differ from the tree it was compared against, or the fingerprint would certify the gate's own scratch. |
| Impact       | 3 (Moderate): every gate record reads as drifted or as proving the scratch; re-running cannot produce a stable record until the flag is restored.                                                                                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): a one-flag edit in `treeFingerprint`.                                                                                                                                                                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                            |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                 |
| Red if       | Writing a file matched by `.gitignore` changes `treeFingerprint()`.                                                                                                                                                                                                                                                                                               |
| Mutation     | Remove `--exclude-standard` from the `ls-files --others` call.                                                                                                                                                                                                                                                                                                    |
| Verified     | probe (vitest tree-state, --exclude-standard dropped, red), 2026-12-02                                                                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "does not move for a file
  matched by .gitignore, before or after a content edit"

### RISK-13 — The site suite's builder list is hand-written

| Field        | Value                                                                                                                                                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | The site suite enumerates builders from a hand-written list instead of the assembled landing page, so a fourth builder can ship with a landing card and a site path while the suite never clicks its card, follows its back link, cold-loads its deep link, or checks its site-wide preferences; the suite is green because it does not know the builder exists. |
| Impact       | 3 (Moderate): a new builder's subpath navigation, back link, deep link or shared preference is unproven; the owner finds it broken on the site, and the fix is a spec edit plus the app change.                                                                                                                                                                  |
| Likelihood   | 3 (Possible): adding a builder is an ordinary scaffold (`pnpm run create builder`); a regression to a hand-written list is the exposure.                                                                                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                           |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                |
| Red if       | A builder present in `dist/` and on the landing page is not visited by any site-suite case (card, back link, deep link or preference) and the suite is green.                                                                                                                                                                                                    |
| Mutation     | Add a fourth app under `apps/` with a landing card and leave `CANVAS_SELECTOR` at three; the `builder coverage` case reds.                                                                                                                                                                                                                                       |
| Verified     | read, 2026-12-02                                                                                                                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                           |

**Tests**

- gui — `tests/site/site.spec.ts` — "every landing card has a canvas entry and every canvas entry a
  landing card"

### RISK-14 — `wait-for-gate` reports a pending wait as success

| Field        | Value                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                      |
| Failure      | `main()` maps `waitForRecord`'s `{ ready: false }` deadline to exit 3, but only the function is tested; a regression that returns 0 on the pending branch makes the agent read a missing record as a finished gate. |
| Impact       | 2 (Minor): the agent proceeds and finds no record, then re-runs; no work is lost.                                                                                                                                   |
| Likelihood   | 2 (Unlikely): a one-line return edit in `main`.                                                                                                                                                                     |
| Tier         | low                                                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                                                   |
| Red if       | `pnpm gate:wait verify --ticket <id> --timeout 1` in a directory with no record exits 0.                                                                                                                            |
| Mutation     | Return `0` from `main()` in the `result.ready === false` branch.                                                                                                                                                    |
| Verified     | read, 2026-12-01                                                                                                                                                                                                    |
| Status       | low_risk                                                                                                                                                                                                            |

**Tests**

### RISK-15 — A file at the stated line limit is counted one line over

| Field        | Value                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                           |
| Failure      | `lineCount()` returns `read(path).split('\n').length`, so a file with 400 content lines and a trailing newline counts as 401 and fails the 400-line budget (and a 120-line entry counts as 121); the gate's real limit is one line under the stated one. |
| Impact       | 2 (Minor): a compliant file is rejected at the boundary; deleting one line or splitting the module is an obvious workaround and no output is wrong.                                                                                                      |
| Likelihood   | 3 (Possible): the largest source file counts 392 lines by `lineCount` today, so a file reaching exactly the stated limit is a plausible growth path.                                                                                                     |
| Tier         | low                                                                                                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                                                                                                        |
| Red if       | A fixture with 400 content lines and a trailing newline is reported over the 400-line budget, or the entry case reports a 120-content-line `editor.ts` as 121.                                                                                           |
| Mutation     | Keep `lineCount` as `read(path).split('\n').length` while the budget is stated as 400; the off-by-one is the current shape.                                                                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                         |
| Status       | low_risk                                                                                                                                                                                                                                                 |

**Tests**

### RISK-16 — A duplicate-id repair deletes the wrong ticket

| Field        | Value                                                                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                      |
| Failure      | `normalize --apply` keeps one file per duplicated id and `rmSync`s the rest, choosing the keeper by folder match, then canonical name, then later `modified`; a wrong choice permanently deletes a ticket body, and `.devtool/` is gitignored so there is no git recovery. |
| Impact       | 5 (Severe): a ticket's body is gone with no repair path; the board is local state outside git.                                                                                                                                                                             |
| Likelihood   | 2 (Unlikely): needs two files sharing an id and the wrong keeper; the duplicate state is rare and the command is explicit.                                                                                                                                                 |
| Tier         | high                                                                                                                                                                                                                                                                       |
| Requirements | —                                                                                                                                                                                                                                                                          |
| Red if       | Two files share an id, the intended copy is the one `compareCandidates` ranks second, and `normalize --apply` deletes it (or the dry run plans to remove it).                                                                                                              |
| Mutation     | Invert the folder check in `compareCandidates` (`Number(check(left)) - Number(check(right))`) so a ticket in the wrong folder is kept.                                                                                                                                     |
| Verified     | probe (vitest kanban-write -t "active root copy", isInItsFolder forced false → red), 2026-12-03                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board normalize keeps the documented
  duplicate-id keeper > plans to remove the wrong-folder copy and leaves both bodies in place"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board normalize keeps the documented
  duplicate-id keeper > keeps the copy in the folder its status names and its body intact"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board normalize keeps the documented
  duplicate-id keeper > keeps the active root copy over a newer archived copy for an active ticket"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board normalize keeps the documented
  duplicate-id keeper > keeps the canonical name over its numbered sibling, even when the sibling is
  newer"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board normalize keeps the documented
  duplicate-id keeper > keeps the later modified copy when the folder and name rules tie"

### RISK-17 — A root text gate reads an agent scratch file it should ignore

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Failure      | The root `eslint.config.js` `ignores` loses `tmp/**`, `.prettierignore` loses its explicit `/tmp/` or names an unanchored `tmp/`, or either list loses the root `useful_tests.md`/`useful_risks.md` agent-scratch entries, so `eslint .` / `prettier --check .` reads a partner's live probe under `tmp/` or a hand-maintained root scratch document, or a nested `tmp` directory silently leaves the gate; the file is untracked and outside `treeFingerprint()`, so one agent's `verify` reddens on another agent's timing rather than its own tree. |
| Impact       | 3 (Moderate): a partner's probe or a root scratch document reddens `lint:root` or perturbs a `check-result` record for the whole checkout, and the ticket's verify record cannot be taken until the file is ignored or vanishes; re-running alone recovers once it is gone.                                                                                                                                                                                                                                                                            |
| Likelihood   | 3 (Possible): probes under `tmp/` are the documented pattern and the root `useful_*` scratch files are hand-maintained agent files; two agents on one checkout is the ordinary workflow, and the ignore lists are the only guard.                                                                                                                                                                                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Red if       | `ESLint.isPathIgnored('tmp/probe.mjs')` is false, `getFileInfo(tmp/probe.mjs, { ignorePath: ['.prettierignore'] }).ignored` is false, a nested `apps/test-pyramid/tmp/probe.mjs` is ignored by the explicit `.prettierignore`, `getFileInfo(useful_tests.md, { ignorePath: ['.prettierignore'] }).ignored` is false, or `git check-ignore --quiet useful_tests.md` throws; and the suite is green.                                                                                                                                                     |
| Mutation     | Remove `'tmp/**'` from the root `eslint.config.js` ignores, `/tmp/` from `.prettierignore`, or `/useful_tests.md` from `.gitignore` / `useful_tests.md` from `.prettierignore`; each reds its case.                                                                                                                                                                                                                                                                                                                                                    |
| Verified     | read, 2026-12-08                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tests/workspace/root-ignores.test.ts` — "the root ESLint config ignores a tmp/ path"
- unit — `tests/workspace/root-ignores.test.ts` — "the root Prettier config ignores a tmp/ path
  through .prettierignore"
- unit — `tests/workspace/root-ignores.test.ts` — "the root Prettier config ignores only the root
  tmp/, not a nested tmp/ path"
- unit — `tests/workspace/root-ignores.test.ts` — "the root text gates ignore hand-maintained agent
  scratch files > the root Prettier config ignores %s through .prettierignore" (generated for
  `useful_tests.md` and `useful_risks.md`)
- unit — `tests/workspace/root-ignores.test.ts` — "the root text gates ignore hand-maintained agent
  scratch files > git check-ignore treats %s as ignored, so check-result cannot list it" (generated
  for `useful_tests.md` and `useful_risks.md`)

### RISK-18 — Concurrent writers allocate the same `order` or undo a move

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | `new` and `place` read a column and then write it; without one lock held across both halves, two `new` filings allocate the same `order`, a `place` that waits on the lock writes a pre-wait ticket snapshot back over a concurrent `move`'s status change, and two concurrent `new` filings of the same title both pass the pre-lock clash check so the second `writeFileSync` overwrites the first's file. The board's queue then has duplicate keys or a silently reversed status, or one filing is lost. |
| Impact       | 4 (Major): the queue order decides which ticket is worked next, an undone status change raises no error, and a lost duplicate-title filing is invisible on the board and unrecoverable because `.devtool/` is untracked; recovery is a hand `place` pass, a re-run of the `move`, or re-filing the lost ticket from scratch.                                                                                                                                                                                 |
| Likelihood   | 3 (Possible): four reviewers filing concurrently on one board is the ordinary workflow, and `move` runs unlocked beside them.                                                                                                                                                                                                                                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Red if       | Two concurrent `new` filings carry the same `order`, a held `new` writes before its lock is released, a `place` that waited writes `backlog` over a `move` to `in-progress` made while it waited, or two concurrent same-title `new` filings both exit `0` and leave one file where one should exit non-zero naming the existing id.                                                                                                                                                                         |
| Mutation     | Remove `withBoardLock` from `createTicket`, hoist `createTicket`'s clash checks above `withBoardLock`, or hoist `find()` above `withBoardLock` in `placeTicket`; each reds its held-lock case.                                                                                                                                                                                                                                                                                                               |
| Verified     | probe (vitest kanban-write held-lock cases, mutation red then restored green, 2026-12-05)                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**Tests**

- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board new serialises order allocation
  through the board lock > waits for a held lock before writing a new ticket"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board new serialises order allocation
  through the board lock > waits for the same lock before renumbering a placed column"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board new serialises order allocation
  through the board lock > does not undo a move made while a place waits for the lock"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board new serialises order allocation
  through the board lock > releases the lock when a write inside it is refused"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board new serialises order allocation
  through the board lock > recovers a lock left by a dead process"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board new serialises order allocation
  through the board lock > gives two concurrent filings distinct ascending orders"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board new serialises order allocation
  through the board lock > refuses a concurrent duplicate title instead of overwriting the first"

### RISK-19 — `--stage done` lists archived history as the live done column

| Field        | Value                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                        |
| Failure      | `pnpm board list --stage done` filters on `status` alone, so every archived ticket, which also carries `status: done`, appears in the live done column; `--json` drops the `folder` field that would tell them apart. |
| Impact       | 4 (Major): an agent reads history as the queue and works a closed ticket; the archive is the owner's history, and the row does not look stale.                                                                        |
| Likelihood   | 3 (Possible): the board held 235 archived closes, and the filter is one line in `runList()`.                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                  |
| Requirements | —                                                                                                                                                                                                                     |
| Red if       | A fixture holding one `done/` and one `archived/` ticket, both `status: done`, lists both for `--stage done`, or `--stage done --json` returns the archived id.                                                       |
| Mutation     | Restore `const listed = tickets;` in `runList()` (`tools/board/src/commands/list.ts`) so the folder filter is skipped.                                                                                                |
| Verified     | read, 2026-12-05                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                |

**Tests**

- unit — `tests/workspace/kanban-listing.test.ts` — "--stage done lists only the done/ ticket"
- unit — `tests/workspace/kanban-listing.test.ts` — "--stage done --include-archive also lists the
  archived/ ticket"
- unit — `tests/workspace/kanban-listing.test.ts` — "the unfiltered listing skips archived/ unless
  --include-archive is passed"
- unit — `tests/workspace/kanban-listing.test.ts` — "--stage done --json omits the archived/ ticket"
- unit — `tests/workspace/kanban-listing.test.ts` — "--stage done excludes a root-level status: done
  file, with or without --include-archive"

### RISK-20 — The `verify:risks` gate stops enforcing the requirement-to-risk chain

| Field        | Value                                                                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                           |
| Failure      | `tools/gate/src/verify-risks.ts` reports no problems when a declared `REQ` has no risk, a test cites an undeclared `RISK`, a test cites a `REQ`, a member carries a stray ledger, or a tool carries no ledger (or only its requirements document), so the gate stays green while the chain it exists to check is broken. |
| Impact       | 4 (Major): the gate is the only proof that declared requirements map to risks and cited ids exist; a green gate certifies a ledger nobody can trust.                                                                                                                                                                     |
| Likelihood   | 2 (Unlikely): a regression in the gate's checks; the gate is correct today.                                                                                                                                                                                                                                              |
| Tier         | high                                                                                                                                                                                                                                                                                                                     |
| Requirements | —                                                                                                                                                                                                                                                                                                                        |
| Red if       | A fixture with a declared `REQ` no `Requirements` row names, an undeclared `RISK` citation, a test citing a `REQ`, a stray `<member>/RISKS.md`, or a missing or partial tool ledger passes `checkRequirements`.                                                                                                          |
| Mutation     | Return `[]` from `checkRequirements` so every failing fixture passes.                                                                                                                                                                                                                                                    |
| Verified     | probe (vitest verify-risks.test.ts -t "a tool with" against a `Return []` mutant, red), 2026-12-09                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                                   |

**Tests**

- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a declared REQ no Requirements row names
  fails"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "an undeclared RISK citation fails, naming
  the file and the id"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "an undeclared RISK cited in a `tests/site`
  spec fails, naming the file"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "an undeclared RISK cited in a
  `tests/workspace` spec fails, naming the file"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "an undeclared RISK cited in a
  `tools/<tool>/tests` spec fails, naming the file"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a tools citation of a RISK declared by the
  tool ledger passes"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a member with no ledger fails, naming both
  missing documents"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a tool with no ledger fails, naming both
  missing documents"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a tool with only a requirements document
  fails, naming the risks document"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a test citing a declared REQ fails, because
  tests cite risks"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a stray `<member>/REQUIREMENTS.md` fails"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a stray `<member>/RISKS.md` fails"

### RISK-21 — The `apps/` classifier misclassifies a workspace member

| Field        | Value                                                                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                    |
| Failure      | `appNames()` in `tests/workspace/helpers.ts` and its `packages/typescript-config` twin returns a stray directory as an app, or returns a member that lost `src/` instead of naming it, so every workspace and config gate measures the wrong set or crashes with a bare `ENOENT`. |
| Impact       | 4 (Major): the gates that read `apps/` are the conformance tier; a wrong set is silent, so the file-size, style-menu and suite gates assert the wrong tree.                                                                                                                       |
| Likelihood   | 2 (Unlikely): the classifier is small and pinned today.                                                                                                                                                                                                                           |
| Tier         | high                                                                                                                                                                                                                                                                              |
| Requirements | —                                                                                                                                                                                                                                                                                 |
| Red if       | A directory under `apps/` with no `package.json` is returned as an app, or a member with `package.json` and no `src/` is returned instead of throwing the named error.                                                                                                            |
| Mutation     | Drop the `package.json` membership check from `appNames` in `tests/workspace/helpers.ts` and in `packages/typescript-config/tests/unit/apps.ts`, so every directory is an app.                                                                                                    |
| Verified     | read, 2026-12-05                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `tests/workspace/helpers.test.ts` — "keeps the member with package.json and src, and skips
  a stray directory"
- unit — `tests/workspace/helpers.test.ts` — "names a member that has lost src instead of leaving it
  to a source walk"
- unit — `tests/workspace/helpers.test.ts` — "leaves the empty-set floor to report a root with no
  app at all"
- unit — `packages/typescript-config/tests/unit/apps.test.ts` — "keeps the member with package.json
  and src, and skips a stray directory"
- unit — `packages/typescript-config/tests/unit/apps.test.ts` — "leaves a root holding only a stray
  directory with no app at all"
- unit — `packages/typescript-config/tests/unit/apps.test.ts` — "names a member that has lost src
  instead of leaving it to a reader"

### RISK-22 — A merge places the umbrella and retires a member in two steps

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Failure      | `mergeTickets()` moves the umbrella or commits a member before every member, label, Preconditions and relocation-target check has passed, or runs the placement outside `withBoardLock`; a refused merge then leaves the umbrella moved or a member already in `done/`, and a half-merge dispatches both the umbrella and the retired copy next round with no rollback because `.devtool/` is untracked. A stray or duplicate `done/<member>.md` that `readAll()` hides makes `commit()` refuse after `renumberColumn()` has written when the target path is not checked first. |
| Impact       | 4 (Major): the board no longer reflects the merge the analyzer intended, and the duplicated work is hand-repaired; a member retired without the `## Superseded` heading would also fail the closing-column audit and keep the group split.                                                                                                                                                                                                                                                                                                                                      |
| Likelihood   | 2 (Unlikely): the validate-before-write order and the single lock are the only guards, and the command is explicit and new.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Red if       | A refused merge exits non-zero but changes a `.md` file (umbrella moved, or a member in `done/`), a successful merge leaves a member outside `done/` without the `## Superseded` heading and `superseded` label, or the umbrella's body or labels change; or `--audit` refuses a `done` ticket whose only close section is `## Superseded`.                                                                                                                                                                                                                                     |
| Mutation     | Return early from `assertMergeMember` (dropping the member status/size check) so a refused merge proceeds to its writes, or remove `bodyHasHeading(body, '## Superseded')` from the `done` branch of `hasClosingSection` in `tools/board/src/model/policy.ts`; the no-op refusal case or the Superseded audit case reds.                                                                                                                                                                                                                                                        |
| Verified     | probe (vitest kanban-write merge refusal and kanban-audit Superseded cases, mutation red then restored green, 2026-12-05)                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > merges a group into its umbrella, retiring every member"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > refuses a member sized m, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > refuses a missing umbrella, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > refuses an umbrella that is not size:m, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > refuses a member named in another ticket's Preconditions, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > refuses a duplicate member, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > refuses the umbrella listed as its own member, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > refuses a member whose done/ target already exists, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > merges when a member is named only inside a fenced Preconditions example"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > waits for a held lock before merging"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board audit accepts a Superseded close
  (RISK-22) > accepts a done ticket with a Superseded heading"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board audit accepts a Superseded close
  (RISK-22) > still refuses a done ticket with no review section at all"

### RISK-23 — The `verify:encoding` gate misses a corrupted text write

| Field        | Value                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                         |
| Failure      | `scanEncoding` in `tools/gate/src/verify-encoding.ts` stops redding a changed file that carries a U+FFFD replacement character or the cp1252 mojibake of an em dash, so a non-UTF-8 write ships and the corrupted text is read as if it were intended. |
| Impact       | 3 (Moderate): the corrupted line reaches review and later agents read it as ground truth; re-writing the file from a clean source recovers, but only if someone notices.                                                                               |
| Likelihood   | 2 (Unlikely): the scanner is small and pinned today; the failure is a regression in one of its two patterns.                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                                                                                      |
| Red if       | A changed text file carrying U+FFFD or the cp1252 mojibake of an em dash passes `verify:encoding`.                                                                                                                                                     |
| Mutation     | Drop the `REPLACEMENT` check from `scanEncoding`, so a U+FFFD file no longer reds.                                                                                                                                                                     |
| Verified     | read, 2026-12-05                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reds a file carrying U+FFFD, naming its
  line"
- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reds a cp1252 em dash, naming its line"
- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reports the first corrupted line, not a
  later one"

### RISK-24 — The `verify:baselines` gate accepts a moved baseline

| Field        | Value                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                          |
| Failure      | `evaluateBaselineDrift` in `tools/gate/src/verify-baseline-drift.ts` returns exit 0 for a moved baseline, or treats any value other than `GATE_BASELINE_RESEED=1` as a reseed, so an accidental pixel change passes the gate and ships. |
| Impact       | 4 (Major): a baseline that moved without intent becomes the new approved picture; the regression is hidden by its own baseline, and only re-capturing recovers it.                                                                      |
| Likelihood   | 2 (Unlikely): the decision is small and pinned both ways today.                                                                                                                                                                         |
| Tier         | high                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                       |
| Red if       | `git status --short -- "apps/*/tests/e2e/__screenshots__/**"` names a path and `verify:baselines` exits 0 without `GATE_BASELINE_RESEED=1`.                                                                                             |
| Mutation     | Return `exitCode: 0` unconditionally from `evaluateBaselineDrift`, so a moved baseline passes.                                                                                                                                          |
| Verified     | read, 2026-12-05                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "reds when a baseline moved"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "passes a moved baseline under
  GATE_BASELINE_RESEED=1"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "does not treat another value as
  the reseed signal"

### RISK-25 — The Result scaffold invents a pass or a count it cannot derive

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Failure      | `renderScaffold` in `tools/gate/src/scaffold-result.ts` reports a red record as `exit 0`, `parseTestTotals` reads the `Test Files` count as tests (or fabricates a zero when no summary line exists), `main` renders a scaffold for a missing gate record instead of printing `MISSING` and exiting 1, `main` drops a present record so the scaffold omits an `exit` it could have quoted, or `renderScaffold` fills a manual-checklist or `Recorded` answer - so the scaffold claims a green gate, a test total or a judgement it never saw. |
| Impact       | 3 (Moderate): the Developer and the reviewer trust the scaffold's mechanical half, so a fabricated green, count or section reaches review as evidence.                                                                                                                                                                                                                                                                                                                                                                                        |
| Likelihood   | 2 (Unlikely): the fields are pinned by one spec today.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Red if       | A red record renders as `exit 0`; the parsed test total includes the `Test Files` count or a fabricated `{ passed: 0, failed: 0 }` replaces `undefined`; a ticket with no records renders without two `MISSING` lines and exit 1; a verify-only ticket's present record is dropped so no `verify — exit ...` line renders; or the manual-checklist or `Recorded` section is non-empty.                                                                                                                                                        |
| Mutation     | Emit `exit 0` for `record.exit` in `renderScaffold`, so the red-record case renders green; alternatively return a zero total from `parseTestTotals` for an empty log, return 0 from `main` on a missing record, drop the present records (`const records = []`) from `main` so a verify-only ticket renders no `verify — exit` line, or pre-fill the checklist or `Recorded`.                                                                                                                                                                 |
| Verified     | read, 2026-12-05                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

**Tests**

- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "quotes a green record exit, tree,
  duration, path and test totals"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "quotes a red record non-zero exit
  instead of turning it green"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "leaves the manual checklist and recorded
  sections empty for the Developer"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "sums every suite summary line and
  ignores the Test Files count"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "returns undefined when no summary line
  can be read"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "names each missing gate with its record
  path"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "prints both MISSING lines and exits 1
  for a ticket with no records"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "renders the present record and names the
  missing one"

### RISK-26 — The `--cites` report misses a citing ticket or lists archived history

| Field        | Value                                                                                                                                                                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                          |
| Failure      | `citedTickets` in `tools/board/src/commands/cites.ts` matches a needle case-sensitively, scans something other than `ticket.body`, or `runCites` fails to skip `archived/` by default, so the Code Reviewer's downstream sweep (reviewer step 8) omits a ticket that clearly cites the file or symbol, or presents an archived ticket as live. |
| Impact       | 3 (Moderate): a downstream ticket that must change with the one under review is not seen, so it lands stale and is only caught when someone reads the board by hand.                                                                                                                                                                           |
| Likelihood   | 2 (Unlikely): the scan is a small substring test pinned by the listing suite today.                                                                                                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                                                                                                                                                              |
| Red if       | A ticket whose body names `foo.ts:12` is not listed by `--cites foo.ts`, a symbol-only citation is not found by its symbol, a `done/` ticket is missed, an `archived/` ticket is listed without `--include-archive`, a no-match needle exits non-zero, or `--json` omits the matching rows.                                                    |
| Mutation     | Compare the needle case-sensitively (drop `.toLowerCase()` from `citedTickets` in `tools/board/src/commands/cites.ts`), or include `archived/` by default, so a case reds.                                                                                                                                                                     |
| Verified     | probe (vitest `kanban-listing.test.ts` `--cites` cases, mutation `--cites` unknown-option red then restored green, 2026-12-05)                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                                                                                         |

**Tests**

- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > finds a ticket
  citing foo.ts:12 by the filename fragment --cites foo.ts (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > finds a ticket by
  a symbol-only citation (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > finds a done/
  ticket (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > hides an archived/
  ticket by default and shows it with --include-archive (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > prints the empty
  result and exits 0 for a needle with no match (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > emits the matching
  rows as a JSON array (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > refuses a listing
  filter or --audit in the same shape as the own-report reports (RISK-26)"

### RISK-27 — The checklist lint certifies an item that proves nothing

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | `lintChecklists` in `tools/board/src/commands/lint/checklist.ts` accepts a bare `## Manual checklist` item with no backticked artifact and no `subjective` tag, or accepts a `subjective` item without its backticked artifact or a `wrong`/`fails` falsifier, so `--lint-checklist` certifies the exact item the reviewer's step 10 must reject. It may also red an explicit empty checklist or a history ticket. |
| Impact       | 3 (Moderate): the Code Reviewer trusts the report as the mechanical half of admission, so a checklist with nothing proving it reaches review as green; the reviewer re-derives the three questions by hand and may miss the bare item.                                                                                                                                                                             |
| Likelihood   | 2 (Unlikely): the three literal rules are small, and the report is a regression target rather than a hand-run habit today.                                                                                                                                                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                             |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Red if       | A `to-plan`, `todo`, `review` or `owner-review` ticket with a bare checklist item, or a `subjective` item without a backticked artifact or a `wrong`/`fails` falsifier, makes `--lint-checklist` exit 0; or the report flags an explicit empty checklist or a `done/`/`to-analyze` ticket.                                                                                                                         |
| Mutation     | Return `[]` from `lintChecklists`, so every checklist passes; the bare-item, subjective and backtick-marker cases red. The empty and history cases stay green by design.                                                                                                                                                                                                                                           |
| Verified     | probe (vitest kanban-audit `--lint-checklist` 12 cases, `return []` mutation red then restored green, 2026-12-05)                                                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > passes an
  item that names a proving test with a backticked artifact (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > fails a
  bare item with no artifact or subjective tag, naming the ticket and item (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > fails a
  subjective item with no backticked artifact (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > passes a
  subjective item with an artifact and a falsifier (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > fails a
  subjective item with an artifact but no falsifier (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > passes an
  explicit empty checklist, blank or `none` (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > ignores a
  done/ or to-analyze ticket (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > ignores a
  done/ ticket whose stale status is review (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > fails an
  item whose falsifier marker sits inside a backticked artifact (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > passes an
  item whose subjective tag sits inside a backticked artifact (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > does not
  join a paragraph after a blank line into the last item (RISK-27)"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) > exits 1 on
  a --json finding and 0 with [] when clean (RISK-27)"

### RISK-28 — A merge accepts a non-mergeable member or races the Developer's pick

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Failure      | `isMergeCandidate` in `tools/board/src/commands/merge-candidates.ts` reports a ticket outside the live `to-plan`/`todo` columns (an `in-progress`, `review` or `done` member), so Planning is handed a group it must not merge; or `assertMergeMember` in `tools/board/src/commands/write/merge.ts` accepts a member whose status is not `to-plan`/`todo` and retires it. A `todo` member that is the head of the column is safe to merge because the Planner runs before the Developer is dispatched, so the head is unclaimed; the `in-progress`/`review` exclusion is the remaining race guard, and a member the Developer already holds must still be refused. |
| Impact       | 4 (Major): retiring a member the Developer already holds pulls work out mid-flight; a reported non-mergeable member sends a live ticket into a merge it cannot survive.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): the two-column predicate is a small status check and the `in-progress`/`review` refusal only catches a claimed member, so this needs a status outside the two columns or a member the Developer already picked.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Red if       | `--merge-candidates` fails to list a `todo` pair or a `to-plan` + `todo` pair, or lists an `in-progress` pair; or `merge` retires a member whose status is `in-progress` or `review`; or a `todo` member, head or not, is refused.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Mutation     | Narrow `isMergeCandidate` to `to-plan` so the `todo` and `to-plan` + `todo` pairs are no longer reported, or widen it to every status so the `in-progress` pair is reported; narrow `assertMergeMember` to `to-plan` so the `todo` merge is refused, or return early from it so an `in-progress`/`review` member is retired.                                                                                                                                                                                                                                                                                                                                       |
| Verified     | probe (vitest kanban-write status and head-merge cases and kanban-listing merge-candidate cases, mutation red then restored green, 2026-12-06)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > refuses a member that is in-progress, writing nothing (RISK-28)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > refuses a member that is in review, writing nothing (RISK-28)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > merges a todo member that is not the head, retiring it (RISK-28)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-22) > merges a todo member that is the head of todo, retiring it (RISK-28)"
- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board merge-candidates (RISK-28) > groups
  two sub-m todo tickets that share an area (RISK-28)"
- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board merge-candidates (RISK-28) > groups
  a to-plan ticket with a todo ticket that share an area (RISK-28)"
- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board merge-candidates (RISK-28) > does
  not report an in-progress pair (RISK-28)"

### RISK-29 — The visual-baseline matrix drifts from the apps and pictures it governs

| Field        | Value                                                                                                                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                  |
| Failure      | `EXPECTED` omits an app that owns `tests/e2e/visual.spec.ts`, so the gate requires no baselines for its looks, or an app's `__screenshots__` holds a `style-*.png` the matrix does not name, so the gate neither covers that app nor governs the stray picture. |
| Impact       | 3 (Moderate): an app's whole matrix or an orphan baseline escapes the only always-run baseline check; the owner finds it when a look ships unpinned, and adding the app (or deleting the picture) recovers.                                                     |
| Likelihood   | 2 (Unlikely): the matrix is named app by app on purpose, and a stray PNG takes a manual rename or a deleted style; both are edge edits.                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                          |
| Requirements | —                                                                                                                                                                                                                                                               |
| Red if       | An app under `apps/` that owns `tests/e2e/visual.spec.ts` is absent from `EXPECTED`, or a `style-*.png` under an app's `__screenshots__` is not one the matrix requires, and the suite is green.                                                                |
| Mutation     | Drop an app from `EXPECTED` (the coverage case reds), or add `style-orphan-light.png` beside a real baseline (the outside-matrix case reds).                                                                                                                    |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                          |

**Tests**

- unit — `tests/workspace/baselines.test.ts` — "covers every app that ships a visual spec"
- unit — `tests/workspace/baselines.test.ts` — "${app} has no style baseline outside the matrix"

### RISK-30 — The 120-line entry budget stops weighing or enforcing the shipped entries

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                |
| Failure      | `ENTRY_APPS` stops equalling the shipped builders or `ENTRY_BUDGET` stops being applied, so the 120-line `editor.ts` budget weighs no shipped entry (or an unshipped one) and an over-budget entry passes.    |
| Impact       | 3 (Moderate): the editor split's tighter budget silently covers nothing; an entry grows past 120 lines and the gate stays green until a reader notices, at which point splitting it is rework.                |
| Likelihood   | 2 (Unlikely): the entry set is derived from a manifest import and the comparison is one line; both are pinned today.                                                                                          |
| Tier         | medium                                                                                                                                                                                                        |
| Requirements | —                                                                                                                                                                                                             |
| Red if       | `ENTRY_APPS` names no shipped builder or differs from `SHIPPED_APPS`, or an `apps/<app>/src/editor.ts` over 120 lines passes the budget.                                                                      |
| Mutation     | Remove `from './editor'` from one app's `src/builder.ts` (an app stops importing its entry, drops out of `ENTRY_APPS`, and reds `toEqual(SHIPPED_APPS)`), or set `ENTRY_BUDGET` to 1 (the per-app case reds). |
| Verified     | read, 2026-12-06                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                        |

**Tests**

- unit — `tests/workspace/file-size.test.ts` — "the entry budget measures every shipped builder, and
  nothing else"
- unit — `tests/workspace/file-size.test.ts` — "%s/src/editor.ts is within the 120-line entry
  budget"

### RISK-31 — The tree fingerprints stop witnessing the working tree

| Field        | Value                                                                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                           |
| Failure      | `treeFingerprint()` or `treePaths()` stops moving for a tracked content edit, an untracked create/edit/delete, a non-ASCII path or a stage change, or returns a different value on two reads of an untouched tree, so a record's tree cannot witness the tree it proved (or every record reads drifted). |
| Impact       | 4 (Major): the record is the review's only evidence; a hash that does not move certifies a tree it never read, and a hash that moves between two reads makes every record unusable until the gate is fixed.                                                                                              |
| Likelihood   | 2 (Unlikely): the reads are small and pinned today; a regression takes a reader or path swap.                                                                                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                                                                     |
| Requirements | —                                                                                                                                                                                                                                                                                                        |
| Red if       | `treeFingerprint()` does not move for a tracked content edit, an untracked create/edit/delete, a quoted-path edit or a stage change, or either fingerprint returns a different value on two reads of an untouched tree.                                                                                  |
| Mutation     | Build `treeFingerprint` from `git diff --cached` alone (drop the working-tree status and the untracked `ls-files` read), so the content-edit, untracked and quoted-path cases red; or mix a per-call value into either digest, so a self-comparison reds.                                                |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                   |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "matches itself while the tree
  is untouched" (`treeFingerprint`)
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "moves for a content edit in an
  already-dirty tracked file, and back on revert" (`treeFingerprint`)
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "moves for an untracked file,
  its content edit and its deletion"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "reads a path git would quote"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "moves when the staged/unstaged
  split changes"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "matches itself while the tree
  is untouched" (`treePaths`)

### RISK-32 — The per-path digest the audit reads drifts from the gate's writer

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                            |
| Failure      | `treePaths()` changes its digest's algorithm or width, or the audit parses it differently, so the record the gate produced no longer matches the audit's recomputation and every record reads as drifted. |
| Impact       | 4 (Major): a ticket cannot close on its own gate's record and a clean re-run does not help while the two halves disagree; the reviewer has to reconcile them by hand.                                     |
| Likelihood   | 2 (Unlikely): the width and algorithm are pinned on one side and reimplemented on the other; a change is a deliberate edit.                                                                               |
| Tier         | high                                                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                                                         |
| Red if       | `treePaths()` no longer yields a 12-character lowercase-hex sha256 of the working-tree bytes, or `--audit` refuses a record whose `treePaths` the gate itself produced.                                   |
| Mutation     | Change `treePaths`'s digest to `sha256(...).slice(0, 10)` (or md5), so the format case reds and `--audit` refuses the gate's own record.                                                                  |
| Verified     | read, 2026-12-06                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                    |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "stores sha256 of the
  working-tree bytes as 12 lowercase hex characters"
- unit — `tests/workspace/kanban-audit.test.ts` — "accepts a record whose treePaths the gate itself
  produced"

### RISK-33 — The gate lock steals a fresh empty lock or wedges on an unreadable one

| Field        | Value                                                                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                               |
| Failure      | `acquireGateLock` steals a freshly created, still-empty lock as stale (letting a second gate run on the same checkout), or treats an unreadable lock as a live owner so no gate can start until the file is removed by hand. |
| Impact       | 4 (Major): a stolen lock lets two gates share one `dist/` and write records over each other's build; a wedged lock blocks every gate until someone removes the file.                                                         |
| Likelihood   | 2 (Unlikely): the empty and unreadable shapes are edge states of the publication path, not the ordinary acquire.                                                                                                             |
| Tier         | high                                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                                            |
| Red if       | `acquireGateLock` on a freshly created empty lock returns `{ acquired: true }`, or on a non-lock file returns not-acquired so no gate can start.                                                                             |
| Mutation     | In `acquireGateLock`, treat an empty file as absent (`undefined` → the stale branch), so the empty-lock case reds, or return `{ acquired: false }` on a parse failure, so the unreadable-lock case reds.                     |
| Verified     | read, 2026-12-06                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                       |

**Tests**

- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "refuses to steal a freshly created,
  still-empty lock"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "treats an unreadable lock as stale rather than
  wedging the next gate"

### RISK-34 — The audit admits a foreign, missing or undiscussed gate record

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                  |
| Failure      | `--audit`'s gate-record citation check in `tools/board/src/commands/audit.ts` accepts a record whose `ticket` field names another board id (or a citation of another ticket), accepts an owner-review ticket with no own record or a non-record, or accepts an undiscussed non-zero exit; it may also wrongly refuse a done ticket's pruned record or flag an elided/probe citation as missing. |
| Impact       | 4 (Major): an unreviewed or unproven close is admitted on evidence that belonged to another run, or a legitimate close is blocked; the record is the review's only evidence.                                                                                                                                                                                                                    |
| Likelihood   | 2 (Unlikely): the checks are small and pinned today; a regression takes an edit to the citation walk.                                                                                                                                                                                                                                                                                           |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                            |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                               |
| Red if       | `--audit` exits 0 for a citation of another board ticket, an own-directory record naming another ticket, an owner-review ticket with no own record or a non-record, or an undiscussed non-zero own record; or it refuses a done ticket's pruned record or an elided/probe citation.                                                                                                             |
| Mutation     | Return `[]` from the citation check in `citationRefusals` in `tools/board/src/commands/audit.ts` so every negative case passes, or fail an absent own record for a `done/` ticket so the pruned case reds.                                                                                                                                                                                      |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `tests/workspace/kanban-audit.test.ts` — "passes when the Result cites its own existing
  record"
- unit — `tests/workspace/kanban-audit.test.ts` — "fails when the Result cites another board ticket,
  naming both ids"
- unit — `tests/workspace/kanban-audit.test.ts` — "fails when an own-directory record's ticket field
  names another board id"
- unit — `tests/workspace/kanban-audit.test.ts` — "fails with `missing` when an owner-review
  ticket's own record does not exist"
- unit — `tests/workspace/kanban-audit.test.ts` — "passes when a done ticket's own record has been
  pruned"
- unit — `tests/workspace/kanban-audit.test.ts` — "ignores an elided citation and a probe directory"
- unit — `tests/workspace/kanban-audit.test.ts` — "fails with `missing` when an owner-review own
  record parses but is not a record"
- unit — `tests/workspace/kanban-audit.test.ts` — "fails when a non-zero own record is not
  discussed, and passes when it is"

### RISK-35 — The board reader treats a stray note as a ticket or overwrites one

| Field        | Value                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                        |
| Failure      | `readAll` in `tools/board/src/board/write.ts` reads a `.md` with no frontmatter (a stray note) or with frontmatter but no `id` as a ticket, so a board command throws or counts it, or `new` in `tools/board/src/commands/write/new.ts` writes over a frontmatter-less file already occupying the canonical path instead of refusing. |
| Impact       | 3 (Moderate): a note left beside the board breaks every command, or a file is silently overwritten; `.devtool/` is untracked, so a lost note has no git recovery.                                                                                                                                                                     |
| Likelihood   | 2 (Unlikely): a stray note or a poisoned canonical path takes a hand edit in the features tree.                                                                                                                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                |
| Requirements | —                                                                                                                                                                                                                                                                                                                                     |
| Red if       | A `.md` with no frontmatter or no `id` field is read as a ticket (a command throws or the count is wrong), or `new` overwrites a frontmatter-less file at its canonical path instead of refusing with `already exists`.                                                                                                               |
| Mutation     | Drop the frontmatter/`id` guard from `readAll` in `tools/board/src/board/write.ts` so the stray-note cases throw, or drop the canonical-path existence check from `createTicket` in `tools/board/src/commands/write/new.ts` so it overwrites the note.                                                                                |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `tests/workspace/kanban-write.test.ts` — "writes a new ticket while a stray note sits in
  the features tree"
- unit — `tests/workspace/kanban-write.test.ts` — "moves an existing ticket while a stray note sits
  in the features tree"
- unit — `tests/workspace/kanban-write.test.ts` — "still skips a file with frontmatter but no id
  field"
- unit — `tests/workspace/kanban-write.test.ts` — "still refuses a new ticket whose canonical path a
  frontmatter-less file occupies"

### RISK-36 — A move stamps or clears `completedAt` by the wrong previous status

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | `moveTicket` in `tools/board/src/commands/write/move.ts` reads the folder (`path.basename(path.dirname(ticket.filePath)) === DONE`) instead of the previous `status` for `wasDone`, so a done ticket relocated inside `done` (e.g. from `archived/`) loses its stamp, a move into `done` from another status is not stamped, or a move out of `done` keeps the old stamp. |
| Impact       | 3 (Moderate): the board's completion record is wrong and `done` history misleads; a hand edit recovers, but the wrong value is silent and `.devtool/` is untracked.                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): the `status` read is a small branch and the four cases pin it; a regression takes a folder check.                                                                                                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                         |
| Red if       | A `move` clears a done ticket's `completedAt` on a relocation inside `done`, does not stamp on entry to `done` from another status, or keeps the stamp on a move out of `done`.                                                                                                                                                                                           |
| Mutation     | Read `path.basename(path.dirname(ticket.filePath)) === DONE` instead of the previous `status` for `wasDone` in `moveTicket` (`tools/board/src/commands/write/move.ts`) (the archived-relocation and archived-leaves cases red), or drop the `completedAt` stamp on entry to `done` (the review-stamp case reds).                                                          |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `tests/workspace/kanban-write.test.ts` — "keeps the stamp on a done ticket relocated inside
  done from archived/"
- unit — `tests/workspace/kanban-write.test.ts` — "stamps a review ticket that moves into done"
- unit — `tests/workspace/kanban-write.test.ts` — "clears the stamp when a done ticket leaves done"
- unit — `tests/workspace/kanban-write.test.ts` — "clears the stamp when a done ticket in archived/
  leaves done"

### RISK-37 — The style-registry gates stop reading an app's real registry

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Failure      | The style-menu gate's registry reader or the suite-registration gate stops reading an app's real registry, so an app ships a missing style file, a reordered or extra menu id, or a visual-spec registration covering fewer (or more) ids than its registry and the workspace suite stays green.                                                                                                                                               |
| Impact       | 3 (Moderate): a builder's menu or its visual matrix ships divergent from the shared `STYLE_MENU`; the look is wrong or unproven and the gate that should catch it measures a stale or subset shape.                                                                                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): the readers are small scanners pinned on both sides; a regression takes a slice or argument edit.                                                                                                                                                                                                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Red if       | A shipped app is missing `src/styles/<id>.ts` for a `STYLE_MENU` id, its `BY_ID` order differs from `STYLE_MENU`, an app declares a non-menu or out-of-order id, an app with a `visual.spec.ts` does not call `describeStyleBaselines(`, or a registration's `styles:` covers fewer/more ids than the app's registry — and the suite is green; or `visualStyleIds` resolves an unreadable `styles:` argument instead of returning `undefined`. |
| Mutation     | Delete `apps/test-pyramid/src/styles/classic.ts` (the style-file case reds), drop an id from `apps/test-pyramid/src/styles/index.ts`'s `BY_ID` (the order case reds), replace the visual spec's `styles: STYLES` with a literal subset (the registration case reds), or return `[]` from `visualStyleIds` for an unreadable argument (the fixture case reds).                                                                                  |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                         |

**Tests**

- unit — `tests/workspace/style-menu.test.ts` — "%s ships a style file for every id"
- unit — `tests/workspace/style-menu.test.ts` — "%s registers every id in the house order, with no
  extras"
- unit — `tests/workspace/style-menu.test.ts` — "%s declares only menu styles, in house order"
- unit — `tests/workspace/suites.test.ts` — "%s feeds its visual spec from the shared style loop"
- unit — `tests/workspace/suites.test.ts` — "%s proves every style its own registry ships"
- unit — `tests/workspace/helpers.test.ts` — "%s resolves as its shape allows"

### RISK-38 — The gate wait never settles on a written record or outlives its deadline

| Field        | Value                                                                                                                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                 |
| Failure      | `waitForRecord` does not resolve when the record lands, rejects a valid record already on disk, or never settles at its deadline; or `DEFAULT_TIMEOUT_SECONDS` is not under the shell tool's foreground limit, so the wait hangs, times out spuriously, or is killed before the gate finishes. |
| Impact       | 3 (Moderate): the agent's wait returns not-ready for a finished gate (a re-issue recovers) or hangs until the tool kills it; the record is still on disk, so no work is lost.                                                                                                                  |
| Likelihood   | 2 (Unlikely): the wait is small and pinned today; a regression takes a poll or return edit.                                                                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                                                                                                              |
| Red if       | A wait started before the record lands does not resolve with it, a valid record already on disk is not accepted, a wait with no record does not settle `{ ready: false }` at its deadline, or `DEFAULT_TIMEOUT_SECONDS` is 120 or more.                                                        |
| Mutation     | Make `waitForRecord` return `{ ready: false }` without polling (the written-record and on-disk cases red), or set `DEFAULT_TIMEOUT_SECONDS` to 300 (the limit case reds).                                                                                                                      |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                                         |

**Tests**

- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "resolves with the record when it is
  written after the wait starts"
- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "accepts a valid record already on disk, as
  the re-issued wait sees it"
- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "settles not ready at the deadline when no
  record is written"
- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "the default deadline stays under the shell
  tool foreground limit"

### RISK-39 — `nonEmpty` lets a gate pass with zero cases

| Field        | Value                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                         |
| Failure      | `nonEmpty` returns its input unchanged instead of throwing on an empty collection (or throws without naming the collection), so a gate built with `it.each(nonEmpty(...))` registers zero cases and passes vacuously, or the failure names no subject. |
| Impact       | 4 (Major): a whole workspace gate silently measures nothing; the emptiness that should red the gate is invisible, and the gap is only found by reading the spec.                                                                                       |
| Likelihood   | 2 (Unlikely): the helper is three lines and pinned on both paths today.                                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                                                      |
| Red if       | `nonEmpty` returns `[]` for an empty input instead of throwing, drops or reorders a non-empty input, or throws without naming the collection it was given.                                                                                             |
| Mutation     | Return `items` unchanged without the emptiness check (the empty-set case reds), or reorder/trim the items (the order case reds).                                                                                                                       |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tests/workspace/helpers.test.ts` — "returns the items unchanged, in order"
- unit — `tests/workspace/helpers.test.ts` — "throws an error naming the collection it was given"

### RISK-40 — A landing card points at a builder path the site does not serve

| Field        | Value                                                                                                                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                                                               |
| Failure      | A builder ships a landing card but its directory is absent from the assembled site, so the card opens the 404 page and the visitor cannot reach that builder; each app's own suite serves its own dev server and `verify:dist` discovers only the directories that were copied, so neither sees the missing builder. |
| Impact       | 3 (Moderate): one builder is unreachable from the landing page; the other builders and a typed path still work, and a rebuild recovers.                                                                                                                                                                              |
| Likelihood   | 2 (Unlikely): the cards and the app set are static today; a card added ahead of its build or an app skipped in assembly reaches it.                                                                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                                                                                                                                               |
| Requirements | —                                                                                                                                                                                                                                                                                                                    |
| Red if       | A landing card navigates to a path that does not render that builder's canvas.                                                                                                                                                                                                                                       |
| Mutation     | Drop one builder from the copy loop in `tools/build/src/assemble-site.ts`, so its card opens the site 404 and the canvas assertion reds.                                                                                                                                                                             |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                                                               |

**Tests**

- gui — `tests/site/site.spec.ts` — "links to every builder and the links resolve"

### RISK-41 — A builder loses its only in-page way back to the landing page

| Field        | Value                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                               |
| Failure      | The shared app shell ships a builder page with no "Back to all builders" link (or with a link the page no longer exposes), so the visitor's only return path is the browser's back button; the per-app suites never read the assembled shell's link. |
| Impact       | 3 (Moderate): one builder strands a visitor who followed a card; the browser's back button or a typed URL recovers.                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the link is a static shell template; a shell edit that drops or renames it reaches this.                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                               |
| Requirements | —                                                                                                                                                                                                                                                    |
| Red if       | A builder page has no "Back to all builders" link.                                                                                                                                                                                                   |
| Mutation     | Remove the `app-back` anchor from `packages/ui/src/app-shell.html`, so the site case's link lookup reds.                                                                                                                                             |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                               |

**Tests**

- gui — `tests/site/site.spec.ts` — "each builder has one way back to the landing page"

### RISK-42 — A URL style is ignored on a cold load

| Field        | Value                                                                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                     |
| Failure      | A valid `#s=<style>` in a shared link is ignored on a cold load, so the page paints the default style instead of the look the sender shared when no preference is stored; every builder's own suite serves its own server and does not exercise the assembled site's link. |
| Impact       | 3 (Moderate): the shared page opens in the wrong look; picking the style again recovers.                                                                                                                                                                                   |
| Likelihood   | 2 (Unlikely): the URL style precedence is pinned today; a boot edit that drops the link's style reaches it.                                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                                                     |
| Requirements | —                                                                                                                                                                                                                                                                          |
| Red if       | A `#s=<style>` cold load with no stored preference paints the default style instead of the linked one.                                                                                                                                                                     |
| Mutation     | Pass `undefined` instead of `hash.styleId` to `resolveStyle` in `packages/ui/src/builder-app.ts`, so the URL style is ignored and `data-style` stays `classic`.                                                                                                            |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                     |

**Tests**

- gui — `tests/site/site.spec.ts` — "a style in the URL wins on a cold load in every builder"

### RISK-43 — A theme chosen in one builder does not carry to the next

| Field        | Value                                                                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                                            |
| Failure      | A theme toggled in one builder is not read by the next builder's boot, so the visitor's light/dark choice resets at every cross-builder navigation; the package test proves the toggle writes the key, but not that the other app's boot reads it. |
| Impact       | 3 (Moderate): every builder after the first opens in the wrong palette; re-toggling per builder recovers.                                                                                                                                          |
| Likelihood   | 3 (Possible): every cross-builder navigation reads the same key, and a boot edit that stops reading it reaches all of them.                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                             |
| Requirements | —                                                                                                                                                                                                                                                  |
| Red if       | A theme chosen in one builder is not the theme on another builder's page.                                                                                                                                                                          |
| Mutation     | Add `stored = undefined;` after the `catch` in `initTheme` (`packages/theme/src/theme.ts:31`), so each builder boots from the system preference and the second page reds `data-theme` at `tests/site/site.spec.ts:169`.                            |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                             |

**Tests**

- gui — `tests/site/site.spec.ts` — "the theme choice carries across every builder"

### RISK-44 — A style chosen in one builder does not carry to the next

| Field        | Value                                                                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                                                                                              |
| Failure      | A style picked through the menu in one builder is not read by the next builder's boot, so the viewer's chosen look resets to `classic` on every cross-builder navigation; the package tests prove the stored value is written and read in one app, not that a sibling app reads the same shared key. |
| Impact       | 3 (Moderate): the next builder opens in the wrong look; picking the style again recovers.                                                                                                                                                                                                            |
| Likelihood   | 3 (Possible): every cross-builder navigation reads the shared key, and a read edit reaches all of them.                                                                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                                               |
| Requirements | —                                                                                                                                                                                                                                                                                                    |
| Red if       | A style chosen in one builder is not the style on another builder's page.                                                                                                                                                                                                                            |
| Mutation     | Return `undefined` from `readStoredStyleId` in `packages/ui/src/style-state.ts`, so each builder boots on the default style and the second page reds `data-style`.                                                                                                                                   |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                                               |

**Tests**

- gui — `tests/site/site.spec.ts` — "the style choice carries across every builder"

### RISK-45 — An unknown path answers 200 instead of 404

| Field        | Value                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                   |
| Failure      | The site's static server returns the 404 page with a 200 status (or another page) for an unknown path, so a visitor and a crawler treat a missing page as present; `verify:dist` proves `dist/404.html` exists, not that it is served with a 404 status. |
| Impact       | 3 (Moderate): a broken URL reads as a live page and search engines may index it; a server fix recovers.                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the fallback is one branch in `tools/build/src/serve.ts`; a status edit reaches it.                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                                                        |
| Red if       | An unknown path responds 200 instead of the 404 page's 404 status.                                                                                                                                                                                       |
| Mutation     | Change the fallback's `writeHead(404, …)` to `writeHead(200, …)` in `tools/build/src/serve.ts`, so the response status assertion reds.                                                                                                                   |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                   |

**Tests**

- gui — `tests/site/site.spec.ts` — "unknown paths serve the site 404 page with a 404 status"

### RISK-46 — A builder fetches its faces from a per-builder path

| Field        | Value                                                                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                                                                                                                                                       |
| Failure      | A builder's bundle asks for the bundled faces under its own directory instead of the one shared `/fonts/` folder, so the assembled page refetches a face under a second path or 404s and paints the fallback; `verify:dist` reads the bundle text, while the browser's requests are what this case observes. |
| Impact       | 3 (Moderate): the page paints a fallback or fetches the faces twice; a rebuild with the shared prefix recovers.                                                                                                                                                                                              |
| Likelihood   | 2 (Unlikely): the generated URL prefix is static; a regenerated manifest or a font edit reaches it.                                                                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                                                                       |
| Requirements | —                                                                                                                                                                                                                                                                                                            |
| Red if       | A builder page requests none of its bundled faces from the shared `/fonts/` folder.                                                                                                                                                                                                                          |
| Mutation     | Change the `url` prefix in the generator at `packages/fonts/scripts/build-font.ts:54` from `../fonts/` to `./fonts/`, regenerate with `pnpm --filter @repo/fonts build:fonts`, so the draftsman page requests `/test-pyramid/fonts/…` and the `some('/fonts/')` assertion reds.                              |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                                                                                                       |

**Tests**

- gui — `tests/site/site.spec.ts` — "a builder loads its own assets and the one shared font folder
  (subpath-safe)"

### RISK-47 — A shared model's deep link paints no canvas on a cold load

| Field        | Value                                                                                                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                                                           |
| Failure      | A valid `#p=<model>` share link to the assembled site boots without painting the builder's canvas, so the recipient of the link sees an empty page instead of the shared model; the app's own suite restores the model on its own root server, while only this case exercises the assembled site's subpath boot. |
| Impact       | 3 (Moderate): the shared page opens blank; the recipient can still reach the builder from the landing page and rebuild.                                                                                                                                                                                          |
| Likelihood   | 2 (Unlikely): the boot paints from the decoded model; a boot edit that skips or throws before the first paint reaches it.                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                                                           |
| Requirements | —                                                                                                                                                                                                                                                                                                                |
| Red if       | A `#p=<model>` cold load of the assembled site paints no canvas.                                                                                                                                                                                                                                                 |
| Mutation     | Add `return;` after `state.model = hash.model;` in the model branch of `loadFromHash` (`packages/ui/src/builder-app.ts:199`), so a `#p=` cold load skips the first paint and the canvas assertion at `tests/site/site.spec.ts:143` reds.                                                                         |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                                                           |

**Tests**

- gui — `tests/site/site.spec.ts` — "a pyramid share link renders its model on a cold load"

### RISK-48 — The landing page ships stale builder copy

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                       |
| Failure      | The landing page's static `<meta name="description">` omits a builder the page lists, or the description or lede counts a different number of builders than the page's cards, because `tools/build/src/assemble-site.ts` copies `site/index.html` verbatim and nothing forces a copy edit when a builder card is added, renamed or removed; a visitor reads a sentence that disagrees with the page. |
| Impact       | 2 (Minor): the site still works and the wrong sentence is a small copy edit from correct; no task is affected.                                                                                                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): a builder is added, renamed or removed without its meta and lede updated; the copy is static, and a one-sentence edit recovers it.                                                                                                                                                                                                                                                     |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | The description omits a builder the page lists, or the description or lede counts a different number of builders than the page's cards.                                                                                                                                                                                                                                                              |
| Mutation     | Add a builder `<h2>` card to `site/index.html` without updating the meta description or the lede count.                                                                                                                                                                                                                                                                                              |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                                                                                                                                                     |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

### RISK-49 — A writer renumber and the queue read order keys by different rules

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Failure      | `tools/board/src/model/order.ts` sorts `order` with `localeCompare` in `compareTicketOrder`/`compareOrder`, the `mergeTickets` anchor filter in `tools/board/src/commands/write/merge.ts` and `nextOrder`, while `tools/board/src/board/read.ts` reads with the shared `compareOrder` rule (all-digit keys numerically, a missing key last, everything else by code unit). A numeric key the extension can write or the fixed-width `keyOf` output with both cases is then renumbered one way and read another, so `place`/`merge` put a ticket at a position `--stage <column> --limit 1` does not call next, and `new` allocates after the wrong maximum. A present-but-empty `order:` / `order: null` / `order: ~` is read as `''`, the string `"null"` or the string `"~"` by `tools/board/src/model/frontmatter.ts`'s `readTicket()` while `loadTicket()` in `tools/board/src/board/read.ts` drops the key, so the same key-vs-missing divergence moves the `place`/`merge` head and the `--stage <column> --limit 1` head apart. |
| Impact       | 4 (Major): the queue order decides which ticket is worked next, and the disagreement is silent because both halves succeed; recovery is a hand `place` pass.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Likelihood   | 2 (Unlikely): a live column rarely holds a lowercase or numeric key, but `keyOf` emits `a0A`/`a0a` at 37 tickets and the extension can write a numeric key; one comparator edit reaches every site.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Red if       | A numeric pair (`2`, `10`) or a fixed-width pair (`a0A`, `a0a`) lands at a different position through a `place`/`merge` renumber or a `new` allocation than `compareOrder` says, or `--stage todo --limit 1` names the other ticket of the pair; or a present-but-empty `order:` / `order: null` / `order: ~` renumbers or moves to a different head than `--stage <column> --limit 1` names, or a `move` of such a ticket serialises `order: "~"` where the guarded read drops the line.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Mutation     | Restore `localeCompare` in `compareTicketOrder`/`compareOrder` (`tools/board/src/model/order.ts`; the numeric and fixed-width renumber cases red) or in `nextOrder`'s sort (the allocation cases red), or remove the `readTicket()` drop guard for a present-but-empty `order` (`tools/board/src/model/frontmatter.ts`; the present-but-empty cases red).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Verified     | probe (vitest kanban-write/listing comparator and present-but-empty cases, `readTicket()` guard and comparator mutations red then restored green, 2026-12-06)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board place orders keys like the queue
  (RISK-49) > renumbers a placed column with order "2" before order "10" (RISK-49)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board place orders keys like the queue
  (RISK-49) > renumbers a placed column with order "a0A" before order "a0a" (RISK-49)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board place orders keys like the queue
  (RISK-49) > allocates the key after the numeric maximum (RISK-49)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board place orders keys like the queue
  (RISK-49) > allocates the key after the fixed-width maximum (RISK-49)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board place orders keys like the queue
  (RISK-49) > places a merged umbrella with order "2" before order "10" (RISK-49)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board place orders keys like the queue
  (RISK-49) > places a merged umbrella with order "a0A" before order "a0a" (RISK-49)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board place orders keys like the queue
  (RISK-49) > renumbers a present-but-empty order "" last, where --stage --limit 1 names the head
  (RISK-49)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board place orders keys like the queue
  (RISK-49) > renumbers a present-but-empty order "null" last, where --stage --limit 1 names the
  head (RISK-49)"
- unit — `tests/workspace/kanban-write.test.ts` — "pnpm board place orders keys like the queue
  (RISK-49) > drops a present-but-empty order "~" on a move, where --stage --limit 1 names the head
  (RISK-49)"
- unit — `tests/workspace/kanban-listing.test.ts` — "pnpm board list --stage todo --limit 1 orders
  keys like the queue (RISK-49) > names order "2" before order "10" as the head (RISK-49)"
- unit — `tests/workspace/kanban-listing.test.ts` - "pnpm board list --stage todo --limit 1 orders
  keys like the queue (RISK-49) > names order "a0A" before order "a0a" as the head (RISK-49)"

### RISK-50 — The Result check passes a Result its own record and tree contradict

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Failure      | `analyseResult` in `tools/gate/src/check-result/analyse.ts` misses a structural contradiction in a ticket's `## Result`: a missing `## Result` section, a missing or foreign gate record, ticket-path drift against the record's `treePaths`, an added ticket file whose mtime is after the record's `startedAt`, a `### Changed` claim `git status` does not list or a changed ticket path it omits, an unresolved `path:line`, a cited `RISK-*`/`REQ-*` no ledger declares, an unanswered checklist item, a docs-only claim beside a non-doc change, a failing encoding/baseline log the collector reads, or reds a passing encoding/baseline task log the collector reads - so the script certifies a Result the record and working tree do not back. The shared `verify-summary` producer and parser can also drift, so a green row is read as no exit and a passing task log is reported as blocking. It also fails if it reds sibling-only drift. |
| Impact       | 3 (Moderate): the Developer's hand-over and the Reviewer's agenda both rest on this structural read, so a missed contradiction reaches review as a claimed-green change, and a false blocking finding sends a correct Result back.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Likelihood   | 2 (Unlikely): each classification is a small pure branch pinned by one spec.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Red if       | A valid fixture does not return `{ blocking: 0 }`; a missing or foreign record, ticket-path drift, added-file drift, a claimed-but-unchanged or unclaimed file, an unresolved citation, an undeclared `RISK-*`/`REQ-*`, an unanswered checklist item, a docs-only mismatch, or a failing log the collector reads is not Blocking; sibling drift or the coarse `tree` mismatch it causes is Blocking; or the CLI exits 0, or omits the finding from `--json`, for a blocking fixture; or a row the producer formats does not parse back to its exit (`ok` to `0`, `FAILED (exit N)` to `N`).                                                                                                                                                                                                                                                                                                                                                             |
| Mutation     | Return `[]` from `analyseResult` (every blocking case reds), classify ticket drift as `reported` (the ticket-drift case reds), or set the CLI exit to 0 regardless of `report.blocking` (the unanswered and drift CLI cases red), or remove the `exit === 0` short-circuit in `logEntry` (the passing-print CLI case reds), or change the producer's `ok` token to `okay` in `tools/gate/src/verify-summary.ts` (the round-trip case reds).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/gate/tests/unit/check-result.test.ts` — "passes a Result its own record and working
  tree back"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a missing gate record"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a record that names another ticket"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks ticket-path drift and reports
  sibling drift"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks an added file written after the
  record started"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a claimed file git status does not
  list and an unclaimed changed file"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks an unresolved path:line citation"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a RISK id no ledger declares"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks an unanswered checklist item"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a docs-only claim beside a changed
  non-doc file"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a missing Result section"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "reads the latest Result section and its
  subsections"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "exits 0 for a Result its record and working
  tree back"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "exits 1 naming an unanswered checklist
  item"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "exits 1 naming a ticket path that moved
  after the record"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "emits the findings as JSON"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "passes an explicit none checklist answer on
  a docs-only Result"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not block a cited changed sibling
  outside
    ### Changed"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not block a negated docs-only claim
  beside a non-doc change"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a failing encoding or baseline task
  log"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a record whose exit is not zero"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "slices the Result body at the next ##
  heading"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "exits 1 naming an unresolved root-file
  citation"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks an explicit none answer when the
  ticket lists a real item"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a Result shorter than a two-item
  ticket checklist"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not block a docs-only claim beside a
  cited changed non-doc sibling"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not read a URL authority and port as a
  citation"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks drift on a root RISKS.md beside
  nested RISKS.md files"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks an omitted root package.json claim
  beside a nested package.json"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not block a passing task that prints"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a failing task's output"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a task log when no summary row names
  its exit"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "parses an ok row and a FAILED row back to
  their exits"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "returns undefined for a task no row names"

### RISK-51 — The command-trap lint misses a trap or flags the correction it recommends

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                              |
| Failure      | `lintCommands`/`commandFindings` in `tools/board/src/commands/lint/commands.ts` and `sectionLines`/`COMMAND_TRAPS` in `tools/board/src/board/sections.ts` miss a known trap, flag the `Get-Content -Encoding utf8` form it recommends, or treat a blockquote, a prose comparison or a fenced `## ` as a capture or a section end, so `--lint-commands` certifies a spec whose commands cannot run here or reds a clean one. |
| Impact       | 3 (Moderate): the Developer trusts the report as the mechanical half of the command-trap rule, so a missed trap reaches the gate as a command that cannot run, and a false positive costs a re-read of a clean ticket.                                                                                                                                                                                                      |
| Likelihood   | 2 (Unlikely): each pattern is one table entry and the section read is shared.                                                                                                                                                                                                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Red if       | A Work, Read first or Evidence line with `rg`, the arg-dropping `pnpm --filter … -- ` form, `Get-Date -Format '…Z'`, a `*>`/`>` redirect target or an unqualified `Get-Content`/`Set-Content` is not reported; the `-Encoding utf8` correction, a blockquote, `count > 5`, a fenced `## ` before a trap line, or a clean ticket is reported; or `--json` omits the row.                                                     |
| Mutation     | Make `sectionLines` in `tools/board/src/board/sections.ts` break on the first `## ` regardless of fences (the fenced-trap case reds), or return the content pattern in `COMMAND_TRAPS` to `/\b(?:Get\|Set)-Content\b/u` (the corrected-form case reds).                                                                                                                                                                     |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) > flags the %s
  trap and names its section and line"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) > passes a
  Select-String or grep proof and a clean ticket"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) > passes the
  corrected Get-Content/Set-Content encoding form it recommends"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) > still reads
  Work after a fenced heading"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) > does not flag
  a blockquote or a prose comparison as a redirect"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) > emits one row
  per finding as JSON and exits 1"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) > ignores a
  done/ or archived/ ticket"

### RISK-52 — The Read-first lint misses a Work input or judges prose

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Failure      | `lintReadFirst` in `tools/board/src/commands/lint/read-first.ts` and `workSteps`/`isWorkPath`/`isSymbolToken` in `tools/board/src/board/sections.ts` miss a Work path or symbol, treat a nested bullet as a new step, end a section at a fenced `## `, exempt a lone test path, or flag a `RISK-*`/`REQ-*` id, a prose word or a glob, so `--lint-read-first` passes an incomplete spec or reds the live board with non-inputs. |
| Impact       | 3 (Moderate): the report is the mechanical half of the spec-completeness rule, so a missed input reaches review as a missing Read first, and a false positive drowns the real findings.                                                                                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): each predicate is a small pure branch pinned by one spec.                                                                                                                                                                                                                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Red if       | A Work file absent from Read first is not reported; a symbol in a file Read first gives is reported; a test path is exempt without a same-step non-test file; a fenced `## ` truncates the section; an indented bullet starts a step; a `RISK-*`/`REQ-*` id, a capitalized prose word or a glob is reported; or `--json` omits the row.                                                                                         |
| Mutation     | Restore `WORK_ITEM` in `tools/board/src/board/sections.ts` to `/^\s*(?:\d+\.\|[-*+])\s+/u` (the nested-bullet case reds), or restore the unconditional `isTestPath` skip in `tools/board/src/commands/lint/read-first.ts` (the lone-test case reds).                                                                                                                                                                            |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) > flags a
  Work file absent from Read first, naming both"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) > passes a
  symbol in a file Read first already names"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) > exempts a
  test path only when the step names a file Read first gives"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) > reads Read
  first after a fenced heading"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) > keeps an
  indented bullet in its parent step"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) > stays
  silent for the %s span"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) > flags a
  symbol with no file named in Read first"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) > emits { id,
  work, missing } as JSON and exits 1"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) > passes a
  clean ticket"
- unit — `tests/workspace/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) > refuses a
  combining flag in the same shape as the other reports"

### RISK-53 — The archived-done audit mistakes a valid close for the pre-rule exception

| Field        | Value                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                 |
| Failure      | `misplacedArchivedDoneRefusal` in `tools/board/src/commands/audit.ts` and the shared `hasClosingSection` in `tools/board/src/model/policy.ts` miss a recognized close (`## Dev lead review`, `## Wontfix`, `## Superseded`), so `--audit --include-archive` stays silent on a stranded `done` ticket or flags the pre-rule exception. |
| Impact       | 3 (Moderate): a reviewed `done` ticket stays in `archived/` where the live board cannot see it, and the documented exception is reported as a defect.                                                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): one shared predicate and one archived branch.                                                                                                                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                |
| Requirements | —                                                                                                                                                                                                                                                                                                                                     |
| Red if       | An archived `done` ticket with a review heading, `## Wontfix` or `## Superseded` does not name its expected `done/<id>.md`; the pre-rule exception is flagged; or the default audit reads `archived/`.                                                                                                                                |
| Mutation     | Drop `## Superseded` from `hasClosingSection` (the superseded archived case reds).                                                                                                                                                                                                                                                    |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-53) > flags a reviewed done ticket in archived/ with its expected done/ path"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-53) > flags an archived done ticket carrying a Wontfix close"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-53) > flags an archived done ticket carrying a Superseded close"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-53) > does not flag the pre-rule archived exception"
- unit — `tests/workspace/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-53) > keeps archived/ out of the default audit"

### RISK-54 — The serve CLI reads its arguments as the wrong root or port

| Field        | Value                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | `parseServeArguments` in `tools/build/src/serve.ts` reads a lone numeric argument as a directory instead of the port, or the two-argument form as the wrong root/port, so `pnpm serve` and an app's `serve:web` start the wrong folder on the wrong port; every gate passes both arguments or none, so no browser suite reaches the lone-number branch. |
| Impact       | 2 (Minor): a script serves a different folder or port; a manual run or a script fix recovers.                                                                                                                                                                                                                                                           |
| Likelihood   | 2 (Unlikely): one predicate decides the shape, pinned by three cases.                                                                                                                                                                                                                                                                                   |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                     |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                       |
| Red if       | A lone numeric argument resolves as a directory, the empty argument list does not resolve to `dist` on 8080, or the two-argument form reads the root and port from the wrong positions.                                                                                                                                                                 |
| Mutation     | Read a lone numeric argument as the root instead of the port in `parseServeArguments` (the lone-number case reds).                                                                                                                                                                                                                                      |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "RISK-54 serve CLI arguments > reads a
  lone numeric argument as the port, not a directory"
- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "RISK-54 serve CLI arguments > reads the
  first of two arguments as the root and the last as the port"
- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "RISK-54 serve CLI arguments > defaults
  to dist on 8080"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "RISK-54 the serve scripts pass the
  documented arguments > runs the built server with no arguments from the repo root"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "RISK-54 the serve scripts pass the
  documented arguments > serves shift-left-right dist/web on 8080"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "RISK-54 the serve scripts pass the
  documented arguments > serves test-automation-mindsets dist/web on 8080"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` - "RISK-54 the serve scripts pass the
  documented arguments > serves test-pyramid dist/web on 8080"

### RISK-55 — The process-stats report misreads size, reviews, merges or duration

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Failure      | `buildStats`/`sizeStats`/`gateDurationMs`/`reviewRoundStats`/`mergeStats`/`flakeStats` in `tools/board/src/commands/stats.ts` counts a superseded merge member as a delivered ticket, reads the size from the wrong label, misses a `## Dev lead review` heading, counts a `## Dev lead review` or `## Superseded` heading quoted in a fenced example as a real section, reads a `Merged into` example quoted in a fence as the umbrella of the real trailing close, treats a pruned gate record as a zero-duration sample, or counts a table cell instead of a ledger row, so `--stats` reports a number the board and records do not back.                        |
| Impact       | 2 (Minor): the stats are descriptive, so a wrong number misleads the process review rather than shipping a defect; re-reading the raw records recovers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Likelihood   | 2 (Unlikely): each figure is one pure reader pinned by a fixture case.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Red if       | A superseded member is counted as delivered or in the review histogram, or a fenced `## Superseded`/`## Dev lead review` example retires a ticket or adds a round, or a fenced `Merged into` example is counted as the umbrella instead of the real trailing close (two members into one umbrella report two); the `size:s` mean is 1500 (record-average) instead of 2250 (mean of per-ticket totals); a missing record is a zero sample instead of a gap; a review heading is not counted; a merge member not named as retired; the three-row ledger reports its cells (fifteen rows) or a distinct count the ledger does not back; or `--json` omits the figures. |
| Mutation     | Flatten the ledger rows back into their cells (the three-row ledger reports fifteen rows), count a heading inside a fence as a section (the fenced cases red), read the merge umbrella from the raw body (the fenced-fake merge case reds), or count a missing record as a zero-duration sample (the gap case reds).                                                                                                                                                                                                                                                                                                                                                |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

**Tests**

- unit — `tests/workspace/kanban-stats.test.ts` — "pnpm board stats (RISK-55) > counts a known
  fixture ticket size and its records, excluding superseded members (RISK-55)"
- unit — `tests/workspace/kanban-stats.test.ts` — "pnpm board stats (RISK-55) > counts the review
  headings of delivered tickets as a histogram (RISK-55)"
- unit — `tests/workspace/kanban-stats.test.ts` — "pnpm board stats (RISK-55) > ignores a review
  heading quoted in a fenced example (RISK-55)"
- unit — `tests/workspace/kanban-stats.test.ts` — "pnpm board stats (RISK-55) > keeps a delivered
  ticket that quotes the merge close in a fence (RISK-55)"
- unit — `tests/workspace/kanban-stats.test.ts` — "pnpm board stats (RISK-55) > reads the umbrella
  from the real merge close, not a fenced example (RISK-55)"
- unit — `tests/workspace/kanban-stats.test.ts` — "pnpm board stats (RISK-55) > counts the flake
  ledger rows and the distinct test x engine pairs (RISK-55)"
- unit — `tests/workspace/kanban-stats.test.ts` — "pnpm board stats (RISK-55) > reports a missing
  record as a gap, not a zero-duration sample (RISK-55)"
- unit — `tests/workspace/kanban-stats.test.ts` — "pnpm board stats (RISK-55) > prints the known
  size, review and duration numbers for a human (RISK-55)"
- unit — `tests/workspace/kanban-stats.test.ts` - "pnpm board stats (RISK-55) > refuses a combining
  flag in the same shape as the other own reports (RISK-55)"

### RISK-56 — The reference lint misreads a step, anchor or path pointer

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | `resolveStepReference`/`resolveAnchorReference`/`resolvePathReference` in `tools/gate/src/references/resolve.ts` reports a valid pointer, misses a stale one, resolves a bare qualifier in the wrong file, or treats a fenced example as a pointer.                                                                                                                                                     |
| Impact       | 2 (Minor): the lint is read-only and advisory, so a wrong finding misleads the reviewer rather than shipping a defect; re-reading the target recovers.                                                                                                                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): each pointer kind is one resolver over a small parsed document, pinned by a fixture case.                                                                                                                                                                                                                                                                                                 |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                     |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                       |
| Red if       | A stale `analyzer.md step 6` passes, a stale `§` child segment resolves by falling back to its parent, an out-of-range `path:line` or a missing target passes, a valid `§ Analysis › Write the spec` or an in-range `path:line` flags, a bare `§`/`step` resolves outside its own file, an empty scan reports clean, a `path:line` to a `.jsonc` file is skipped, or a pointer quoted in a fence flags. |
| Mutation     | Drop the `document.steps.has` check so a stale step passes, trim a nested anchor across its `›` so a stale child falls back to its parent, compare an anchor heading by full equality so a heading with a suffix fails, or skip the line-bound check so an out-of-range reference passes.                                                                                                               |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references step pointers
  (RISK-56) > flags a stale analyzer.md step 6"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references step pointers
  (RISK-56) > passes a step the target still numbers"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors (RISK-56) >
  passes a valid § Analysis › Write the spec"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors (RISK-56) >
  flags an anchor the target no longer carries"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors (RISK-56) >
  flags a stale child segment instead of falling back to its parent"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors (RISK-56) >
  flags a sibling segment that is not nested under the first"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors (RISK-56) >
  flags a stale quoted anchor"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors (RISK-56) >
  flags a stale bare anchor in its own file"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references path:line pointers
  (RISK-56) > flags a missing file:line target"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references path:line pointers
  (RISK-56) > passes a line inside the target and flags one past its end"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references path:line pointers
  (RISK-56) > flags an out-of-range line in a .jsonc target"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references path:line pointers
  (RISK-56) > ignores a pointer quoted in a fenced example"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references output (RISK-56) >
  fails an empty scan instead of reporting clean"

### RISK-57 — A deep-import rule exempts a tool or app named like a package

| Field        | Value                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                                  |
| Failure      | `no-deep-imports-into-packages` / `no-deep-imports-from-app-or-tool` in `.dependency-cruiser.mjs` exempts a tool or app named exactly like a package from that package's internals, or loses the packages' own same-package exemption.                                                                 |
| Impact       | 2 (Minor): `pnpm boundaries` stays green over a real deep import, so the boundary is a silent false negative rather than a broken build; re-reading the config and a fixture recovers.                                                                                                                 |
| Likelihood   | 2 (Unlikely): no tool or app shares a package name today, so the collision is latent until a `tools/<name>` or `apps/<name>` matches a `packages/<name>`.                                                                                                                                              |
| Tier         | low                                                                                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                                                                                      |
| Red if       | A `tools/build-config` (or `apps/build-config`) importing `packages/build-config/src/deep-import-probe.ts` passes, a `packages/other` sibling import flags, a cross-package deep import passes, or a package entry-point import flags.                                                                 |
| Mutation     | Collapse the two rules back into one `from` over all three tiers keyed on `$2` so the named-tool and named-app cases pass, key the package exemption off the target name so a sibling import flags, or drop the entry `pathNot` from `no-deep-imports-from-app-or-tool` so the entry-point case flags. |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tests/workspace/deep-imports.test.ts` — "deep-import boundaries (RISK-57) > catches a tool
  named like a package importing that package internals (RISK-57)"
- unit — `tests/workspace/deep-imports.test.ts` — "deep-import boundaries (RISK-57) > catches an app
  named like a package importing that package internals (RISK-57)"
- unit — `tests/workspace/deep-imports.test.ts` — "deep-import boundaries (RISK-57) > catches a
  cross-named tool importing package internals (RISK-57)"
- unit — `tests/workspace/deep-imports.test.ts` — "deep-import boundaries (RISK-57) > keeps a
  package importing its own sibling allowed (RISK-57)"
- unit — `tests/workspace/deep-imports.test.ts` — "deep-import boundaries (RISK-57) > keeps a
  cross-package deep import a violation (RISK-57)"
- unit — `tests/workspace/deep-imports.test.ts` — "deep-import boundaries (RISK-57) > keeps an app
  or tool importing a package entry point allowed (RISK-57)"

### RISK-58 — The gate's parallel task log names drift from the tasks that write them

| Field        | Value                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                        |
| Failure      | An encoding or baseline task's log is read under a filename that no longer matches the task that wrote it, so the Result check sees the task as absent, stale or clean; a failed encoding or baseline check then leaves the hand-over unblocked.                                      |
| Impact       | 4 (Major): the gate's only automated encoding/baseline check reads green while the task failed, so mojibake or a moved baseline reaches review; recovery needs a re-run and a manual repair.                                                                                          |
| Likelihood   | 2 (Unlikely): the writer's `PHASES` names and the reader's `LOG_TASKS` names agree today; the trigger is a rename or an added log-reading task, a code edit rather than an ordinary path.                                                                                             |
| Tier         | high                                                                                                                                                                                                                                                                                  |
| Requirements | —                                                                                                                                                                                                                                                                                     |
| Red if       | A task whose log `check-result` reads is renamed in the gate's phase list while the reader still names the old task, or the reader spells a task's log filename itself, so a failed encoding or baseline task's log is read under a name no task wrote and the hand-over stays green. |
| Mutation     | Rename `verify:encoding` to `verify:encoding-check` in `verify.ts`'s `PHASES` while `collect.ts`'s `LOG_TASKS` still names `verify:encoding`, so the tie case fails on a phase name that no longer exists and `check-result` would read `verify-encoding.log` that no task writes.    |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `tools/gate/tests/unit/check-result.test.ts` — "parallel task log names (RISK-58) > derives
  every collected log from a PHASES task name"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "parallel task log names (RISK-58) > derives
  every collected log path through taskLogName, with no task filename literal"

### RISK-59 — The `RISK`/`REQ` id grammar can be spelled in two modules again

| Field        | Value                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                |
| Failure      | The `RISK`/`REQ` id grammar has one declaration today; a new or edited reader can reintroduce its own regex, so one reader accepts an id the other rejects and a citation or identifier check silently diverges.     |
| Impact       | 2 (Minor): the one declaration is the tie today, so a reintroduced second spelling is latent until the next id-shape edit; a test that pins the single declaration and both readers catches it before a gate splits. |
| Likelihood   | 2 (Unlikely): a new id shape is an `agent_memory/tests.md` edit, not an everyday change; a reader edit that spells its own regex is the trigger.                                                                     |
| Tier         | low                                                                                                                                                                                                                  |
| Requirements | —                                                                                                                                                                                                                    |
| Red if       | A second `(?:REQ\|RISK)` marker literal is declared under `tools/gate/src`, or `MARKER` and `extractIdentifiers` accept different id sets.                                                                           |
| Mutation     | Re-introduce `const DUPLICATE = /(?:REQ\|RISK)-duplicate-probe/u;` into `tools/gate/src/verify-risks.ts`, so `ids.test.ts`'s single-declaration case names two declarers instead of `ids.ts` alone.                  |
| Verified     | read, 2026-12-07                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                               |

**Tests**

- unit — `tools/gate/tests/unit/ids.test.ts` — "RISK/REQ id grammar (RISK-59) > accepts a namespaced
  and a flat id in both readers"
- unit — `tools/gate/tests/unit/ids.test.ts` — "RISK/REQ id grammar (RISK-59) > declares the marker
  literal once under tools/gate/src"

### RISK-60 — The Planner definition loses the owner's no-backlog rule

| Field        | Value                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                         |
| Failure      | A future edit to `.opencode/agents/planner.md` drops the "Never move a `backlog` ticket" constraint or adds `backlog` to the `## Plan the board` scope, and no code path enforces the policy, so the Planner can move a ticket out of the owner's intent column; the owner's shelved work enters `to-analyze` and is analysed against explicit intent. |
| Impact       | 3 (Moderate): the Planner's queue is wrong — work the owner parked is pulled into analysis; recovering means moving the tickets back to `backlog` and discarding the analysis done on them.                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): the rule is one bullet in a small definition file; a deliberate edit that removes it or widens the planning scope reaches it, and no ordinary user path writes `planner.md`.                                                                                                                                                             |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                      |
| Red if       | The `## Constraints` section no longer states the no-backlog rule, or `## Plan the board` names `backlog` or `to-analyze`, or drops `to-plan`/`todo`, and the suite is green.                                                                                                                                                                          |
| Mutation     | Delete the "Never move a `backlog` ticket." bullet from `.opencode/agents/planner.md`, so `planner-policy.test.ts`'s `toContain` reds; or add `backlog` to `## Plan the board`, so its `not.toContain` reds.                                                                                                                                           |
| Verified     | read, 2026-12-08                                                                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tests/workspace/planner-policy.test.ts` — "the Planner never pulls a backlog ticket >
  states the no-backlog rule in ## Constraints"
- unit — `tests/workspace/planner-policy.test.ts` — "the Planner never pulls a backlog ticket >
  scopes `## Plan the board` to `to-plan` and `todo`, never `to-analyze` or `backlog`"

### RISK-61 — The board skill's committed tree-state artifact goes stale

| Field        | Value                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                          |
| Failure      | The board skill once imported a committed bundle of `treePathDrift`; an edit to `packages/workspace-state/src/tree-state.ts`, its `index.ts` entry or the build seam without regenerating the artifact would have left the skill running stale logic. The artifact and its consumer were deleted by a6. |
| Impact       | 1 (Negligible): the code is gone; nothing reads the artifact.                                                                                                                                                                                                                                           |
| Likelihood   | 1 (Rare): there is nothing left to regenerate or import.                                                                                                                                                                                                                                                |
| Tier         | low                                                                                                                                                                                                                                                                                                     |
| Requirements | —                                                                                                                                                                                                                                                                                                       |
| Red if       | None; the artifact and its consumer were deleted by a6.                                                                                                                                                                                                                                                 |
| Mutation     | None; there is nothing to mutate.                                                                                                                                                                                                                                                                       |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                        |
| Status       | low_risk                                                                                                                                                                                                                                                                                                |

**Tests**

### RISK-62 — The board command registry cannot reach a registered command

| Field        | Value                                                                                                                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                        |
| Failure      | `tools/board` dispatches commands through one registry table; a command module the table never lists, or a dispatcher that falls through to success on an unknown name, makes `pnpm board <command>` exit 0 while doing nothing — the caller cannot tell a real report from a command that never ran. |
| Impact       | 3 (Moderate): an agent or the owner reads an empty or stale listing as the board's answer; the recovery is to notice the command never ran and re-run it, and the CLI contract the target architecture publishes is broken.                                                                           |
| Likelihood   | 2 (Unlikely): the registry is a small table; the trigger is an edit that adds a command module without an entry or removes the refusal branch, not an ordinary invocation.                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                                                |
| Requirements | —                                                                                                                                                                                                                                                                                                     |
| Red if       | `pnpm board <unknown>` exits 0, or a registered command's name resolves to no module and the suite is green.                                                                                                                                                                                          |
| Mutation     | Remove `listCommand` from `COMMANDS` in `tools/board/src/registry.ts`, or return 0 from the unknown-command branch in `runCli`, so a case reds.                                                                                                                                                       |
| Verified     | run, 2026-12-08                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                |

### RISK-63 — A root text gate reads the external `.github` runtime or hides its source

| Field        | Value                                                                                                                                                                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                 |
| Failure      | The root `eslint.config.js` `ignores` loses `'.github/**'` or `.prettierignore` loses `/.github/**`, so `eslint .` / `prettier --check .` reads the external modernize runtime and reddens the root text gates for the whole checkout; or a `.github/**` file becomes tracked while the broad ignores still cover it, so the gate hides source it should lint. |
| Impact       | 3 (Moderate): a partner runtime or a tracked source file reddens or escapes `lint:root` and `format:check`; re-adding the ignore or untracking the path recovers.                                                                                                                                                                                              |
| Likelihood   | 2 (Unlikely): a config edit or a new tracked file under `.github/`; the runtime is not ours and holds zero tracked files today.                                                                                                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                              |
| Red if       | `new ESLint({ cwd }).isPathIgnored('.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs')` is false, `getFileInfo(...GUARD, { ignorePath: ['.prettierignore'] }).ignored` is false, or `git ls-files .github` is non-empty, and the suite is green.                                                                                            |
| Mutation     | Remove `'.github/**'` from the root ESLint `ignores` (`eslint.config.js`), or remove `/.github/**` from `.prettierignore`; each reds its path case.                                                                                                                                                                                                            |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                         |

**Tests**

- unit — `tests/workspace/root-ignores.test.ts` — "the root ESLint config ignores the runtime path"
- unit — `tests/workspace/root-ignores.test.ts` — "the root Prettier config ignores the runtime path
  through .prettierignore"
- unit — `tests/workspace/root-ignores.test.ts` — ".github holds zero tracked files, so the broad
  ignore hides no source"
