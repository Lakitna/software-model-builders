# Risks — app shell and workspace (`root`)

The shell's cross-app contract (`REQUIREMENTS.md`), the product-shape workspace gates
(`tests/workspace`) and the assembled-site suite (`tests/site`). Harness-convention checks keep
their risks in `harness/conformance/tests/RISKS.md`. Shell behaviour whose test lives in a package,
tool or app (`theme`, `ui`, `styles`, `e2e-support`, `web-build`, `site-build`) is recorded in that
member's ledger; the board model, gate tool, workspace-state primitives and build serve CLI likewise
keep their dated rows in their own ledgers. This file owns the workspace and site gates and does not
restate those rows.

The workspace and site gates have no declared `REQ` id in `REQUIREMENTS.md`; those entries carry
`—`. `ARCHITECTURE.md` §6 calls a claim with no requirement, or a requirement with no test, debt.

Medium+ totals: 63 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk       | Tier   | Kind           | Status   |
| ---------- | ------ | -------------- | -------- |
| `RISK-01`  | medium | test-integrity | tested   |
| `RISK-08`  | medium | test-integrity | tested   |
| `RISK-09`  | high   | test-integrity | tested   |
| `RISK-10`  | high   | test-integrity | tested   |
| `RISK-13`  | medium | test-integrity | tested   |
| `RISK-14`  | low    | test-integrity | low_risk |
| `RISK-17`  | medium | test-integrity | tested   |
| `RISK-18`  | high   | model          | tested   |
| `RISK-19`  | high   | test-integrity | tested   |
| `RISK-26`  | medium | model          | tested   |
| `RISK-27`  | medium | test-integrity | tested   |
| `RISK-28`  | high   | model          | tested   |
| `RISK-29`  | medium | test-integrity | tested   |
| `RISK-34`  | high   | test-integrity | tested   |
| `RISK-35`  | medium | test-integrity | tested   |
| `RISK-36`  | medium | model          | tested   |
| `RISK-37`  | medium | test-integrity | tested   |
| `RISK-41`  | medium | render         | tested   |
| `RISK-42`  | medium | render         | tested   |
| `RISK-43`  | medium | storage        | tested   |
| `RISK-44`  | medium | storage        | tested   |
| `RISK-45`  | medium | render         | tested   |
| `RISK-46`  | medium | render         | tested   |
| `RISK-47`  | medium | render         | tested   |
| `RISK-51`  | medium | test-integrity | tested   |
| `RISK-52`  | medium | test-integrity | tested   |
| `RISK-55`  | low    | model          | low_risk |
| `RISK-57`  | low    | model          | low_risk |
| `RISK-60`  | medium | model          | tested   |
| `RISK-63`  | medium | test-integrity | tested   |
| `RISK-64`  | low    | test-integrity | low_risk |
| `RISK-65`  | medium | test-integrity | tested   |
| `RISK-66`  | low    | test-integrity | low_risk |
| `RISK-67`  | low    | test-integrity | low_risk |
| `RISK-68`  | medium | model          | tested   |
| `RISK-69`  | medium | model          | tested   |
| `RISK-70`  | medium | model          | tested   |
| `RISK-71`  | medium | test-integrity | tested   |
| `RISK-73`  | medium | test-integrity | tested   |
| `RISK-74`  | medium | test-integrity | tested   |
| `RISK-75`  | medium | test-integrity | tested   |
| `RISK-76`  | medium | test-integrity | tested   |
| `RISK-77`  | medium | test-integrity | tested   |
| `RISK-78`  | medium | test-integrity | tested   |
| `RISK-79`  | low    | model          | low_risk |
| `RISK-80`  | medium | test-integrity | tested   |
| `RISK-81`  | medium | test-integrity | tested   |
| `RISK-82`  | medium | test-integrity | tested   |
| `RISK-83`  | medium | model          | tested   |
| `RISK-84`  | medium | test-integrity | tested   |
| `RISK-85`  | medium | test-integrity | tested   |
| `RISK-86`  | medium | test-integrity | tested   |
| `RISK-87`  | medium | test-integrity | tested   |
| `RISK-88`  | medium | test-integrity | tested   |
| `RISK-89`  | medium | test-integrity | tested   |
| `RISK-90`  | medium | test-integrity | tested   |
| `RISK-91`  | medium | test-integrity | tested   |
| `RISK-94`  | medium | model          | tested   |
| `RISK-98`  | medium | test-integrity | tested   |
| `RISK-99`  | medium | test-integrity | tested   |
| `RISK-100` | medium | test-integrity | tested   |
| `RISK-103` | medium | model          | tested   |
| `RISK-110` | low    | test-integrity | low_risk |
| `RISK-111` | medium | test-integrity | tested   |
| `RISK-112` | medium | render         | tested   |
| `RISK-113` | medium | render         | tested   |
| `RISK-114` | medium | render         | tested   |
| `RISK-115` | medium | render         | tested   |
| `RISK-116` | medium | render         | tested   |
| `RISK-117` | medium | test-integrity | tested   |
| `RISK-118` | medium | model          | tested   |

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

- unit — `tests/workspace/suites.test.ts` — "every builder registers the shared suites >
  test-pyramid registers the shared shell frame"
- unit — `tests/workspace/suites.test.ts` — "every builder registers the shared suites > rejects a
  spec whose only shell registration is commented out"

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

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | `harness/board/src/commands/audit.ts` checks an `owner-review` ticket's cited record's existence, `ticket` and discussed exit, but not its `treePaths`/`untracked` maps; a record taken before a source edit, or before a sibling write, is accepted as admission evidence, and the maps that exist to catch exactly that are never compared. The untracked `icons/` directory an outside process writes makes a raw hash drift for reasons unrelated to the code. The audit compares the record's `untracked` map beside `treePaths` for an `owner-review` ticket only, so a deliverable added or edited after the gate must red and a record without the map must stay history; a `done` ticket's record is history, present or pruned. |
| Impact       | 4 (Major): a ticket is admitted on a gate run that did not prove the delivered bytes; the record is the review's only evidence, and a clean re-run is the only recovery.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Likelihood   | 3 (Possible): gates run for minutes, siblings and the outside icon writer touch the tree, and a close can quote a record taken before the last edit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Red if       | An `owner-review` ticket cites its own record whose `treePaths` map names a path whose content differs from the checkout and `pnpm board audit` exits 0 (or no reviewer-facing check reports the difference); or the record's `untracked` map drifted after the gate (a changed digest or a path added since) and `pnpm board audit` exits 0, or a record without `untracked` is refused where it is history.                                                                                                                                                                                                                                                                                                                             |
| Mutation     | Replace the drift block after the `owner-review` guard in `citationRefusals` (`harness/board/src/commands/audit.ts` — the `untrackedDrifted`/`drifted` computation and its refusal) with `return []`, so the treePaths/untracked `fails …` cases red at `expect(exit).toBe(1)`; or read `treeReport()` unconditionally (drop the `record.untracked === undefined` guard) so the `passes a record without untracked, because an older record is history` case reds at `expect(exit).toBe(0)` in a checkout that is not a git repository.                                                                                                                                                                                                   |
| Verified     | read, 2026-12-20 (mutation re-derived; seven owner-review cases re-read after the admission-only narrowing)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "passes when the cited record treePaths
  map matches the checkout"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails when a tracked path drifted after
  the gate, naming the path and re-run"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails when a path named in treePaths is
  missing from the checkout"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "passes a matching map while an untracked
  file sits beside it"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "passes a record without treePaths,
  because an older record is history"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails when the untracked map drifted
  after the gate, naming the path"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "passes a record without untracked,
  because an older record is history"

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

### RISK-17 — A root text gate reads an agent scratch file it should ignore

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | The root `oxlint.config.ts` `ignorePatterns` loses `tmp/**`, `.oxfmtrc.json`'s `ignorePatterns` loses its explicit `/tmp/` or names an unanchored `tmp/`, so `oxlint` / `oxfmt --check .` reads a partner's live probe under `tmp/`, or a nested `tmp` directory silently leaves the gate; the file is untracked and outside `treeFingerprint()`, so one agent's `verify` reddens on another agent's timing rather than its own tree. |
| Impact       | 3 (Moderate): a partner's probe reddens `lint` or perturbs a `check-result` record for the whole checkout, and the ticket's verify record cannot be taken until the file is ignored or vanishes; re-running alone recovers once it is gone.                                                                                                                                                                                           |
| Likelihood   | 3 (Possible): probes under `tmp/` are the documented pattern; two agents on one checkout is the ordinary workflow, and the ignore lists are the only guard.                                                                                                                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Red if       | `rootConfig.ignorePatterns` lacks `tmp/**`, the root `.oxfmtrc.json` `ignorePatterns` does not ignore `tmp/probe.mjs`, or a nested `apps/test-pyramid/tmp/probe.mjs` is ignored by them; and the suite is green.                                                                                                                                                                                                                      |
| Mutation     | Remove `'tmp/**'` from the root `oxlint.config.ts` ignores, remove `/tmp/` from `.oxfmtrc.json`'s `ignorePatterns`, or replace `/tmp/` with an unanchored `tmp/` so a nested `tmp` path is ignored; each reds its case.                                                                                                                                                                                                               |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `tests/workspace/root-ignores.test.ts` — "the root oxlint config ignores a tmp/ path"
- unit — `tests/workspace/root-ignores.test.ts` — "the root oxfmt config ignores a tmp/ path"
- unit — `tests/workspace/root-ignores.test.ts` — "the root oxfmt config ignores only the root tmp/,
  not a nested tmp/ path"

### RISK-18 — Concurrent writers allocate the same `order` or undo a move

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | `new` and `place` read a column and then write it; without one lock held across both halves, two `new` filings allocate the same `order`, a `place` that waits on the lock writes a pre-wait ticket snapshot back over a concurrent `move`'s status change, and two concurrent `new` filings of the same title both pass the pre-lock clash check so the second `writeFileSync` overwrites the first's file. The board's queue then has duplicate keys or a silently reversed status, or one filing is lost. |
| Impact       | 4 (Major): the queue order decides which ticket is worked next, an undone status change raises no error, and a lost duplicate-title filing is invisible on the board and unrecoverable because `.devtool/` is untracked; recovery is a hand `place` pass, a re-run of the `move`, or re-filing the lost ticket from scratch.                                                                                                                                                                                 |
| Likelihood   | 3 (Possible): four reviewers filing concurrently on one board is the ordinary workflow, and `move` runs unlocked beside them.                                                                                                                                                                                                                                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Red if       | Two concurrent `new` filings carry the same `order`, a held `new` writes before its lock is released, a `place` that waited writes `backlog` over a `move` to `in-progress` made while it waited, or two concurrent same-title `new` filings both exit `0` and leave one file where one should exit non-zero naming the existing id, a write refused inside the lock leaves `.write.lock` behind, or a dead-pid lock is not recovered.                                                                       |
| Mutation     | Remove `withBoardLock` from `createTicket`, hoist `createTicket`'s clash checks above `withBoardLock`, or hoist `find()` above `withBoardLock` in `placeTicket`; each reds its held-lock case. Or treat a dead-pid lock as live in `harness/board/src/board/lock.ts`, or drop both the `finally` and `process.once('exit')` releases in `withBoardLock`.                                                                                                                                                     |
| Verified     | probe (vitest kanban-write held-lock cases, mutation red then restored green, 2026-12-05)                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board new serialises order
  allocation through the board lock > waits for a held lock before writing a new ticket"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board new serialises order
  allocation through the board lock > waits for the same lock before renumbering a placed column"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board new serialises order
  allocation through the board lock > does not undo a move made while a place waits for the lock"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board new serialises order
  allocation through the board lock > releases the lock when a write inside it is refused"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board new serialises order
  allocation through the board lock > recovers a lock left by a dead process"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board new serialises order
  allocation through the board lock > gives two concurrent filings distinct ascending orders"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board new serialises order
  allocation through the board lock > refuses a concurrent duplicate title instead of overwriting
  the first"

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
| Mutation     | Restore `const listed = tickets;` in `runList()` (`harness/board/src/commands/list.ts`) so the folder filter is skipped.                                                                                              |
| Verified     | read, 2026-12-05                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                |

