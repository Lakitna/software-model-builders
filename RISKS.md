# Risks — app shell and workspace (`root`)

The shell's cross-app contract (`REQUIREMENTS.md`), the workspace conformance gates
(`tests/workspace`) and the assembled-site suite (`tests/site`). Shell behaviour whose test lives in
a package or an app (`theme`, `ui`, `styles`, `e2e-support`, `build-config`) is recorded in that
member's ledger; this file owns the workspace and site gates and does not restate those rows.

The workspace gates, the board scripts and the site suite have no declared `REQ` id in
`REQUIREMENTS.md`; those entries carry `—`. `ARCHITECTURE.md` §6 calls a claim with no requirement,
or a requirement with no test, debt.

Medium+ totals: 24 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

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

| Field        | Value                                                                                                                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                  |
| Failure      | The `test` gate's lock is not taken, or a live owner is treated as stale, so a second `test` gate reuses the first run's `serve.mjs`; the run that spawned it kills it at teardown and the second reports a burst of `net::ERR_CONNECTION_REFUSED` as test failures while both rebuild `dist/`. |
| Impact       | 4 (Major): a whole suite reads red for infrastructure and neither record is evidence; re-running alone after the first finishes recovers.                                                                                                                                                       |
| Likelihood   | 3 (Possible): two agents on one checkout is the ordinary parallel workflow this repo documents, and the lock is the only guard.                                                                                                                                                                 |
| Tier         | high                                                                                                                                                                                                                                                                                            |
| Requirements | —                                                                                                                                                                                                                                                                                               |
| Red if       | `acquireGateLock` on a path held by a live pid returns `{ acquired: true }`, or a release/stale path deletes a lock another pid still holds.                                                                                                                                                    |
| Mutation     | Make `acquireGateLock` ignore `isAlive(owner.pid)` and take the stale branch every time.                                                                                                                                                                                                        |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `tests/workspace/gate-lock.test.ts` — "refuses while this process holds the lock, naming
  the owner"
- unit — `tests/workspace/gate-lock.test.ts` — "never deletes a lock that belongs to another run"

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
| Mutation     | Drop the `record.ticket !== ticket` guard from `readRecord` in `scripts/wait-for-gate.mjs`.                                                                                                                                                                |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                     |

**Tests**

- unit — `tests/workspace/wait-for-gate.test.ts` — "does not accept a record that belongs to another
  ticket"
- unit — `tests/workspace/wait-for-gate.test.ts` — "clearGateRecord removes a record left by an
  earlier run"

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

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | `closingRefusal` (shared by `kanban-write.mjs move` and `kanban-query.mjs --audit`) accepts a ticket body with no `## Dev lead review` heading (and, for `done`, neither `## Wontfix` nor `## Superseded`), so a ticket reaches `done/` or `owner-review` with nobody recorded as having checked it; the audit that exists to catch the writer's blind spot certifies the close. |
| Impact       | 4 (Major): an unreviewed change is admitted as done; the only repair is to reopen and review it by hand, and the board's evidence chain says it was checked.                                                                                                                                                                                                                     |
| Likelihood   | 2 (Unlikely): the rule is correct today; the failure is a regression in `board-rules.mjs` or a closing column keyed on the wrong field.                                                                                                                                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                             |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                |
| Red if       | `--audit` exits 0 for a `done/` or `owner-review` ticket whose body carries no `## Dev lead review` (and no `## Wontfix` or `## Superseded` for done), or `move`/`new --status done` accepts one.                                                                                                                                                                                |
| Mutation     | Make `closingRefusal` return `undefined` (or `bodyHasHeading` return `true`) regardless of the body.                                                                                                                                                                                                                                                                             |
| Verified     | read, 2026-12-02                                                                                                                                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                           |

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

- unit — `tests/workspace/gate-lock.test.ts` — "locks every gate, not only test"
- unit — `tests/workspace/gate-lock.test.ts` — "acquires an absent lock and leaves nothing behind on
  release"
- unit — `tests/workspace/gate-lock.test.ts` — "refuses while this process holds the lock, naming
  the owner"
- unit — `tests/workspace/gate-lock.test.ts` — "replaces a stale lock from a killed run and reports
  it"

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
| Verified     | read, 2026-12-02                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                         |

**Tests**

- unit — `tests/workspace/file-size.test.ts` — "the 400-line budget covers app sources and package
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

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                       |
| Failure      | `kanban-query.mjs --audit` checks a cited record's existence, `ticket` and discussed exit, but not its `tree`; a record taken before a source edit, or before a sibling write, is accepted as this ticket's evidence, and the `tree` field that exists to catch exactly that is never compared. The untracked `icons/` directory an outside process writes makes a raw hash drift for reasons unrelated to the code. |
| Impact       | 4 (Major): a ticket is admitted on a gate run that did not prove the delivered bytes; the record is the review's only evidence, and a clean re-run is the only recovery.                                                                                                                                                                                                                                             |
| Likelihood   | 3 (Possible): gates run for minutes, siblings and the outside icon writer touch the tree, and a close can quote a record taken before the last edit.                                                                                                                                                                                                                                                                 |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | A closing ticket cites its own record whose `treePaths` map names a path whose content differs from the checkout and `--audit` exits 0 (or no reviewer-facing check reports the difference).                                                                                                                                                                                                                         |
| Mutation     | `treeDrift()` in `kanban-query.mjs` returns `[]`, so `citationRefusals` ignores `record.treePaths`.                                                                                                                                                                                                                                                                                                                  |
| Verified     | probe (vitest gate-fingerprint + kanban-audit, `treeDrift` returns `[]`, red), 2026-12-03                                                                                                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `tests/workspace/gate-fingerprint.test.ts` — "moves for a content edit in an already-dirty
  tracked file, and back on revert" (`treePaths`)
- unit — `tests/workspace/gate-fingerprint.test.ts` — "does not move when an untracked file is
  created, edited or deleted" (`treePaths`)
- unit — `tests/workspace/gate-fingerprint.test.ts` — "does not move for a file matched by
  .gitignore" (`treePaths`)