**Tests**

- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "--stage done lists only the done/
  ticket"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "the unfiltered listing skips archived/
  unless --include-archive is passed"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "--stage done --json omits the
  archived/ ticket"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "--stage done excludes a root-level
  status: done file, with or without --include-archive"

### RISK-26 — The `--cites` report misses a citing ticket or lists archived history

| Field        | Value                                                                                                                                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                                                                            |
| Failure      | `citedTickets` in `harness/board/src/commands/cites.ts` matches a needle case-sensitively, scans something other than `ticket.body`, or `runCites` fails to skip `archived/` by default, so the Code Reviewer's downstream sweep (reviewer step 8) omits a ticket that clearly cites the file or symbol, or presents an archived ticket as live. |
| Impact       | 3 (Moderate): a downstream ticket that must change with the one under review is not seen, so it lands stale and is only caught when someone reads the board by hand.                                                                                                                                                                             |
| Likelihood   | 2 (Unlikely): the scan is a small substring test pinned by the listing suite today.                                                                                                                                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                           |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                |
| Red if       | A ticket whose body names `foo.ts:12` is not listed by `--cites foo.ts`, a symbol-only citation is not found by its symbol, a `done/` ticket is missed, an `archived/` ticket is listed without `--include-archive`, a no-match needle exits non-zero, or `--json` omits the matching rows.                                                      |
| Mutation     | Compare the needle case-sensitively (drop `.toLowerCase()` from `citedTickets` in `harness/board/src/commands/cites.ts`), or include `archived/` by default, so a case reds. Or scan a field other than `ticket.body`, skip `done/` tickets, exit non-zero on a no-match needle, or omit matches from the JSON rows.                             |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                                                                                           |

**Tests**

- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > finds a
  ticket citing foo.ts:12 by the filename fragment --cites foo.ts (RISK-26)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > finds a
  ticket by a symbol-only citation (RISK-26)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > finds a
  done/ ticket (RISK-26)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > hides an
  archived/ ticket by default and shows it with --include-archive (RISK-26)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > prints
  the empty result and exits 0 for a needle with no match (RISK-26)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > emits the
  matching rows as a JSON array (RISK-26)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > refuses a
  listing filter or --audit in the same shape as the own-report reports (RISK-26)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > matches a
  needle case-insensitively (RISK-26)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board cites (RISK-26) > matches
  an uppercase needle against a lowercase body (RISK-26)"

### RISK-27 — The checklist lint certifies an item that proves nothing

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                       |
| Failure      | `lintChecklists` in `harness/board/src/commands/lint/checklist.ts` accepts a bare `## Manual checklist` item with no backticked artifact and no `subjective` tag, or accepts a `subjective` item without its backticked artifact or a `wrong`/`fails` falsifier, so `--lint-checklist` certifies the exact item the reviewer's step 10 must reject. It may also red an explicit empty checklist or a history ticket. |
| Impact       | 3 (Moderate): the Code Reviewer trusts the report as the mechanical half of admission, so a checklist with nothing proving it reaches review as green; the reviewer re-derives the three questions by hand and may miss the bare item.                                                                                                                                                                               |
| Likelihood   | 2 (Unlikely): the three literal rules are small, and the report is a regression target rather than a hand-run habit today.                                                                                                                                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                               |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | A `to-plan`, `todo`, `review` or `owner-review` ticket with a bare checklist item, or a `subjective` item without a backticked artifact or a `wrong`/`fails` falsifier, makes `--lint-checklist` exit 0; or the report flags an explicit empty checklist or a `done/`/`to-analyze` ticket.                                                                                                                           |
| Mutation     | Return `[]` from `lintChecklists`, so every checklist passes; the bare-item, subjective and backtick-marker cases red. The empty and history cases stay green by design. Or drop the empty-checklist/history skip in `lintChecklists` or the backticked-span stripping in `checklistItemReason`.                                                                                                                     |
| Verified     | probe (vitest kanban-audit `--lint-checklist` 12 cases, `return []` mutation red then restored green, 2026-12-05)                                                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  passes an item that names a proving test with a backticked artifact (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  fails a bare item with no artifact or subjective tag, naming the ticket and item (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  fails a subjective item with no backticked artifact (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  passes a subjective item with an artifact and a falsifier (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  fails a subjective item with an artifact but no falsifier (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  passes an explicit empty checklist, blank or `none` (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  ignores a done/ or to-analyze ticket (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  ignores a done/ ticket whose stale status is review (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  fails an item whose falsifier marker sits inside a backticked artifact (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  passes an item whose subjective tag sits inside a backticked artifact (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  does not join a paragraph after a blank line into the last item (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  exits 1 on a --json finding and 0 with [] when clean (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  fails a backticked subjective item with no artifact but a falsifier (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  fails a backticked subjective item with no falsifier (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  passes a backticked subjective item with an artifact and a falsifier (RISK-27)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board lint-checklist (RISK-27) >
  lints a to-plan ticket (RISK-27)"

### RISK-28 — A merge retires a member the Developer already holds

| Field        | Value                                                                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                               |
| Failure      | `assertMergeMember` in `harness/board/src/commands/write/merge.ts` accepts a member whose status is not `to-plan`/`todo` and retires it, so an `in-progress`, `review` or `to-analyze` ticket the Developer already holds is pulled out mid-flight. |
| Impact       | 4 (Major): retiring a member the Developer already holds pulls work out mid-flight; the merge succeeds and the board loses a live ticket.                                                                                                           |
| Likelihood   | 2 (Unlikely): the status check is a small branch and only catches a member outside the two columns.                                                                                                                                                 |
| Tier         | high                                                                                                                                                                                                                                                |
| Requirements | —                                                                                                                                                                                                                                                   |
| Red if       | `merge` retires a member whose status is `in-progress` or `review`, or accepts a `to-analyze` member.                                                                                                                                               |
| Mutation     | Return early from `assertMergeMember` in `harness/board/src/commands/write/merge.ts`, so `refuses a member that is in-progress, writing nothing` reds.                                                                                              |
| Verified     | read, 2026-12-16                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                              |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > refuses a member that is
  in-progress, writing nothing (RISK-28)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > refuses a member that is in review,
  writing nothing (RISK-28)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > refuses a to-analyze merge member
  (RISK-28)"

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
- unit — `tests/workspace/baselines.test.ts` — "test-pyramid has no style baseline outside the
  matrix"

### RISK-34 — The audit admits a foreign, missing or undiscussed gate record

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                    |
| Failure      | `--audit`'s gate-record citation check in `harness/board/src/commands/audit.ts` accepts a record whose `ticket` field names another board id (or a citation of another ticket), accepts an owner-review ticket with no own record or a non-record, or accepts an undiscussed non-zero exit; it may also wrongly refuse a done ticket's pruned record or flag an elided/probe citation as missing. |
| Impact       | 4 (Major): an unreviewed or unproven close is admitted on evidence that belonged to another run, or a legitimate close is blocked; the record is the review's only evidence.                                                                                                                                                                                                                      |
| Likelihood   | 2 (Unlikely): the checks are small and pinned today; a regression takes an edit to the citation walk.                                                                                                                                                                                                                                                                                             |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                              |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                 |
| Red if       | `--audit` exits 0 for a citation of another board ticket, an own-directory record naming another ticket, an owner-review ticket with no own record or a non-record, or an undiscussed non-zero own record; or it refuses a done ticket's pruned record or an elided/probe citation.                                                                                                               |
| Mutation     | Return `[]` from the citation check in `citationRefusals` in `harness/board/src/commands/audit.ts` so every negative case passes, or fail an absent own record for a `done/` ticket so the pruned case reds. Or treat an elided or non-concrete citation as concrete, or refuse a probe-directory citation.                                                                                       |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "passes when the Result cites its own
  existing record"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails when the Result cites another
  board ticket, naming both ids"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails when an own-directory record's
  ticket field names another board id"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails with `missing` when an
  owner-review ticket's own record does not exist"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "passes when a done ticket's own record
  has been pruned"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "ignores an elided citation and a probe
  directory"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails with `missing` when an
  owner-review own record parses but is not a record"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails when a non-zero own record is not
  discussed, and passes when it is"

### RISK-35 — The board reader treats a stray note as a ticket or overwrites one

| Field        | Value                                                                                                                                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                            |
| Failure      | `readAll` in `harness/board/src/board/write.ts` reads a `.md` with no frontmatter (a stray note) or with frontmatter but no `id` as a ticket, so a board command throws or counts it, or `new` in `harness/board/src/commands/write/new.ts` writes over a frontmatter-less file already occupying the canonical path instead of refusing. |
| Impact       | 3 (Moderate): a note left beside the board breaks every command, or a file is silently overwritten; `.devtool/` is untracked, so a lost note has no git recovery.                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): a stray note or a poisoned canonical path takes a hand edit in the features tree.                                                                                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                                                                                                                         |
| Red if       | A `.md` with no frontmatter or no `id` field is read as a ticket (a command throws or the count is wrong), or `new` overwrites a frontmatter-less file at its canonical path instead of refusing with `already exists`.                                                                                                                   |
| Mutation     | Drop the frontmatter/`id` guard from `readAll` in `harness/board/src/board/write.ts` so the stray-note cases throw, or drop the canonical-path existence check from `createTicket` in `harness/board/src/commands/write/new.ts` so it overwrites the note.                                                                                |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "writes a new ticket while a stray note
  sits in the features tree"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "moves an existing ticket while a stray
  note sits in the features tree"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "still skips a file with frontmatter but
  no id field"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "still refuses a new ticket whose
  canonical path a frontmatter-less file occupies"

### RISK-36 — A move stamps or clears `completedAt` by the wrong previous status

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                |
| Failure      | `moveTicket` in `harness/board/src/commands/write/move.ts` reads the folder (`path.basename(path.dirname(ticket.filePath)) === DONE`) instead of the previous `status` for `wasDone`, so a done ticket relocated inside `done` (e.g. from `archived/`) loses its stamp, a move into `done` from another status is not stamped, or a move out of `done` keeps the old stamp.                                          |
| Impact       | 3 (Moderate): the board's completion record is wrong and `done` history misleads; a hand edit recovers, but the wrong value is silent and `.devtool/` is untracked.                                                                                                                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the `status` read is a small branch and the four cases pin it; a regression takes a folder check.                                                                                                                                                                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                               |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | A `move` clears a done ticket's `completedAt` on a relocation inside `done`, does not stamp on entry to `done` from another status, or keeps the stamp on a move out of `done`.                                                                                                                                                                                                                                      |
| Mutation     | Read `path.basename(path.dirname(ticket.filePath)) === DONE` instead of the previous `status` for `wasDone` in `moveTicket` (`harness/board/src/commands/write/move.ts`) (the archived-relocation and archived-leaves cases red), drop the `completedAt` stamp on entry to `done` (the review-stamp case reds), or drop the `else if (wasDone) set('completedAt', '')` clear branch (the clear-from-done case reds). |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "keeps the stamp on a done ticket
  relocated inside done from archived/"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "stamps a review ticket that moves into
  done"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "clears the stamp when a done ticket
  leaves done"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "clears the stamp when a done ticket in
  archived/ leaves done"

### RISK-37 — The style-registry gates stop reading an app's real registry

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Failure      | The style-menu gate's registry reader or the suite-registration gate stops reading an app's real registry, so an app ships a missing style file, a reordered or extra menu id, or a visual-spec registration covering fewer (or more) ids than its registry and the workspace suite stays green.                                                                                                                                                                                                                                            |
| Impact       | 3 (Moderate): a builder's menu or its visual matrix ships divergent from the shared `STYLE_MENU`; the look is wrong or unproven and the gate that should catch it measures a stale or subset shape.                                                                                                                                                                                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): the readers are small scanners pinned on both sides; a regression takes a slice or argument edit.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Red if       | A shipped app is missing `src/styles/<id>.ts` for a `STYLE_MENU` id, its `BY_ID` order differs from `STYLE_MENU`, an app declares a non-menu or out-of-order id, an app with a `visual.spec.ts` does not call `describeStyleBaselines(`, or a registration's `styles:` covers fewer/more ids than the app's registry — and the suite is green; or `visualStyleIds` resolves an unreadable `styles:` argument instead of returning `undefined`.                                                                                              |
| Mutation     | Delete `apps/test-pyramid/src/styles/classic.ts` (the style-file case reds), drop an id from `apps/test-pyramid/src/styles/index.ts`'s `BY_ID` (the order case reds), add a foreign or out-of-order id to an app's registry (the declares-only case reds), replace the visual spec's `styles: STYLES` with a literal subset (the registration case reds), drop the `describeStyleBaselines(` call from an app's visual spec (the feeds case reds), or return `[]` from `visualStyleIds` for an unreadable argument (the fixture case reds). |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `tests/workspace/style-menu.test.ts` — "test-pyramid ships a style file for every id"
- unit — `tests/workspace/style-menu.test.ts` — "test-pyramid registers every id in the house order,
  with no extras"
- unit — `tests/workspace/style-menu.test.ts` — "test-pyramid declares only menu styles, in house
  order"
- unit — `tests/workspace/suites.test.ts` — "test-pyramid feeds its visual spec from the shared
  style loop"
- unit — `tests/workspace/suites.test.ts` — "test-pyramid proves every style its own registry ships"
- unit — `tests/workspace/helpers.test.ts` — "styles-spread.txt resolves as its shape allows"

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

| Field        | Value                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                                                                                                                                                  |
| Failure      | A theme toggled in one builder is not read by the next builder's boot, so the visitor's light/dark choice resets at every cross-builder navigation; the package test proves the toggle writes the key, but not that the other app's boot reads it.                       |
| Impact       | 3 (Moderate): every builder after the first opens in the wrong palette; re-toggling per builder recovers.                                                                                                                                                                |
| Likelihood   | 3 (Possible): every cross-builder navigation reads the same key, and a boot edit that stops reading it reaches all of them.                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                                                                        |
| Red if       | A theme chosen in one builder is not the theme on another builder's page.                                                                                                                                                                                                |
| Mutation     | Add `stored = undefined;` after the `catch` in `initTheme` (`packages/theme/src/theme.ts:31`), so each builder boots from the system preference : the cross-builder site case reds `data-theme`, and the stored-light-over-dark-system mirror case reds `dataset.theme`. |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                   |

**Tests**

- gui — `tests/site/site.spec.ts` — "the theme choice carries across every builder"
- unit — `packages/theme/tests/unit/theme.test.ts` — "stored theme choice over the system
  preference > applies a stored light choice over a dark system preference"

### RISK-44 — A style chosen in one builder does not carry to the next

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                                                                                                                                                                               |
| Failure      | A style picked through the menu in one builder is not read by the next builder's boot, so the viewer's chosen look resets to `classic` on the next builder that ships it; the package tests prove the stored value is written and read in one app, not that a sibling app reads the same shared key. A builder that does not ship the chosen style falls back to `classic` by design. |
| Impact       | 3 (Moderate): the next builder opens in the wrong look; picking the style again recovers.                                                                                                                                                                                                                                                                                             |
| Likelihood   | 3 (Possible): every cross-builder navigation reads the shared key, and a read edit reaches all of them.                                                                                                                                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                     |
| Red if       | A style chosen in one builder is not the style on another builder's page that ships it.                                                                                                                                                                                                                                                                                               |
| Mutation     | Return `undefined` from `readStoredStyleId` in `packages/ui/src/style-state.ts`, so each builder boots on the default style and the page for the source builder that ships the chosen style reds `data-style`.                                                                                                                                                                        |
| Verified     | read, 2026-12-29                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                |

**Tests**

- gui — `tests/site/site.spec.ts` — "the style choice carries across every builder"

### RISK-45 — An unknown path answers 200 instead of 404

| Field        | Value                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                   |
| Failure      | The site's static server returns the 404 page with a 200 status (or another page) for an unknown path, so a visitor and a crawler treat a missing page as present; `verify:dist` proves `dist/404.html` exists, not that it is served with a 404 status. |
| Impact       | 3 (Moderate): a broken URL reads as a live page and search engines may index it; a server fix recovers.                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the fallback is one branch in `harness/serve/src/serve.ts`; a status edit reaches it.                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                                                        |
| Red if       | An unknown path responds 200 instead of the 404 page's 404 status.                                                                                                                                                                                       |
| Mutation     | Change the fallback's `writeHead(404, …)` to `writeHead(200, …)` in `harness/serve/src/serve.ts`, so the response status assertion reds.                                                                                                                 |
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
| Mutation     | Change the `url:` literal in the `face` literal in the generator at `packages/fonts/scripts/build-font.ts:56` from `../fonts/` to `./fonts/`, regenerate with `pnpm --filter @repo/fonts build:fonts`, so the draftsman page requests `/test-pyramid/fonts/…` and the `some('/fonts/')` assertion reds.      |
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

### RISK-51 — The command-trap lint misses a trap or flags the correction it recommends

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | `lintCommands`/`commandFindings` in `harness/board/src/commands/lint/commands.ts` and `sectionLines`/`COMMAND_TRAPS` in `harness/board/src/board/sections.ts` miss a known trap, flag the `Get-Content -Encoding utf8` form it recommends, or treat a blockquote, a prose comparison or a fenced `## ` as a capture or a section end, so `--lint-commands` certifies a spec whose commands cannot run here or reds a clean one.                           |
| Impact       | 3 (Moderate): the Developer trusts the report as the mechanical half of the command-trap rule, so a missed trap reaches the gate as a command that cannot run, and a false positive costs a re-read of a clean ticket.                                                                                                                                                                                                                                    |
| Likelihood   | 2 (Unlikely): each pattern is one table entry and the section read is shared.                                                                                                                                                                                                                                                                                                                                                                             |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Red if       | A Work, Read first or Evidence line with `rg`, the arg-dropping `pnpm --filter … -- ` form, `Get-Date -Format '…Z'`, a `*>`/`>` redirect target or an unqualified `Get-Content`/`Set-Content` is not reported; the `-Encoding utf8` correction, a blockquote, `count > 5`, a fenced `## ` before a trap line, or a clean ticket is reported; or `--json` omits the row, or a `pnpm exec vitest run <member path>` in Work or Read first is not reported.  |
| Mutation     | Make `sectionLines` in `harness/board/src/board/sections.ts` break on the first `## ` regardless of fences (the fenced-trap case reds), return the content pattern in `COMMAND_TRAPS` to `/\b(?:Get\|Set)-Content\b/u` (the corrected-form case reds), or drop the `Get-Content` entry from `COMMAND_TRAPS` (the trap case reds). Or drop the `pnpm exec vitest run <member path>` entry from `COMMAND_TRAPS`, or loosen the redirect pattern to any `>`. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) >
  flags the Get-Content trap and names its section and line"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) >
  passes a Select-String or grep proof and a clean ticket"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) >
  passes the corrected Get-Content/Set-Content encoding form it recommends"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) >
  still reads Work after a fenced heading"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) > does
  not flag a blockquote or a prose comparison as a redirect"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) >
  emits one row per finding as JSON and exits 1"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) >
  ignores a done/ or archived/ ticket"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) >
  flags a root vitest run of a member spec in Work"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-commands (RISK-51) >
  passes the same line in Evidence"

### RISK-52 — The Read-first lint misses a Work input or judges prose

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Failure      | `lintReadFirst` in `harness/board/src/commands/lint/read-first.ts` and `workSteps`/`isWorkPath`/`isSymbolToken` in `harness/board/src/board/sections.ts` miss a Work path or symbol, treat a nested bullet as a new step, end a section at a fenced `## `, exempt a lone test path, or flag a `RISK-*`/`REQ-*` id, a prose word or a glob, so `--lint-read-first` passes an incomplete spec or reds the live board with non-inputs.                                                                                            |
| Impact       | 3 (Moderate): the report is the mechanical half of the spec-completeness rule, so a missed input reaches review as a missing Read first, and a false positive drowns the real findings.                                                                                                                                                                                                                                                                                                                                        |
| Likelihood   | 2 (Unlikely): each predicate is a small pure branch pinned by one spec.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Red if       | A Work file absent from Read first is not reported; a symbol in a file Read first gives is reported; a test path is exempt without a same-step non-test file; a fenced `## ` truncates the section; an indented bullet starts a step; a `RISK-*`/`REQ-*` id, a capitalized prose word or a glob is reported; or `--json` omits the row.                                                                                                                                                                                        |
| Mutation     | Restore `WORK_ITEM` in `harness/board/src/board/sections.ts` to `/^\s*(?:\d+\.\|[-*+])\s+/u` (the nested-bullet case reds), restore the unconditional `isTestPath` skip in `harness/board/src/commands/lint/read-first.ts` (the lone-test case reds), stop comparing Work inputs with Read first (the absent-file and lone-symbol cases red), or treat a `RISK-*`/`REQ-*` id, a prose word or a glob as a Work input (the span case reds). Or make `sectionLines` end at a fenced `## `, or omit `missing` from the JSON rows. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

**Tests**

- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) >
  flags a Work file absent from Read first, naming both"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) >
  passes a symbol in a file Read first already names"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) >
  exempts a test path only when the step names a file Read first gives"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) >
  reads Read first after a fenced heading"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) >
  keeps an indented bullet in its parent step"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) >
  stays silent for the RISK-52 span"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) >
  flags a symbol with no file named in Read first"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) >
  emits { id, work, missing } as JSON and exits 1"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) >
  passes a clean ticket"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-read-first (RISK-52) >
  refuses a combining flag in the same shape as the other reports"

### RISK-55 — The process-stats report misreads size, reviews, merges or duration

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Failure      | `buildStats`/`sizeStats`/`gateDurationMs`/`reviewRoundStats`/`mergeStats`/`flakeStats` in `harness/board/src/commands/stats.ts` counts a superseded merge member as a delivered ticket, reads the size from the wrong label, misses a `## Dev lead review` heading, counts a `## Dev lead review` or `## Superseded` heading quoted in a fenced example as a real section, reads a `Merged into` example quoted in a fence as the umbrella of the real trailing close, treats a pruned gate record as a zero-duration sample, or counts a table cell instead of a ledger row, so `--stats` reports a number the board and records do not back.                      |
| Impact       | 2 (Minor): the stats are descriptive, so a wrong number misleads the process review rather than shipping a defect; re-reading the raw records recovers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Likelihood   | 2 (Unlikely): each figure is one pure reader pinned by a fixture case.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Red if       | A superseded member is counted as delivered or in the review histogram, or a fenced `## Superseded`/`## Dev lead review` example retires a ticket or adds a round, or a fenced `Merged into` example is counted as the umbrella instead of the real trailing close (two members into one umbrella report two); the `size:s` mean is 1500 (record-average) instead of 2250 (mean of per-ticket totals); a missing record is a zero sample instead of a gap; a review heading is not counted; a merge member not named as retired; the three-row ledger reports its cells (fifteen rows) or a distinct count the ledger does not back; or `--json` omits the figures. |
| Mutation     | Flatten the ledger rows back into their cells (the three-row ledger reports fifteen rows), count a heading inside a fence as a section (the fenced cases red), read the merge umbrella from the raw body (the fenced-fake merge case reds), or count a missing record as a zero-duration sample (the gap case reds).                                                                                                                                                                                                                                                                                                                                                |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

**Tests**

### RISK-57 — A deep-import rule exempts a tool or app named like a package

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Failure      | `no-deep-imports-into-packages` / `no-deep-imports-from-app-or-tool` in `oxcruise.config.ts` exempts a tool or app named exactly like a package from that package's internals, or loses the packages' own same-package exemption.                                                                                                                                                                                                    |
| Impact       | 2 (Minor): `pnpm boundaries` stays green over a real deep import, so the boundary is a silent false negative rather than a broken build; re-reading the config and a fixture recovers.                                                                                                                                                                                                                                               |
| Likelihood   | 2 (Unlikely): no tool or app shares a package name today, so the collision is latent until a `tools/<name>` or `apps/<name>` matches a `packages/<name>`.                                                                                                                                                                                                                                                                            |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | A `tools/probe-config` (or `apps/builder`) importing `packages/builder/src/deep-import-probe.ts` passes, a `packages/other` sibling import flags, a cross-package deep import passes, or a package entry-point import flags.                                                                                                                                                                                                         |
| Mutation     | Collapse the two deep-import `forbid` rules (`no-deep-imports-into-packages` and `no-deep-imports-from-app-or-tool`) back into one `from` over all three tiers keyed on `{c1}` so the named-tool and named-app cases pass, key the package exemption off the target name so a sibling import flags, or drop the public-entry exclusions from the `to.path` list of `no-deep-imports-from-app-or-tool` so the entry-point case flags. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

### RISK-60 — A backlog ticket leaves the owner's intent column

| Field        | Value                                                                                                                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                             |
| Failure      | `moveTicket` in `harness/board/src/commands/write/move.ts` accepts a move of a ticket whose current status is `backlog` to another status, so an agent or Planner can pull the owner's shelved work into `to-analyze` and it is analysed against explicit intent. |
| Impact       | 3 (Moderate): the Planner's queue is wrong — work the owner parked is pulled into analysis; recovering means moving the tickets back to `backlog` and discarding the analysis done on them.                                                                       |
| Likelihood   | 2 (Unlikely): the move guard refuses every backlog exit today; the trigger is an edit that drops or bypasses `assertBacklogExit`.                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                                                                            |
| Requirements | —                                                                                                                                                                                                                                                                 |
| Red if       | A `move` of a ticket whose current status is `backlog` to any status other than `backlog` is accepted and the ticket leaves `backlog`.                                                                                                                            |
| Mutation     | Remove the `assertBacklogExit(ticket, previousStatus, status)` call in `moveTicket` (`harness/board/src/commands/write/move.ts:61`), so a backlog ticket can be moved to another column.                                                                          |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                            |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board move refuses every backlog
  exit > refuses a move from backlog to to-analyze and leaves the ticket in place (RISK-60)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board move refuses every backlog
  exit > refuses a move from backlog to todo, the Planner promotion path (RISK-60)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board move refuses every backlog
  exit > refuses a move from backlog to done with a review heading (RISK-60)"

### RISK-63 — A root text gate reads the external `.github` runtime or hides its source

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                    |
| Failure      | The root `oxlint.config.ts` `ignorePatterns` loses `'.github/**'` or `.oxfmtrc.json`'s `ignorePatterns` loses `/.github/**`, so `oxlint` / `oxfmt --check .` reads the external modernize runtime and reddens the root text gates for the whole checkout; or a `.github/**` file becomes tracked while the broad ignores still cover it, so the gate hides source it should lint. |
| Impact       | 3 (Moderate): a partner runtime or a tracked source file reddens or escapes `lint` and `format:check`; re-adding the ignore or untracking the path recovers.                                                                                                                                                                                                                      |
| Likelihood   | 2 (Unlikely): a config edit or a new tracked file under `.github/`; the runtime is not ours and holds zero tracked files today.                                                                                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                            |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                 |
| Red if       | `rootConfig.ignorePatterns` lacks `.github/**`, the root `.oxfmtrc.json` `ignorePatterns` does not ignore that runtime path, or `git ls-files .github` is non-empty, and the suite is green.                                                                                                                                                                                      |
| Mutation     | Remove `'.github/**'` from the root `oxlint.config.ts` `ignores`, remove `/.github/**` from `.oxfmtrc.json`'s `ignorePatterns`, or make a `.github/**` file tracked while the broad ignores remain; each reds its case.                                                                                                                                                           |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `tests/workspace/root-ignores.test.ts` — "the root oxlint config ignores the runtime path"
- unit — `tests/workspace/root-ignores.test.ts` — "the root oxfmt config ignores the runtime path"
- unit — `tests/workspace/root-ignores.test.ts` — ".github holds zero tracked files, so the broad
  ignore hides no source"

### RISK-64 — The scoped test-record rule disappears from the agent definitions

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | A future edit to `developer.md` or `code-reviewer.md` drops the scoped `test` record rule — that a scoped record is closure evidence only when its selection logic is sound and a full record at the same `head` is the baseline — so the agent loses the guidance and wastes rounds re-deriving it or re-running a bounced record; the closure-evidence outcome itself is gated separately (`RISK-harness-gate-22`). |
| Impact       | 2 (Minor): the agent re-reads the rule or re-runs the gate; no task is blocked and no closure ships unproven.                                                                                                                                                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): the rule is prose in two definition files; a deliberate edit that removes it reaches it, and no ordinary user path writes those files.                                                                                                                                                                                                                                                                  |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Red if       | `developer.md` step 7 no longer states the scoped-run rule and the full baseline at the same `head`, or `code-reviewer.md` step 7 no longer admits a scoped record only with its scope and full baseline, and nothing reds.                                                                                                                                                                                           |
| Mutation     | Delete the scoped-record sentences from `.opencode/agents/developer.md` step 7 (or the matching paragraph from `code-reviewer.md` step 7); no case reds, and the closure check still blocks a scoped record with no full baseline.                                                                                                                                                                                    |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                                                                                              |

**Tests**

### RISK-65 — A ticket body pastes a board snapshot as a premise

| Field        | Value                                                                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                           |
| Failure      | A ticket body states a board count (`N tickets in to-plan`) or a board column with a nearby numeral as a premise, so the ticket's reasoning is stale as soon as the board moves and the analysis pursues work the board no longer holds. |
| Impact       | 3 (Moderate): a ticket is built on a snapshot that is stale on arrival; the analysis done against it can pursue work the board no longer holds, and re-reading the board recovers.                                                       |
| Likelihood   | 3 (Possible): writing a ticket body with a pasted count is an ordinary path, and the advisory lint catches it only when it is run.                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                                        |
| Red if       | A ticket body in `## Goal`–`## Assumptions` carries a board-count phrase, or a board column with a nearby numeral, and `pnpm board lint-premises` exits 0.                                                                               |
| Mutation     | Return `undefined` from `premiseReason` in `harness/board/src/commands/lint/premises.ts`, so every pasted count is reported clean.                                                                                                       |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                   |

**Tests**

- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-premises (RISK-65) >
  flags a pasted board count in Goal, naming the ticket and the line"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-premises (RISK-65) >
  flags a column with a nearby numeral without a ticket count"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-premises (RISK-65) >
  flags a ticket-count phrase without a board column"
- unit — `harness/board/tests/unit/kanban-lint.test.ts` — "pnpm board lint-premises (RISK-65) >
  emits { id, item, reason } as JSON and exits 1"

### RISK-66 — The Planner definition loses the owner's no-backlog rule

| Field        | Value                                                                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                         |
| Failure      | An edit to `.opencode/agents/planner.md` drops the "Never move a `backlog` ticket" constraint, so the Planner definition drifts from the owner's rule and a reader or agent loses the guidance; the move itself is gated by `RISK-60`. |
| Impact       | 2 (Minor): the agent re-reads the definition or re-derives the rule and wastes a round; no task is blocked and the board guard still refuses a backlog exit.                                                                           |
| Likelihood   | 2 (Unlikely): a deliberate edit to one bullet in a definition file; no ordinary path writes `planner.md`.                                                                                                                              |
| Tier         | low                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                      |
| Red if       | The `## Constraints` section no longer states the no-backlog rule, and no case reds.                                                                                                                                                   |
| Mutation     | Delete the "Never move a `backlog` ticket." bullet from `.opencode/agents/planner.md`; no case currently reds (the `tests/workspace/planner-policy.test.ts` guard was deleted in `65a32e54`).                                          |
| Verified     | read, 2026-12-20                                                                                                                                                                                                                       |
| Status       | low_risk                                                                                                                                                                                                                               |

**Tests**

### RISK-67 — The ticket skill loses the board-snapshot rule

| Field        | Value                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                         |
| Failure      | An edit to `.agents/skills/kanban-write-ticket/SKILL.md` drops the board-state rule, so the skill loses the guidance and ticket writers waste rounds re-deriving it; the pasted-premise outcome is gated by `RISK-65`. |
| Impact       | 2 (Minor): the skill loses the guidance and the agent re-derives it; no ticket is wrong while `pnpm board lint-premises` reports the pasted premise.                                                                   |
| Likelihood   | 2 (Unlikely): a deliberate skill edit reaches it; no ordinary path writes the skill.                                                                                                                                   |
| Tier         | low                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                      |
| Red if       | The `## Point, don't paste` section no longer states the board-state rule, and no case reds.                                                                                                                           |
| Mutation     | Delete the "Board state is transient too" paragraph from `.agents/skills/kanban-write-ticket/SKILL.md`; no case currently reds (the `tests/workspace/ticket-skill-policy.test.ts` guard was deleted in `65a32e54`).    |
| Verified     | read, 2026-12-21                                                                                                                                                                                                       |
| Status       | low_risk                                                                                                                                                                                                               |

**Tests**

### RISK-68 — The merge-candidate listing reports a non-mergeable member or misses a live pair

| Field        | Value                                                                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                |
| Failure      | `isMergeCandidate` in `harness/board/src/commands/merge-candidates.ts` reports a ticket outside the live `to-plan`/`todo` columns (an `in-progress`, `review` or `done` member), or omits a `todo` or `to-plan` + `todo` pair, so Planning is handed a group it must not merge or misses one it can. |
| Impact       | 3 (Moderate): Planning must refuse a reported group or misses a mergeable pair; re-running the advisory recovers.                                                                                                                                                                                    |
| Likelihood   | 2 (Unlikely): the two-column predicate is a small status check.                                                                                                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                                                               |
| Requirements | —                                                                                                                                                                                                                                                                                                    |
| Red if       | `--merge-candidates` fails to list a `todo` pair or a `to-plan` + `todo` pair, or lists an `in-progress` or `to-analyze` pair, or the report keeps a `size:m` member, a member named in another ticket's Preconditions, or a lone sub-m ticket, or omits the union risk/test-gap labels.             |
| Mutation     | Narrow `isMergeCandidate` to `to-plan`, so `groups two sub-m todo tickets that share an area (RISK-28)` reds. Or widen `isMergeCandidate` to every status, or drop the size/Preconditions filter or the union-label collection.                                                                      |
| Verified     | read, 2026-12-16                                                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board merge-candidates
  (RISK-28) > groups two sub-m todo tickets that share an area (RISK-28)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board merge-candidates
  (RISK-28) > groups a to-plan ticket with a todo ticket that share an area (RISK-28)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board merge-candidates
  (RISK-28) > does not report an in-progress pair (RISK-28)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board merge-candidates
  (RISK-28) > does not report a to-analyze pair (RISK-28)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board merge-candidates
  (RISK-28) > groups two sub-m tickets that share an area and lists the union risk and test-gap
  labels (RISK-28)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board merge-candidates
  (RISK-28) > excludes a member sized m from the group (RISK-28)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board merge-candidates
  (RISK-28) > excludes a member named in another ticket’s Preconditions (RISK-28)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board merge-candidates
  (RISK-28) > does not report a lone sub-m ticket (RISK-28)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board merge-candidates
  (RISK-28) > lists the pair in the text report and omits the barred member (RISK-28)"

### RISK-69 — A move or new into `to-plan` skips the one-size-label guard

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                      |
| Failure      | `assertPlanSized` is dropped from `moveTicket`/`createTicket` (`harness/board/src/commands/write/`), so a `move` or `new` into `to-plan` stores a ticket without exactly one `size:*` label, accepts two size labels, or re-checks the size when leaving `to-plan`.                                                                                                                                        |
| Impact       | 3 (Moderate): Planning receives an unsized or multiply sized ticket; a board edit and move recover.                                                                                                                                                                                                                                                                                                        |
| Likelihood   | 2 (Unlikely): the guard is a small check on one transition.                                                                                                                                                                                                                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                     |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                          |
| Red if       | A `move`/`new` into `to-plan` without exactly one `size:*` label is accepted, a two-label `to-plan` move is accepted, or a move out of `to-plan` is refused for its size.                                                                                                                                                                                                                                  |
| Mutation     | Drop the `assertPlanSized` call from `moveTicket` in `harness/board/src/commands/write/`, so `refuses a move to to-plan without one size label (RISK-28)` reds. Or drop `assertPlanSized` from `createTicket` in `harness/board/src/commands/write/new.ts`; or call `assertPlanSized` outside the `status === 'to-plan'` guard in `moveTicket`, so moves out of `to-plan` without rechecking the size red. |
| Verified     | read, 2026-12-16                                                                                                                                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board move guards the to-plan size
  (RISK-28) > refuses a move to to-plan without one size label (RISK-28)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board move guards the to-plan size
  (RISK-28) > moves to to-plan with one size label and keeps its order (RISK-28)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board move guards the to-plan size
  (RISK-28) > refuses a move to to-plan with two size labels (RISK-28)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board move guards the to-plan size
  (RISK-28) > refuses a new ticket in to-plan without one size label (RISK-28)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board move guards the to-plan size
  (RISK-28) > creates a new ticket in to-plan with a size label (RISK-28)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board move guards the to-plan size
  (RISK-28) > moves out of to-plan without rechecking the size (RISK-28)"

### RISK-70 — Merging a `todo` member is refused while the column head is unclaimed

| Field        | Value                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                 |
| Failure      | `assertMergeMember` is narrowed to `to-plan`, so a `todo` member that is safe to merge is refused, including the head of the column that the Planner runs before the Developer is dispatched to pick. |
| Impact       | 3 (Moderate): a mergeable group is refused and has to be merged again after a fix; no work is lost.                                                                                                   |
| Likelihood   | 2 (Unlikely): the predicate is a small status check.                                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                                |
| Requirements | —                                                                                                                                                                                                     |
| Red if       | A `todo` member, head or not, is refused by `merge`.                                                                                                                                                  |
| Mutation     | Narrow `assertMergeMember` to `to-plan` in `harness/board/src/commands/write/merge.ts`, so `merges a todo member that is not the head, retiring it (RISK-28)` reds.                                   |
| Verified     | read, 2026-12-16                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > merges a todo member that is not
  the head, retiring it (RISK-28)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > merges a todo member that is the
  head of todo, retiring it (RISK-28)"

### RISK-71 — An app drops the canvas-pointer kit or re-declares the editor-host contract

| Field        | Value                                                                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                          |
| Failure      | An app source declares its own editor-host contract (`EditorHost` or a local copy of `EditorHandlers`/`EditableApp`), or its `src/editor/pointer.ts` drops the `@repo/ui` canvas-pointer kit import/call, so a second press-dispatch skeleton or host contract silently returns.        |
| Impact       | 3 (Moderate): one builder drifts from the shared editor chassis; the divergence is invisible until the editors are compared or a trap fixed in the kit misses that app.                                                                                                                 |
| Likelihood   | 2 (Unlikely): every app uses the kit today and the gate's negative cases keep the scanner failing; a manual editor edit is the path in.                                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                                                                                                  |
| Requirements | —                                                                                                                                                                                                                                                                                       |
| Red if       | An app source declares `EditorHost` or a local `EditorHandlers`/`EditableApp`, or `src/editor/pointer.ts` lacks the `createCanvasPointer` import from `@repo/ui` or a kit call.                                                                                                         |
| Mutation     | Delete the `createCanvasPointer` import from `apps/test-pyramid/src/editor/pointer.ts`, or comment out its call, so the pointer case reds. Or declare a local `EditorHost`, `EditorHandlers` or `EditableApp` in an app source (for example `apps/test-pyramid/src/editor/pointer.ts`). |
| Verified     | read, 2026-12-16                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tests/workspace/canvas-pointer.test.ts` — "RISK-71 every app dispatches presses through
  the @repo/ui canvas-pointer kit > test-pyramid imports createCanvasPointer from @repo/ui in
  src/editor/pointer.ts"
- unit — `tests/workspace/canvas-pointer.test.ts` — "RISK-71 every app dispatches presses through
  the @repo/ui canvas-pointer kit > apps/test-pyramid/src/editor/pointer.ts declares no local
  editor-host contract"
- unit — `tests/workspace/canvas-pointer.test.ts` — "RISK-71 every app dispatches presses through
  the @repo/ui canvas-pointer kit > rejects a comment-only kit import and a deep import"
- unit — `tests/workspace/canvas-pointer.test.ts` — "RISK-71 every app dispatches presses through
  the @repo/ui canvas-pointer kit > rejects a hand-declared editor-host contract"

### RISK-73 — The root oxlint config stops extending the portable factory base

| Field        | Value                                                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                   |
| Failure      | The root `oxlint.config.ts` stops composing the portable factory base or changes its categories, plugins or limits, so the root lint pass silently weakens while the workspace suite stays green.                                                                |
| Impact       | 3 (Moderate): a root config or workspace conformance file stops being guarded; the config edit is recovered directly.                                                                                                                                            |
| Likelihood   | 2 (Unlikely): the root config calls the factory today; replacing that call with a hand-written base is deliberate.                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                           |
| Requirements | —                                                                                                                                                                                                                                                                |
| Red if       | `rootConfig.categories`, `rootConfig.plugins`, `rootConfig.rules.complexity` or `rootConfig.rules['max-params']` differs from `strictConfig()`.                                                                                                                  |
| Mutation     | In `oxlint.config.ts`, replace the `strictConfig(...)` call with a hand-written config whose `categories.nursery` is `'error'` and whose `plugins` omits `'oxc'`; the base-defaults case reds at `expect(rootConfig.categories).toStrictEqual(base.categories)`. |
| Verified     | read, 2026-12-20                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                           |

**Tests**

- unit — `tests/workspace/oxlint-config.test.ts` — "RISK-73 / RISK-74 the root oxlint config extends
  the portable factory base > extends the portable factory defaults with the type-aware option"

### RISK-74 — The root oxlint config loses the type-aware or unused-disable linter option

| Field        | Value                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                         |
| Failure      | The root `oxlint.config.ts` drops `options: { typeAware: true }` or `reportUnusedDisableDirectives: 'error'`, so the root lint pass silently runs without type-aware rules or lets an unused disable stay green while the workspace suite stays green. |
| Impact       | 3 (Moderate): type-aware rules stop guarding root files or an unused disable stays green; the config edit is recovered directly.                                                                                                                       |
| Likelihood   | 2 (Unlikely): the option is one line in the root config today; an edit that drops it is deliberate.                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                                                                                      |
| Red if       | `rootConfig.options` is not `{ typeAware: true, reportUnusedDisableDirectives: 'error' }`.                                                                                                                                                             |
| Mutation     | Remove `typeAware: true` or `reportUnusedDisableDirectives: 'error'` from the `strictConfig` options in `oxlint.config.ts`; the base-defaults case reds at `expect(rootConfig.options).toStrictEqual(...)`.                                            |
| Verified     | read, 2026-12-20                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tests/workspace/oxlint-config.test.ts` — "RISK-73 / RISK-74 the root oxlint config extends
  the portable factory base > extends the portable factory defaults with the type-aware option"

### RISK-75 — The root oxlint config's documented rule exceptions drift

| Field        | Value                                                                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                  |
| Failure      | The root `oxlint.config.ts` drops a carried-forward documented rule-off or adds an undocumented off rule, so the root lint pass silently gains or loses a rule exception while the workspace suite stays green. |
| Impact       | 3 (Moderate): a rule stops guarding a root file or an exception hides a finding; the config edit is recovered directly.                                                                                         |
| Likelihood   | 2 (Unlikely): the off-rule list is a documented one-file list; an edit is deliberate.                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                          |
| Requirements | —                                                                                                                                                                                                               |
| Red if       | The root config's `'off'` rules differ from the documented list.                                                                                                                                                |
| Mutation     | Remove `'oxc/no-async-await': 'off'` from `rules` in `oxlint.config.ts`; the exception case reds at `toStrictEqual(EXPECTED_OFF_RULES)`.                                                                        |
| Verified     | read, 2026-12-20                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                          |

**Tests**

- unit — `tests/workspace/oxlint-config.test.ts` — "RISK-75 the root oxlint config carries the
  documented rule exceptions > carries every documented rule exception and no other off rule"

### RISK-76 — The root oxlint config's console overrides drift

| Field        | Value                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                           |
| Failure      | The root `oxlint.config.ts` drops a documented console override or adds an undocumented override, so an override disappears or a new one silently disables a rule for a root file while the workspace suite stays green. |
| Impact       | 3 (Moderate): a rule stops guarding a root file or an exception hides a finding; the config edit is recovered directly.                                                                                                  |
| Likelihood   | 2 (Unlikely): the two console overrides are documented entries; an edit is deliberate.                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                        |
| Red if       | The root config's `overrides` list differs from the two documented `no-console` overrides.                                                                                                                               |
| Mutation     | Remove the `**/src/index.ts` `no-console` override from `overrides` in `oxlint.config.ts`; the overrides case reds at `toStrictEqual(EXPECTED_OVERRIDES)`.                                                               |
| Verified     | read, 2026-12-20                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                   |

**Tests**

- unit — `tests/workspace/oxlint-config.test.ts` — "RISK-76 the root oxlint config carries the
  console overrides > carries the two console overrides and no e2e globals block"

### RISK-77 — The root oxlint config's ignore patterns drift

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | The root `oxlint.config.ts` drops an ignore pattern for a still-ignored path (`packages/fonts/scripts/dist/**`), a build or test output, `tmp/` or `.github/**`, or adds one such as `apps/**`, `packages/**` or `tools/**`, so the root lint pass silently stops covering app, package or tool source or reaches a path it should ignore while the workspace suite stays green. |
| Impact       | 3 (Moderate): an app, package, tool, root config or workspace conformance file stops being guarded, or a live probe in `tmp/` reddens the gate; the config edit is recovered directly.                                                                                                                                                                                           |
| Likelihood   | 2 (Unlikely): the ignore list is a small documented list; an edit is deliberate.                                                                                                                                                                                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                           |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                |
| Red if       | The root config's `ignorePatterns` list differs from the documented still-ignored paths (`packages/fonts/scripts/dist/**`), outputs, `tmp/` and `.github/**` ignores, or includes `apps/**`, `packages/**` or `tools/**`.                                                                                                                                                        |
| Mutation     | Remove `'tmp/**'` from `ignores` in `oxlint.config.ts`; the ignores case reds at `toStrictEqual(EXPECTED_IGNORES)`.                                                                                                                                                                                                                                                              |
| Verified     | read, 2026-12-20                                                                                                                                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                           |

**Tests**

- unit — `tests/workspace/oxlint-config.test.ts` — "RISK-77 the root oxlint config ignores the
  documented paths > ignores root tiers, tmp/ and the external .github runtime"

### RISK-78 — A package or harness member re-declares a compiler option and drifts

| Field        | Value                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                        |
| Failure      | A package or harness member `tsconfig.json` re-declares a compiler option outside its pinned exemption alongside the preset, so that member's source is checked under a weaker option and a type error slips through. |
| Impact       | 3 (Moderate): one member's source tier is checked with a weaker option; a type error slips through and the editor and gate disagree.                                                                                  |
| Likelihood   | 2 (Unlikely): every package and harness member extends a preset today, and the only intentional re-declarations are the pinned maps.                                                                                  |
| Tier         | medium                                                                                                                                                                                                                |
| Requirements | —                                                                                                                                                                                                                     |
| Red if       | A package or harness member `tsconfig.json` declares a `compilerOptions` key other than its pinned map (`board`/`gate`/`workspace-state`'s `allowImportingTsExtensions`).                                             |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `packages/theme/tsconfig.json` (the package case reds), or to `harness/board/tsconfig.json` (the harness board case reds).                                          |
| Verified     | read, 2026-12-21                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                |

**Tests**

- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "package tsconfigs > theme extends a
  shared preset with only its pinned compilerOptions: RISK-78"
- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "harness tsconfigs > board extends the
  node preset with only its pinned compilerOptions: RISK-78"
- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "harness tsconfigs > workspace-state
  extends the node preset with only its pinned compilerOptions: RISK-78"

### RISK-79 — An app-meta identity field ships under the wrong name

| Field        | Value                                                                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                           |
| Failure      | An app's `title`, `pageTitle`, `canvasLabel` or `toolbarLabel` is copied from another app or swapped; the identity gate reads only `id`, `fileBase` and `canvasId`, so the page heading, tab title or toolbar label ships under the wrong name. |
| Impact       | 2 (Minor): a visible label or page title is wrong; a code fix and rebuild recover, no core flow is blocked.                                                                                                                                     |
| Likelihood   | 2 (Unlikely): the scaffold copies the fields and the apps are hand-edited; a copy-paste is the usual path.                                                                                                                                      |
| Tier         | low                                                                                                                                                                                                                                             |
| Requirements | —                                                                                                                                                                                                                                               |
| Red if       | An app's `title`, `pageTitle`, `canvasLabel` or `toolbarLabel` is another app's or does not match the app's own identity.                                                                                                                       |
| Mutation     | Change `title` in `apps/shift-left-right/src/app-meta.ts` to `'Test Pyramid'`.                                                                                                                                                                  |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                |
| Status       | low_risk                                                                                                                                                                                                                                        |

**Tests**

### RISK-80 — An app re-inlines compilerOptions and strictness drifts

| Field        | Value                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                    |
| Failure      | An app re-declares `compilerOptions` in its root tsconfig, so its strictness drifts from every other builder.     |
| Impact       | 3 (Moderate): one app is checked under different rules; a type error can pass in that app and fail in the others. |
| Likelihood   | 2 (Unlikely): the gate reads every app root and the scaffold emits the chain.                                     |
| Tier         | medium                                                                                                            |
| Requirements | —                                                                                                                 |
| Red if       | An app's `tsconfig.json` declares `compilerOptions`.                                                              |
| Mutation     | Add `"compilerOptions": { "strict": false }` to `apps/test-pyramid/tsconfig.json`.                                |
| Verified     | read, 2026-12-19                                                                                                  |
| Status       | tested                                                                                                            |

**Tests**

- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "app tsconfigs > test-pyramid extends the
  shared preset without re-declaring compilerOptions"

### RISK-81 — A builder's shell spec stops calling the shared suite

| Field        | Value                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                              |
| Failure      | An app's `tests/e2e/shell.spec.ts` no longer calls `describeShellFrame`, so the builder loses the shared frame check while the rest of its suite stays green.                               |
| Impact       | 3 (Moderate): the shell chrome can ship bare (the 2026-11-01 mindset failure) and no test names it.                                                                                         |
| Likelihood   | 2 (Unlikely): the gate runs over every app and the scaffold emits the spec.                                                                                                                 |
| Tier         | medium                                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                                           |
| Red if       | An app has no `tests/e2e/shell.spec.ts`, or its shell spec does not contain `describeShellFrame(`.                                                                                          |
| Mutation     | Delete the `describeShellFrame(` call from `apps/test-pyramid/tests/e2e/shell.spec.ts`. Or delete `apps/test-pyramid/tests/e2e/shell.spec.ts`, so the same cited case reds at `existsSync`. |
| Verified     | read, 2026-12-11                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                      |

**Tests**

- unit — `tests/workspace/contract/app-e2e-shell.test.ts` — "RISK-81 every builder registers the
  shared shell suite > test-pyramid has a shell spec calling describeShellFrame"

### RISK-82 — The scaffold's shell template stops calling the shared suite

| Field        | Value                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                 |
| Failure      | The scaffold's `tests/e2e/shell.spec.ts` template stops calling `describeShellFrame`, so a freshly scaffolded builder ships without the shared frame check and fails the app gate only after someone edits it. |
| Impact       | 3 (Moderate): the next builder starts broken and the scaffold's promises are false; a manual repair is needed.                                                                                                 |
| Likelihood   | 2 (Unlikely): the template test reads the templates and two prior drifts are recorded.                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                              |
| Red if       | The scaffold's shell spec template does not contain `describeShellFrame(`.                                                                                                                                     |
| Mutation     | Remove `describeShellFrame(` from `tools/builder-scaffold/template-builder/tests/e2e/shell.spec.ts.tmpl`.                                                                                                      |
| Verified     | read, 2026-12-19                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                         |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-82 the scaffold follows
  the current app pattern > registers the shared shell suite"

### RISK-83 — An app declares its identity twice

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                    |
| Failure      | An app ships two `app-meta` declarations, so the identity the scaffold and the config-contract gate read is ambiguous and one copy wins by import order. |
| Impact       | 3 (Moderate): the app's identity is unreadable or the wrong copy is used; a code fix and rebuild recover.                                                |
| Likelihood   | 2 (Unlikely): the scaffold writes one declaration; a hand copy or a rename reaches the second.                                                           |
| Tier         | medium                                                                                                                                                   |
| Requirements | —                                                                                                                                                        |
| Red if       | Two declarations export the same `APP_META` identity fields.                                                                                             |
| Mutation     | Add a second `apps/test-pyramid/src/app-meta-2.ts` exporting another `APP_META`.                                                                         |
| Verified     | probe (a second `APP_META` export reds the new case), 2026-12-04                                                                                         |
| Status       | tested                                                                                                                                                   |

**Tests**

- unit — `tests/workspace/contract/app-meta.test.ts` — "RISK-83 one app-meta per builder >
  test-pyramid declares APP_META exactly once"

### RISK-84 — The rendered scaffold risks ledger goes off-scheme

| Field        | Value                                                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                    |
| Failure      | The scaffold's rendered `tests/RISKS.md` no longer declares six risks mapping one-to-one to `REQ-app-<name>-01..05` plus `REQ-07`, so a freshly scaffolded builder ships a ledger that no longer maps its requirements and the suite stays green. |
| Impact       | 3 (Moderate): the next builder starts with a broken ledger; a manual repair or a re-scaffold is needed.                                                                                                                                           |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the test renders every template on each run.                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                            |
| Requirements | —                                                                                                                                                                                                                                                 |
| Red if       | The rendered `tests/RISKS.md` does not declare `RISK-app-<name>-01..06` with the matching requirements.                                                                                                                                           |
| Mutation     | Drop `RISK-app-__APP_NAME__-04` from `tools/builder-scaffold/template-builder/tests/RISKS.md.tmpl`.                                                                                                                                               |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                            |

**Tests**

- unit — `tools/builder-scaffold/tests/unit/app-template.test.ts` — "RISK-84 the scaffold templates
  render cleanly > renders the risks ledger with six risks mapped to the generated requirements"

### RISK-85 — The tier discovers fewer builder apps than its floor

| Field        | Value                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                           |
| Failure      | The config-contract tier discovers fewer builder apps than its floor, so the matching `it.each` loop covers fewer members than the tier and a truncation can leave the app half vacuous. |
| Impact       | 3 (Moderate): apps outside the discovered set escape the shared-preset contract; recovery is a classifier fix and a re-run.                                                              |
| Likelihood   | 2 (Unlikely): the classifier is small and pinned today, but a deleted `apps/<name>/package.json` or a moved directory silently shrinks the set.                                          |
| Tier         | medium                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                        |
| Red if       | `APP_NAMES` holds fewer than three members.                                                                                                                                              |
| Mutation     | Return `[]` from `appNames` in `harness/conformance/helpers.ts`.                                                                                                                         |
| Verified     | read, 2026-12-19                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                   |

**Tests**

- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "app tsconfigs > finds every builder app"

### RISK-86 — A tool re-declares a compiler option and drifts

| Field        | Value                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                              |
| Failure      | A tool `tsconfig.json` re-declares a compiler option outside its pinned exemption alongside the node preset, so that tool is checked under a weaker option and a type error slips through.                                  |
| Impact       | 3 (Moderate): one tool's source tier is checked with a weaker option; a type error slips through and the editor and gate disagree.                                                                                          |
| Likelihood   | 2 (Unlikely): every tool extends the node preset today, and the only intentional re-declaration is the pinned map.                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                                                                           |
| Red if       | A tool `tsconfig.json` declares a `compilerOptions` key other than its pinned map (`baseline-drift`'s `allowImportingTsExtensions`; `e2e-support`'s `types: ["node"]`).                                                     |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `tools/baseline-drift/tsconfig.json`; the `tool tsconfigs > baseline-drift extends the node preset with only its pinned compilerOptions: RISK-78` case reds at `toEqual`. |
| Verified     | read, 2026-12-21                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                      |

**Tests**

- unit - `tests/workspace/contract/app-tsconfig.test.ts` - "tool tsconfigs > baseline-drift extends
  the node preset with only its pinned compilerOptions: RISK-78"

### RISK-87 — A tests tsconfig re-declares a compiler option

| Field        | Value                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                               |
| Failure      | An app, package, harness member or tool `tests/tsconfig.json` re-declares a compiler option beyond the Node opt-in, so that member's test tier is checked under weaker rules and a type error slips through. |
| Impact       | 3 (Moderate): one member's test tier is checked with a weaker option; a type error slips through and the editor and gate disagree.                                                                           |
| Likelihood   | 2 (Unlikely): every tests config declares only `types: ["node"]` today; adding a key is a deliberate edit.                                                                                                   |
| Tier         | medium                                                                                                                                                                                                       |
| Requirements | —                                                                                                                                                                                                            |
| Red if       | Any app, package, harness member or tool `tests/tsconfig.json` declares a `compilerOptions` key other than `types: ["node"]`.                                                                                |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `packages/theme/tests/tsconfig.json` (the package case reds), or to `harness/board/tests/tsconfig.json` (the harness case reds).                           |
| Verified     | read, 2026-12-21                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                       |

**Tests**

- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "package tsconfigs > theme test config
  extends the package root with Node globals only: RISK-78"
- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "harness tsconfigs > board test config
  extends the harness root with Node globals only: RISK-78"
- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "app tsconfigs > test-pyramid test config
  extends the preset with Node globals"
- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "tool tsconfigs > baseline-drift test
  config extends the tool root with Node globals only: RISK-78"

### RISK-88 — A package stops extending a shared preset

| Field        | Value                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                       |
| Failure      | A package `tsconfig.json` stops extending a shared preset, so that member's options drift from the contract and the tier no longer checks it against the same rules. |
| Impact       | 3 (Moderate): one member is checked under different rules; a type error can pass in that member and fail in the others.                                              |
| Likelihood   | 2 (Unlikely): every package extends a preset today; removing the `extends` is a deliberate edit.                                                                     |
| Tier         | medium                                                                                                                                                               |
| Requirements | —                                                                                                                                                                    |
| Red if       | A package `tsconfig.json` extends neither `@repo/harness-typescript-config/browser-app.json` nor `node-tooling.json`.                                                |
| Mutation     | Remove `"extends"` from `packages/theme/tsconfig.json`.                                                                                                              |
| Verified     | read, 2026-12-21                                                                                                                                                     |
| Status       | tested                                                                                                                                                               |

**Tests**

- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "package tsconfigs > theme extends a
  shared preset with only its pinned compilerOptions: RISK-78"

### RISK-89 — An app stops extending the browser preset

| Field        | Value                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                    |
| Failure      | An app stops extending the shared browser preset, so its strictness drifts from every other builder.              |
| Impact       | 3 (Moderate): one app is checked under different rules; a type error can pass in that app and fail in the others. |
| Likelihood   | 2 (Unlikely): the gate reads every app root and the scaffold emits the chain.                                     |
| Tier         | medium                                                                                                            |
| Requirements | —                                                                                                                 |
| Red if       | An app's `tsconfig.json` does not extend `@repo/harness-typescript-config/browser-app.json`.                      |
| Mutation     | Change `"extends"` in `apps/test-pyramid/tsconfig.json` to `@repo/harness-typescript-config/node-tooling.json`.   |
| Verified     | read, 2026-12-19                                                                                                  |
| Status       | tested                                                                                                            |

**Tests**

- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "app tsconfigs > test-pyramid extends the
  shared preset without re-declaring compilerOptions"

### RISK-90 — A tests tsconfig stops extending its base

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                |
| Failure      | A member's `tests/tsconfig.json` stops extending its required base (the browser preset for apps, the member root for packages, harness members and tools), so its test tier is checked under different rules. |
| Impact       | 3 (Moderate): one member's test tier is checked under different rules; a type error can pass there and fail in the others.                                                                                    |
| Likelihood   | 2 (Unlikely): every tests config extends its base today; removing the `extends` is a deliberate edit.                                                                                                         |
| Tier         | medium                                                                                                                                                                                                        |
| Requirements | —                                                                                                                                                                                                             |
| Red if       | A member's `tests/tsconfig.json` does not extend the base the contract pins (`../tsconfig.json` for a package, harness member or tool, the browser preset for an app).                                        |
| Mutation     | Remove `"extends"` from `packages/theme/tests/tsconfig.json` (the package case reds), or from `harness/board/tests/tsconfig.json` (the harness case reds).                                                    |
| Verified     | read, 2026-12-21                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                        |

**Tests**

- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "package tsconfigs > theme test config
  extends the package root with Node globals only: RISK-78"
- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "harness tsconfigs > board test config
  extends the harness root with Node globals only: RISK-78"
- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "app tsconfigs > test-pyramid test config
  extends the preset with Node globals"
- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "tool tsconfigs > baseline-drift test
  config extends the tool root with Node globals only: RISK-78"

### RISK-91 — A tool or harness member stops extending the node preset

| Field        | Value                                                                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                 |
| Failure      | A tool or harness member `tsconfig.json` stops extending its required preset (the node preset, or the browser preset for `e2e-support`), so that member's options drift from the contract.                                                     |
| Impact       | 3 (Moderate): one member is checked under different rules; a type error can pass in that member and fail in the others.                                                                                                                        |
| Likelihood   | 2 (Unlikely): every tool and harness member extends its preset today; removing the `extends` is a deliberate edit.                                                                                                                             |
| Tier         | medium                                                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                                                              |
| Red if       | A tool or harness member `tsconfig.json` does not extend its required preset (`@repo/harness-typescript-config/node-tooling.json`, or `browser-app.json` for `e2e-support`).                                                                   |
| Mutation     | Remove `"extends"` from `harness/scaffold/tsconfig.json` (the harness scaffold case reds), from `harness/board/tsconfig.json` (the harness board case reds), or from `tools/baseline-drift/tsconfig.json` (the tool baseline-drift case reds). |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                         |

**Tests**

- unit - `tests/workspace/contract/app-tsconfig.test.ts` - "harness tsconfigs > scaffold extends the
  node preset with only its pinned compilerOptions: RISK-78"
- unit - `tests/workspace/contract/app-tsconfig.test.ts` - "harness tsconfigs > board extends the
  node preset with only its pinned compilerOptions: RISK-78"
- unit - `tests/workspace/contract/app-tsconfig.test.ts` - "tool tsconfigs > baseline-drift extends
  the node preset with only its pinned compilerOptions: RISK-78"

### RISK-94 — An app declares no identity

| Field        | Value                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                  |
| Failure      | An app ships no `app-meta` declaration, so the identity the scaffold and the config-contract gate read is missing and the build, entry, descriptor and exporter cannot derive from it. |
| Impact       | 3 (Moderate): the app's identity is unreadable; a code fix and rebuild recover.                                                                                                        |
| Likelihood   | 2 (Unlikely): the scaffold writes one declaration; a rename or a removal reaches the zero state.                                                                                       |
| Tier         | medium                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                      |
| Red if       | An app's `src/app-meta.ts` does not carry its `id`, `fileBase` and a `canvasId`.                                                                                                       |
| Mutation     | Remove the `export const APP_META` declaration from `apps/test-pyramid/src/app-meta.ts`.                                                                                               |
| Verified     | read, 2026-12-11                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                 |

**Tests**

- unit — `tests/workspace/contract/app-meta.test.ts` — "RISK-83 one app-meta per builder >
  test-pyramid declares its identity in src/app-meta.ts"

### RISK-98 — The tier discovers fewer packages than the committed list

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                     |
| Failure      | The tier's package classifier discovers fewer packages than the committed list, so the matching `it.each` loop covers fewer members than its tier. |
| Impact       | 3 (Moderate): packages outside the discovered set escape the shared-preset contract; recovery is a classifier fix and a re-run.                    |
| Likelihood   | 2 (Unlikely): a deleted `packages/<name>/package.json` silently shrinks the set.                                                                   |
| Tier         | medium                                                                                                                                             |
| Requirements | —                                                                                                                                                  |
| Red if       | `PACKAGE_NAMES` does not equal the committed `EXPECTED_PACKAGE_NAMES`.                                                                             |
| Mutation     | Delete `packages/*/package.json` files so `packageNames()` discovers fewer members.                                                                |
| Verified     | read, 2026-12-19                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "package tsconfigs > finds every
  workspace package"

### RISK-99 — The tier's package tree reading shrinks below the committed list

| Field        | Value                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                       |
| Failure      | The tier's package tree reading shrinks below the committed list, so the matching `it.each` loop covers fewer members than its tier. |
| Impact       | 3 (Moderate): packages outside the discovered set escape the shared-preset contract; recovery is a classifier fix and a re-run.      |
| Likelihood   | 2 (Unlikely): a moved `packages/<name>` directory silently shrinks the set.                                                          |
| Tier         | medium                                                                                                                               |
| Requirements | —                                                                                                                                    |
| Red if       | `packageDirectories()` differs from the committed `EXPECTED_PACKAGE_NAMES`.                                                          |
| Mutation     | Move `packages/*` directories out of the tree.                                                                                       |
| Verified     | read, 2026-12-19                                                                                                                     |
| Status       | tested                                                                                                                               |

**Tests**

- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "package tsconfigs > pins the expected
  package list to the packages/ tree"

### RISK-100 — The tier discovers fewer tools than the committed list

| Field        | Value                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                               |
| Failure      | The tier's tool classifier discovers fewer tools than the committed list, so the matching `it.each` loop covers fewer members than its tier. |
| Impact       | 3 (Moderate): tools outside the discovered set escape the shared-preset contract; recovery is a classifier fix and a re-run.                 |
| Likelihood   | 2 (Unlikely): a deleted `tools/<name>/package.json` silently shrinks the set.                                                                |
| Tier         | medium                                                                                                                                       |
| Requirements | —                                                                                                                                            |
| Red if       | `TOOL_NAMES` does not equal the committed `EXPECTED_TOOL_NAMES`.                                                                             |
| Mutation     | Add `tools/probe/package.json` so `toolNames()` discovers a tool the committed list does not name.                                           |
| Verified     | read, 2026-12-19                                                                                                                             |
| Status       | tested                                                                                                                                       |

**Tests**

- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "tool tsconfigs > finds every tool:
  RISK-78"

### RISK-103 — An app stops deriving its wiring from APP_META

| Field        | Value                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                               |
| Failure      | An app stops deriving its build, boot or export wiring from `APP_META` and hardcodes a name, so the bundle, canvas or download names drift from the app's identity. |
| Impact       | 3 (Moderate): the built page, export file names or canvas wiring disagree with the declared identity; a code fix and rebuild recover.                               |
| Likelihood   | 2 (Unlikely): the scaffold and the current apps derive everything; a hand edit replacing one reference is the path.                                                 |
| Tier         | medium                                                                                                                                                              |
| Requirements | —                                                                                                                                                                   |
| Red if       | An app's `tsdown.config.ts` does not read `APP_META.id`, `APP_META.canvasId` and `APP_META.fileBase`.                                                               |
| Mutation     | Delete `APP_META.canvasId` from `apps/test-pyramid/tsdown.config.ts`.                                                                                               |
| Verified     | read, 2026-12-11                                                                                                                                                    |
| Status       | tested                                                                                                                                                              |

**Tests**

- unit — `tests/workspace/contract/app-meta.test.ts` — "RISK-83 one app-meta per builder >
  test-pyramid builds, boots and exports from APP_META"

### RISK-110 — The root oxfmt config formats a `.devtool` board ticket body

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | The root `.oxfmtrc.json` `ignorePatterns` loses `"/.devtool/**"`, so an explicit `oxfmt <ticket>` path formats a ticket body and `proseWrap: "always"` wraps each `- <key>: <value>` field in a `## Coverage handoff` record into indented continuation lines, and `parseCoverageHandoffs` then rejects the record (`harness/board/src/commands/coverage-handoff-record.ts`), so `coverage-handoff list` / `resolve` exits 1 with `Malformed coverage handoff CH<n>`. |
| Impact       | 2 (Minor): the ticket's handoff record is rewritten and the next `coverage-handoff` command exits 1 until the ticket body is repaired; restoring the record's single-line fields recovers.                                                                                                                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): an explicit `oxfmt <ticket>` path is the only trigger; repo-wide formatting skips `.devtool/` because it is gitignored.                                                                                                                                                                                                                                                                                                                                 |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Red if       | The root `.oxfmtrc.json` `ignorePatterns` does not ignore an explicit `.devtool/features/` ticket path, so an explicit `oxfmt` run on a ticket formats its body and a `## Coverage handoff` record wraps into continuation lines that `parseCoverageHandoffs` rejects.                                                                                                                                                                                                |
| Mutation     | Remove `"/.devtool/**"` from `.oxfmtrc.json` `ignorePatterns`; an explicit `oxfmt` on a `.devtool/features/` ticket rewrites each handoff field onto indented continuation lines.                                                                                                                                                                                                                                                                                     |
| Verified     | read, 2026-12-29                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

**Tests**

### RISK-111 — A portable agent, command or skill file names product knowledge

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Failure      | Any file under `.opencode/agents/`, `.opencode/commands/` or `.agents/skills/` (entry or supporting file) names product knowledge (the product name, style ids, display names, `#p=`/`#s=`, `model-builders:*` keys, app names, product packages and tools, product member paths, product-only files `app-meta.ts` and `export-options.ts`, the `model-<app-id>.js` bundle shape, `?validate-styles`, `GATE_BASELINE_RESEED` or root scripts), so the portable definition stops being reusable outside this workspace and `ARCHITECTURE.md` § 7's portability condition is broken while `verify:workspace` stays green. |
| Impact       | 3 (Moderate): product knowledge leaks into a harness-owned definition; removing the token or path restores portability.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): the definitions are clean today and the guard fails the change that introduces a token.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Red if       | A product token appears in a file under `.opencode/agents/`, `.opencode/commands/` or `.agents/skills/` (entry or supporting file) and the guard is green.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Mutation     | Add `@repo/ui` to a scanned definition (`.opencode/agents/developer.md`), a command file or a supporting skill file, which reds the scan-clean case at its assertion; or narrow `discoverSkillDefinitions` to entry `SKILL.md` files, which reds the discovery case.                                                                                                                                                                                                                                                                                                                                                    |
| Verified     | read, 2026-12-30 (re-derived against the widened scan and vocabulary)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit - `tests/workspace/portable-definitions.test.ts` - "RISK-111 portable agent and skill
  definitions name no product knowledge > scans every agent and skill definition in the tree clean"
- unit - `tests/workspace/portable-definitions.test.ts` - "RISK-111 portable agent and skill
  definitions name no product knowledge > discovers command files and supporting skill files
  recursively"

### RISK-112 — The landing page footer does not lead to the license page

| Field        | Value                                                                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                                                              |
| Failure      | The landing page footer has no link to the license acknowledgements page, or the link does not resolve on the assembled site, so a visitor cannot reach the licence acknowledgements and the bundled-font copyright notices; `verify:dist` reads the link text, while the browser click is what this case observes. |
| Impact       | 3 (Moderate): the licence page becomes unreachable from the site; restoring the footer link recovers.                                                                                                                                                                                                               |
| Likelihood   | 2 (Unlikely): the link is static markup in `site/index.html`; a footer edit reaches it.                                                                                                                                                                                                                             |
| Tier         | medium                                                                                                                                                                                                                                                                                                              |
| Requirements | -                                                                                                                                                                                                                                                                                                                   |
| Red if       | Clicking the footer's `License acknowledgements` link does not open a page with the `License acknowledgements` heading and the `SIL Open Font License, Version 1.1` link text.                                                                                                                                      |
| Mutation     | Remove the `<a href="./licenses.html">License acknowledgements</a>` link from the `site/index.html` footer, so the site case's link click fails.                                                                                                                                                                    |
| Verified     | read, 2026-12-29                                                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                              |

**Tests**

- gui - `tests/site/site.spec.ts` - "the footer links to the license acknowledgements page"

### RISK-113 — A bundled font family is missing from the license page

| Field        | Value                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                          |
| Failure      | A family listed in `FONT_FACES` has no short copyright notice on `site/licenses.html`, so the shipped woff2 files for that family are redistributed without the OFL attribution they require while both test suites stay green. |
| Impact       | 3 (Moderate): one bundled family ships without its notice; adding its heading and copyright statement recovers.                                                                                                                 |
| Likelihood   | 2 (Unlikely): the font manifest and the license page are edited by hand in step and the gate reads both today.                                                                                                                  |
| Tier         | medium                                                                                                                                                                                                                          |
| Requirements | -                                                                                                                                                                                                                               |
| Red if       | A family name from `FONT_FACES` or its copyright notice is absent from `site/licenses.html`.                                                                                                                                    |
| Mutation     | Remove the `Atkinson Hyperlegible` heading from `site/licenses.html`, so the workspace case reds.                                                                                                                               |
| Verified     | read, 2026-12-29                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                          |

**Tests**

- unit - `tests/workspace/contract/license-page.test.ts` - "RISK-113 a bundled font family is
  missing from the license page > names every bundled font family and its copyright notice"
- unit - `tests/workspace/contract/license-page.test.ts` - "RISK-113 a bundled font family is
  missing from the license page > links the OFL licence"
- unit - `tests/workspace/contract/license-page.test.ts` - "RISK-113 a bundled font family is
  missing from the license page > carries the back link and the landing footer link"

### RISK-114 — A footer omits the CC BY 4.0 statement

| Field        | Value                                                                                                                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                                                                                                                                                                               |
| Failure      | A footer on the assembled site omits the `This work is licensed under CC BY 4.0` statement with its creativecommons.org link, so a visitor cannot read the content licence from that footer; the static case reads both the landing and the builder footer markup, and the site case reads the builder footer on the assembled site. |
| Impact       | 3 (Moderate): the content licence statement is missing from a footer; restoring the statement recovers.                                                                                                                                                                                                                              |
| Likelihood   | 2 (Unlikely): both footers are static markup edited in place and the cases read both files and the assembled builder page.                                                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                                                                                               |
| Requirements | -                                                                                                                                                                                                                                                                                                                                    |
| Red if       | A footer does not carry the `This work is licensed under CC BY 4.0` statement with its creativecommons.org link.                                                                                                                                                                                                                     |
| Mutation     | Remove the `This work is licensed under` text and its `CC BY 4.0` anchor from the `packages/ui/src/app-shell.html` footer, so the workspace statement assertions and the site case's footer text assertion red.                                                                                                                      |
| Verified     | read, 2026-12-30 (split from the bundled row; mutation re-derived)                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                               |

**Tests**

- gui - `tests/site/site.spec.ts` - "a builder footer carries the CC BY 4.0 statement and links to
  the license acknowledgements page"
- unit - `tests/workspace/contract/license-page.test.ts` - "RISK-114 a footer omits the CC BY 4.0
  statement or the license acknowledgements link > carries the statement and the license
  acknowledgements link in both footers"

### RISK-115 — A footer's license acknowledgements link does not reach the license page

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                                                                                                                              |
| Failure      | A footer omits the `License acknowledgements` link or points it at the wrong relative target (`./licenses.html` on the landing page, `../licenses.html` on a builder page), so a visitor cannot reach the license acknowledgements page from that footer; the static case checks the target in both footers and the site case clicks the builder footer link on the assembled site. |
| Impact       | 3 (Moderate): the license acknowledgements page is unreachable from a footer; restoring the link or target recovers.                                                                                                                                                                                                                                                                |
| Likelihood   | 2 (Unlikely): both footers are static markup edited in place and the cases read both files and the assembled builder page.                                                                                                                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                              |
| Requirements | -                                                                                                                                                                                                                                                                                                                                                                                   |
| Red if       | A footer's `License acknowledgements` link does not point at the assembled license page from that page's location.                                                                                                                                                                                                                                                                  |
| Mutation     | Change `href="../licenses.html"` to `href="./licenses.html"` in the `packages/ui/src/app-shell.html` footer, so the workspace target assertion fails and the site builder click lands on the 404 page without the `License acknowledgements` heading.                                                                                                                               |
| Verified     | read, 2026-12-30 (split from the bundled row; mutation re-derived)                                                                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                              |

**Tests**

- gui - `tests/site/site.spec.ts` - "a builder footer carries the CC BY 4.0 statement and links to
  the license acknowledgements page"
- unit - `tests/workspace/contract/license-page.test.ts` - "RISK-114 a footer omits the CC BY 4.0
  statement or the license acknowledgements link > carries the statement and the license
  acknowledgements link in both footers"

### RISK-116 — The license acknowledgements link is not on its own line in a footer

| Field        | Value                                                                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                               |
| Failure      | A footer puts the `License acknowledgements` link on the CC BY 4.0 statement's line instead of its own line after a line break, so the footer visibly ships against the required own-line layout; the static case inspects both footers' markup, not the visual fit. |
| Impact       | 3 (Moderate): the footer visibly puts the link on the statement's line on every assembled page; restoring the line break recovers.                                                                                                                                   |
| Likelihood   | 2 (Unlikely): both footers are static markup edited in place and the static case checks both.                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                               |
| Requirements | -                                                                                                                                                                                                                                                                    |
| Red if       | A footer has no `<br>` immediately before its `License acknowledgements` link, so the link does not sit on its own line.                                                                                                                                             |
| Mutation     | Remove the `<br />` before the `License acknowledgements` link in the `packages/ui/src/app-shell.html` footer, so the workspace own-line assertion reds for the builder footer.                                                                                      |
| Verified     | read, 2026-12-30 (split from the bundled row; mutation re-derived)                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                               |

**Tests**

- unit - `tests/workspace/contract/license-page.test.ts` - "RISK-114 a footer omits the CC BY 4.0
  statement or the license acknowledgements link > carries the statement and the license
  acknowledgements link in both footers"

### RISK-117 — A portable definition names a product memory topic filename

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Failure      | A file under `.opencode/agents/`, `.opencode/commands/` or `.agents/skills/` names a product memory topic filename (for example `agent_memory/styles.md`, `agent_memory/dependencies.md` or `agent_memory/licensing.md`) instead of routing product facts through `agent_memory/index.md`, so the portable definition is tied to this product's memory layout and stops being reusable outside this workspace while `verify:workspace` stays green. |
| Impact       | 3 (Moderate): product memory layout leaks into a harness-owned definition; replacing the filename with a route through `agent_memory/index.md` restores portability.                                                                                                                                                                                                                                                                                |
| Likelihood   | 2 (Unlikely): the scanned definitions are clean today and the `agent_memory/<topic>.md` guard fails a new product topic filename at `verify:workspace`; a regression would have to remove or weaken the rule.                                                                                                                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Red if       | A product memory topic filename that is not one of the harness conventions named in `ARCHITECTURE.md` § 7 appears in a file under `.opencode/agents/`, `.opencode/commands/` or `.agents/skills/` and the guard is green.                                                                                                                                                                                                                           |
| Mutation     | Add `agent_memory/styles.md` to a scanned definition (`.opencode/agents/developer.md`), so the scan-clean case at `tests/workspace/portable-definitions.test.ts:201` reds with the file, line and `agent_memory/<topic>.md` token; removing the `agent_memory/<topic>.md` `PRODUCT_TOKENS` rule reds the RISK-117 rejection fixtures, or dropping the three-convention exclusion reds the allowed-conventions fixture.                              |
| Verified     | probe (`pnpm exec vitest run tests/workspace/portable-definitions.test.ts` → :201 red under the mutation, green restored), 2026-12-30                                                                                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                              |

**Tests**

- unit - `tests/workspace/portable-definitions.test.ts` - "RISK-111 portable agent and skill
  definitions name no product knowledge > scans every agent and skill definition in the tree clean"
- unit - `tests/workspace/portable-definitions.test.ts` - "RISK-117 a portable definition names no
  product memory topic filename > reports the file and line of a product memory topic filename in an
  agent fixture"
- unit - `tests/workspace/portable-definitions.test.ts` - "RISK-117 a portable definition names no
  product memory topic filename > reports the file and line of a second product memory topic
  filename"
- unit - `tests/workspace/portable-definitions.test.ts` - "RISK-117 a portable definition names no
  product memory topic filename > passes a fixture naming the three allowed agent_memory harness
  conventions"

### RISK-118 — The `to-plan` stage listing hides a planned ticket

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                     |
| Failure      | `pnpm board list --stage to-plan` returns no row for a to-plan ticket (the stage match drops the planned column), so the Planner reads the planned queue as empty and misses or re-analyzes planned work. |
| Impact       | 3 (Moderate): the Planner's queue view is wrong; re-listing or reading the ticket files recovers.                                                                                                         |
| Likelihood   | 2 (Unlikely): the stage match is one branch in `isStageMatch`.                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                         |
| Red if       | A `to-plan` ticket exists and `list --stage to-plan` exits 0 with no row for it.                                                                                                                          |
| Mutation     | Return false for `stage === 'to-plan'` in `isStageMatch` (`harness/board/src/commands/list.ts:183`), so `lists a to-plan ticket` reds at `toContain('planned')`.                                          |
| Verified     | read, 2026-12-30                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                    |

**Tests**

- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board list lists the to-plan
  column (RISK-28) > lists a to-plan ticket"