- unit — `tests/workspace/gate-fingerprint.test.ts` — "records null for a tracked file deleted on
  disk"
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

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                          |
| Failure      | `treeFingerprint()` uses `readGitExact`, which throws, and `main` turns that into exit 2 with no record. If the fingerprint were built with the swallowing `readGit` reader (an empty string for a failed call), a checkout where git is missing or a `diff` fails would record a `tree` that never saw the content, and the gate would run and write a record over it. |
| Impact       | 4 (Major): the record certifies bytes it never read; a degraded environment is indistinguishable from a clean one, and the whole gate evidence is void.                                                                                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): needs a missing/failing git call; the code exists precisely for that case.                                                                                                                                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                       |
| Red if       | `treeFingerprint()` in a directory that is not a git repository (or with a failing git call) returns a hash instead of throwing.                                                                                                                                                                                                                                        |
| Mutation     | Replace the four `readGitExact` reads in `treeFingerprint` with the swallowing `readGit`.                                                                                                                                                                                                                                                                               |
| Verified     | probe (vitest gate-fingerprint, four readers → readGit, red), 2026-12-02                                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tests/workspace/gate-fingerprint.test.ts` — "refuses a directory that is not a git
  repository instead of returning a hash"
- unit — `tests/workspace/gate-fingerprint.test.ts` — "refuses when the unstaged diff fails"
- unit — `tests/workspace/gate-fingerprint.test.ts` — "refuses when the staged diff fails"
- unit — `tests/workspace/gate-fingerprint.test.ts` — "keeps the ls-files read on the throwing
  reader, not the swallowing one"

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
| Verified     | probe (vitest gate-fingerprint, --exclude-standard dropped, red), 2026-12-02                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `tests/workspace/gate-fingerprint.test.ts` — "does not move for a file matched by
  .gitignore, before or after a content edit"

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
| Red if       | `node scripts/wait-for-gate.mjs verify --ticket <id> --timeout 1` in a directory with no record exits 0.                                                                                                            |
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

- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write normalize keeps the documented
  duplicate-id keeper > plans to remove the wrong-folder copy and leaves both bodies in place"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write normalize keeps the documented
  duplicate-id keeper > keeps the copy in the folder its status names and its body intact"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write normalize keeps the documented
  duplicate-id keeper > keeps the active root copy over a newer archived copy for an active ticket"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write normalize keeps the documented
  duplicate-id keeper > keeps the canonical name over its numbered sibling, even when the sibling is
  newer"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write normalize keeps the documented
  duplicate-id keeper > keeps the later modified copy when the folder and name rules tie"

### RISK-17 — A root text gate reads gitignored `tmp/` scratch

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | The root `eslint.config.js` `ignores` loses `tmp/**` (or `.prettierignore` loses its explicit `/tmp/`, or names an unanchored `tmp/`), so `eslint .` / `prettier --check .` reads a partner's live probe under gitignored `tmp/`, or a nested `tmp` directory silently leaves the gate; the probe is in the checkout but outside `treeFingerprint()`, so one agent's `verify` reddens on another agent's timing rather than its own tree. |
| Impact       | 3 (Moderate): a partner's probe reddens `lint:root` for the whole checkout and the ticket's verify record cannot be taken until the file vanishes; re-running alone recovers once the probe is gone.                                                                                                                                                                                                                                      |
| Likelihood   | 3 (Possible): probes under `tmp/` are the documented pattern and two agents on one checkout is the ordinary workflow; the ignore is the only guard.                                                                                                                                                                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Red if       | `ESLint.isPathIgnored('tmp/probe.mjs')` is false, or `getFileInfo(tmp/probe.mjs, { ignorePath: ['.prettierignore'] }).ignored` is false, or a nested `apps/test-pyramid/tmp/probe.mjs` is ignored by the explicit `.prettierignore`.                                                                                                                                                                                                      |
| Mutation     | Remove `'tmp/**'` from the root `eslint.config.js` ignores, or `/tmp/` from `.prettierignore`, or drop its leading slash.                                                                                                                                                                                                                                                                                                                 |
| Verified     | probe (three path assertions, red), 2026-12-02                                                                                                                                                                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `tests/workspace/root-ignores.test.ts` — "the root ESLint config ignores a tmp/ path"
- unit — `tests/workspace/root-ignores.test.ts` — "the root Prettier config ignores a tmp/ path
  through .prettierignore"
- unit — `tests/workspace/root-ignores.test.ts` — "the root Prettier config ignores only the root
  tmp/, not a nested tmp/ path"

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

- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write serialises order allocation through
  the board lock > waits for a held lock before writing a new ticket"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write serialises order allocation through
  the board lock > waits for the same lock before renumbering a placed column"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write serialises order allocation through
  the board lock > does not undo a move made while a place waits for the lock"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write serialises order allocation through
  the board lock > releases the lock when a write inside it is refused"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write serialises order allocation through
  the board lock > recovers a lock left by a dead process"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write serialises order allocation through
  the board lock > gives two concurrent filings distinct ascending orders"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write serialises order allocation through
  the board lock > refuses a concurrent duplicate title instead of overwriting the first"

### RISK-19 — `--stage done` lists archived history as the live done column

| Field        | Value                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                         |
| Failure      | `kanban-query.mjs --stage done` filters on `status` alone, so every archived ticket, which also carries `status: done`, appears in the live done column; `--json` drops the `folder` field that would tell them apart. |
| Impact       | 4 (Major): an agent reads history as the queue and works a closed ticket; the archive is the owner's history, and the row does not look stale.                                                                         |
| Likelihood   | 3 (Possible): the board held 235 archived closes, and the filter is one line in `main()`.                                                                                                                              |
| Tier         | high                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                      |
| Red if       | A fixture holding one `done/` and one `archived/` ticket, both `status: done`, lists both for `--stage done`, or `--stage done --json` returns the archived id.                                                        |
| Mutation     | Restore `const listed = tickets;` in `main()` so the folder filter is skipped.                                                                                                                                         |
| Verified     | read, 2026-12-05                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                 |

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

| Field        | Value                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                       |
| Failure      | `scripts/verify-risks.mjs` reports no problems when a declared `REQ` has no risk, a test cites an undeclared `RISK`, a test cites a `REQ`, or a member carries a stray ledger, so the gate stays green while the chain it exists to check is broken. |
| Impact       | 4 (Major): the gate is the only proof that declared requirements map to risks and cited ids exist; a green gate certifies a ledger nobody can trust.                                                                                                 |
| Likelihood   | 2 (Unlikely): a regression in the gate's checks; the gate is correct today.                                                                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                                                                                    |
| Red if       | A fixture with a declared `REQ` no `Requirements` row names, an undeclared `RISK` citation, a test citing a `REQ`, or a stray `<member>/RISKS.md` passes `checkRequirements`.                                                                        |
| Mutation     | Return `[]` from `checkRequirements` so every failing fixture passes.                                                                                                                                                                                |
| Verified     | read, 2026-12-05                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                               |

**Tests**

- unit — `tests/workspace/verify-risks.test.ts` — "a declared REQ no Requirements row names fails"
- unit — `tests/workspace/verify-risks.test.ts` — "an undeclared RISK citation fails, naming the
  file and the id"
- unit — `tests/workspace/verify-risks.test.ts` — "an undeclared RISK cited in a `tests/site` spec
  fails, naming the file"
- unit — `tests/workspace/verify-risks.test.ts` — "an undeclared RISK cited in a `tests/workspace`
  spec fails, naming the file"
- unit — `tests/workspace/verify-risks.test.ts` — "a member with no ledger fails, naming both
  missing documents"
- unit — `tests/workspace/verify-risks.test.ts` — "a test citing a declared REQ fails, because tests
  cite risks"
- unit — `tests/workspace/verify-risks.test.ts` — "a stray `<member>/REQUIREMENTS.md` fails"
- unit — `tests/workspace/verify-risks.test.ts` — "a stray `<member>/RISKS.md` fails"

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
| Mutation     | Return early from `assertMergeMember` (dropping the member status/size check) so a refused merge proceeds to its writes, or return `false` from the `hasSuperseded` branch in `closingRefusal`; the no-op refusal case or the Superseded audit case reds.                                                                                                                                                                                                                                                                                                                       |
| Verified     | probe (vitest kanban-write merge refusal and kanban-audit Superseded cases, mutation red then restored green, 2026-12-05)                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > merges a group into its umbrella, retiring every member"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > refuses a member that is not to-analyze, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > refuses a member sized m, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > refuses a missing umbrella, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > refuses an umbrella that is not size:m, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > refuses a member named in another ticket's Preconditions, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > refuses a duplicate member, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > refuses the umbrella listed as its own member, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > refuses a member whose done/ target already exists, writing nothing"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > merges when a member is named only inside a fenced Preconditions example"
- unit — `tests/workspace/kanban-write.test.ts` — "kanban-write merges a group into its umbrella
  (RISK-22) > waits for a held lock before merging"
- unit — `tests/workspace/kanban-audit.test.ts` — "kanban-query --audit accepts a Superseded close
  (RISK-22) > accepts a done ticket with a Superseded heading"
- unit — `tests/workspace/kanban-audit.test.ts` — "kanban-query --audit accepts a Superseded close
  (RISK-22) > still refuses a done ticket with no review section at all"

### RISK-23 — The `verify:encoding` gate misses a corrupted text write

| Field        | Value                                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                   |
| Failure      | `scanEncoding` in `scripts/verify-encoding.mjs` stops redding a changed file that carries a U+FFFD replacement character or the cp1252 mojibake of an em dash, so a non-UTF-8 write ships and the corrupted text is read as if it were intended. |
| Impact       | 3 (Moderate): the corrupted line reaches review and later agents read it as ground truth; re-writing the file from a clean source recovers, but only if someone notices.                                                                         |
| Likelihood   | 2 (Unlikely): the scanner is small and pinned today; the failure is a regression in one of its two patterns.                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                                           |
| Requirements | —                                                                                                                                                                                                                                                |
| Red if       | A changed text file carrying U+FFFD or the cp1252 mojibake of an em dash passes `verify:encoding`.                                                                                                                                               |
| Mutation     | Drop the `REPLACEMENT` check from `scanEncoding`, so a U+FFFD file no longer reds.                                                                                                                                                               |
| Verified     | read, 2026-12-05                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                           |

**Tests**

- unit — `tests/workspace/verify-encoding.test.ts` — "reds a file carrying U+FFFD, naming its line"
- unit — `tests/workspace/verify-encoding.test.ts` — "reds a cp1252 em dash, naming its line"
- unit — `tests/workspace/verify-encoding.test.ts` — "reports the first corrupted line, not a later
  one"

### RISK-24 — The `verify:baselines` gate accepts a moved baseline

| Field        | Value                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                    |
| Failure      | `evaluateBaselineDrift` in `scripts/verify-baseline-drift.mjs` returns exit 0 for a moved baseline, or treats any value other than `GATE_BASELINE_RESEED=1` as a reseed, so an accidental pixel change passes the gate and ships. |
| Impact       | 4 (Major): a baseline that moved without intent becomes the new approved picture; the regression is hidden by its own baseline, and only re-capturing recovers it.                                                                |
| Likelihood   | 2 (Unlikely): the decision is small and pinned both ways today.                                                                                                                                                                   |
| Tier         | high                                                                                                                                                                                                                              |
| Requirements | —                                                                                                                                                                                                                                 |
| Red if       | `git status --short -- "apps/*/tests/e2e/__screenshots__/**"` names a path and `verify:baselines` exits 0 without `GATE_BASELINE_RESEED=1`.                                                                                       |
| Mutation     | Return `exitCode: 0` unconditionally from `evaluateBaselineDrift`, so a moved baseline passes.                                                                                                                                    |
| Verified     | read, 2026-12-05                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                            |

**Tests**

- unit — `tests/workspace/verify-baseline-drift.test.ts` — "reds when a baseline moved"
- unit — `tests/workspace/verify-baseline-drift.test.ts` — "passes a moved baseline under
  GATE_BASELINE_RESEED=1"
- unit — `tests/workspace/verify-baseline-drift.test.ts` — "does not treat another value as the
  reseed signal"

### RISK-25 — The Result scaffold invents a pass or a count it cannot derive

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Failure      | `renderScaffold` in `scripts/scaffold-result.mjs` reports a red record as `exit 0`, `parseTestTotals` reads the `Test Files` count as tests (or fabricates a zero when no summary line exists), `main` renders a scaffold for a missing gate record instead of printing `MISSING` and exiting 1, `main` drops a present record so the scaffold omits an `exit` it could have quoted, or `renderScaffold` fills a manual-checklist or `Recorded` answer — so the scaffold claims a green gate, a test total or a judgement it never saw. |
| Impact       | 3 (Moderate): the Developer and the reviewer trust the scaffold's mechanical half, so a fabricated green, count or section reaches review as evidence.                                                                                                                                                                                                                                                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the fields are pinned by one spec today.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Red if       | A red record renders as `exit 0`; the parsed test total includes the `Test Files` count or a fabricated `{ passed: 0, failed: 0 }` replaces `undefined`; a ticket with no records renders without two `MISSING` lines and exit 1; a verify-only ticket's present record is dropped so no `verify — exit ...` line renders; or the manual-checklist or `Recorded` section is non-empty.                                                                                                                                                  |
| Mutation     | Emit `exit 0` for `record.exit` in `renderScaffold`, so the red-record case renders green; alternatively return a zero total from `parseTestTotals` for an empty log, return 0 from `main` on a missing record, drop the present records (`const records = []`) from `main` so a verify-only ticket renders no `verify — exit` line, or pre-fill the checklist or `Recorded`.                                                                                                                                                           |
| Verified     | read, 2026-12-05                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tests/workspace/scaffold-result.test.ts` — "quotes a green record exit, tree, duration,
  path and test totals"
- unit — `tests/workspace/scaffold-result.test.ts` — "quotes a red record non-zero exit instead of
  turning it green"
- unit — `tests/workspace/scaffold-result.test.ts` — "leaves the manual checklist and recorded
  sections empty for the Developer"
- unit — `tests/workspace/scaffold-result.test.ts` — "sums every suite summary line and ignores the
  Test Files count"
- unit — `tests/workspace/scaffold-result.test.ts` — "returns undefined when no summary line can be
  read"
- unit — `tests/workspace/scaffold-result.test.ts` — "names each missing gate with its record path"
- unit — `tests/workspace/scaffold-result.test.ts` — "prints both MISSING lines and exits 1 for a
  ticket with no records"
- unit — `tests/workspace/scaffold-result.test.ts` — "renders the present record and names the
  missing one"

### RISK-26 — The `--cites` report misses a citing ticket or lists archived history

| Field        | Value                                                                                                                                                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | `citedTickets` in `.agents/skills/kanban-markdown/scripts/kanban-query.mjs` matches a needle case-sensitively, scans something other than `ticket.body`, or `main` fails to skip `archived/` by default, so the Code Reviewer's downstream sweep (reviewer step 8) omits a ticket that clearly cites the file or symbol, or presents an archived ticket as live. |
| Impact       | 3 (Moderate): a downstream ticket that must change with the one under review is not seen, so it lands stale and is only caught when someone reads the board by hand.                                                                                                                                                                                             |
| Likelihood   | 2 (Unlikely): the scan is a small substring test pinned by the listing suite today.                                                                                                                                                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                           |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                |
| Red if       | A ticket whose body names `foo.ts:12` is not listed by `--cites foo.ts`, a symbol-only citation is not found by its symbol, a `done/` ticket is missed, an `archived/` ticket is listed without `--include-archive`, a no-match needle exits non-zero, or `--json` omits the matching rows.                                                                      |
| Mutation     | Compare the needle case-sensitively (drop `.toLowerCase()` from `citedTickets`), or include `archived/` by default, so a case reds.                                                                                                                                                                                                                              |
| Verified     | probe (vitest `kanban-listing.test.ts` `--cites` cases, mutation `--cites` unknown-option red then restored green, 2026-12-05)                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                           |

**Tests**

- unit — `tests/workspace/kanban-listing.test.ts` — "kanban-query --cites (RISK-26) > finds a ticket
  citing foo.ts:12 by the filename fragment --cites foo.ts (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "kanban-query --cites (RISK-26) > finds a ticket
  by a symbol-only citation (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "kanban-query --cites (RISK-26) > finds a done/
  ticket (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "kanban-query --cites (RISK-26) > hides an
  archived/ ticket by default and shows it with --include-archive (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "kanban-query --cites (RISK-26) > prints the
  empty result and exits 0 for a needle with no match (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "kanban-query --cites (RISK-26) > emits the
  matching rows as a JSON array (RISK-26)"
- unit — `tests/workspace/kanban-listing.test.ts` — "kanban-query --cites (RISK-26) > refuses a
  listing filter or --audit in the same shape as the own-report reports (RISK-26)"
