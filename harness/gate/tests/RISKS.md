# Risks — harness-gate (`@repo/harness-gate`)

The gate's lock, wait, verification checks and Result and Scaffold readers, plus the changed-scope
test selection. The workspace tier also pins several of these behaviours. The 2026-12-09 move
brought the former root rows here; the rows that restated a failure already recorded in a survivor
have now merged once their spec citations moved — `08` into `01`, `10` and `11` into `03`, `12` and
`15` into `05`, `16` and `18` into `04`. The 2026-12-21 harness-tier move renamed the ids to
`harness-gate` and moved the baseline-drift check and its risk out of the gate. The 2026-12-21
rework makes the gate product-free: the member list reads a package GUI suite from the manifest's
`test:e2e` script, the shared harness config paths are the only refused member prefixes, and the
product-owned checks run through their root scripts.

Medium+ totals: 19 tested · 7 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                   | Tier   | Kind           | Status  |
| ---------------------- | ------ | -------------- | ------- |
| `RISK-harness-gate-01` | high   | test-integrity | tested  |
| `RISK-harness-gate-02` | high   | test-integrity | tested  |
| `RISK-harness-gate-03` | high   | test-integrity | partial |
| `RISK-harness-gate-04` | high   | test-integrity | partial |
| `RISK-harness-gate-05` | medium | test-integrity | partial |
| `RISK-harness-gate-17` | high   | test-integrity | tested  |
| `RISK-harness-gate-19` | high   | test-integrity | tested  |
| `RISK-harness-gate-20` | medium | test-integrity | tested  |
| `RISK-harness-gate-21` | medium | test-integrity | tested  |
| `RISK-harness-gate-22` | high   | test-integrity | partial |
| `RISK-harness-gate-23` | high   | test-integrity | partial |
| `RISK-harness-gate-24` | medium | test-integrity | tested  |
| `RISK-harness-gate-25` | high   | test-integrity | tested  |
| `RISK-harness-gate-26` | medium | test-integrity | tested  |
| `RISK-harness-gate-27` | high   | test-integrity | tested  |
| `RISK-harness-gate-28` | medium | test-integrity | tested  |
| `RISK-harness-gate-29` | medium | test-integrity | tested  |
| `RISK-harness-gate-30` | medium | test-integrity | tested  |
| `RISK-harness-gate-31` | medium | test-integrity | tested  |
| `RISK-harness-gate-32` | medium | test-integrity | partial |
| `RISK-harness-gate-33` | medium | test-integrity | tested  |
| `RISK-harness-gate-34` | high   | test-integrity | partial |
| `RISK-harness-gate-35` | high   | test-integrity | tested  |
| `RISK-harness-gate-36` | high   | test-integrity | tested  |
| `RISK-harness-gate-37` | high   | test-integrity | tested  |
| `RISK-harness-gate-39` | medium | test-integrity | tested  |

### RISK-harness-gate-01 — The checkout lock lets two gates share a tree or wedges the next gate

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | `acquireGateLock` ignores `isAlive` and steals a live run's lock, steals a freshly created empty lock, treats an unreadable lock as a live owner so no gate can start, never replaces a lock left by a killed run, deletes a lock another run holds, or locks only the `test` gate so two `verify` runs share one `dist/` and `.tsbuildinfo`; a lock that is not taken also lets two `test` runs share one serve server, so the run that spawned it kills it at teardown and the second reports a burst of `net::ERR_CONNECTION_REFUSED` as test failures while both rebuild `dist/`. |
| Impact       | 4 (Major): a second gate shares one `dist/` and writes records over a build it did not make, a whole `test` suite reads red for infrastructure when that server dies, or every gate blocks until the lock file is removed by hand; a clean re-run recovers once the lock is fixed.                                                                                                                                                                                                                                                                                                    |
| Likelihood   | 3 (Possible): the repo runs several agents on one checkout, and the lock is the only guard.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-harness-gate-01`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Red if       | `acquireGateLock` on a lock held by a live pid returns `{ acquired: true }`, on a freshly created empty lock returns `{ acquired: true }`, on an unreadable file returns not-acquired, a lock left by a killed run is not replaced, a release path deletes a lock another pid still holds, or a `verify` run takes no lock, so a second `verify` gate on a live lock is not refused (exit 2, no record).                                                                                                                                                                              |
| Mutation     | Make `acquireGateLock` ignore `isAlive(owner.pid)` and take the stale branch every time, treat an empty file as absent, return `{ acquired: false }` on a parse failure, treat every present lock as live so a dead-pid lock is never replaced, keep the lock conditional on `gate === 'test'`, or drop the owner check in `releaseGateLock`.                                                                                                                                                                                                                                         |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `harness/gate/tests/unit/gate-lock.test.ts` — "refuses to steal a freshly created,
  still-empty lock"
- unit — `harness/gate/tests/unit/gate-lock.test.ts` — "refuses while this process holds the lock,
  naming the owner"
- unit — `harness/gate/tests/unit/gate-lock.test.ts` — "replaces a stale lock from a killed run and
  reports it"
- unit — `harness/gate/tests/unit/gate-lock.test.ts` — "treats an unreadable lock as stale rather
  than wedging the next gate"
- unit — `harness/gate/tests/unit/gate-lock.test.ts` — "never deletes a lock that belongs to another
  run"
- unit — `harness/gate/tests/unit/gate-lock.test.ts` — "locks every gate, not only test"
- unit — `harness/gate/tests/unit/gate-lock.test.ts` — "refuses a second gate on a live lock with
  exit 2, no spawn and no record"

### RISK-harness-gate-02 — A wait accepts another ticket's record or never settles

| Field        | Value                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                             |
| Failure      | `waitForRecord` resolves on a record addressed to another ticket, never settles at its deadline, leaves an earlier run's record in place, or has a default deadline at or over the shell tool's foreground limit.                                                                                          |
| Impact       | 4 (Major): an agent reads a finished run's exit as the one it just started, or the wait hangs until the shell kills it; the evidence names a run that did not happen on this tree, and a clean re-run recovers.                                                                                            |
| Likelihood   | 2 (Unlikely): needs a leftover record or a one-line return edit; the record path is per ticket.                                                                                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-harness-gate-02`                                                                                                                                                                                                                                                                                      |
| Red if       | A wait started for `alpha-ticket` resolves on a record whose `ticket` is `beta-ticket`, a wait with no record never settles `{ ready: false }`, `clearGateRecord` leaves the previous record, or `DEFAULT_TIMEOUT_SECONDS` is 120 or more.                                                                 |
| Mutation     | Delete the `value.ticket === ticket` clause from `isRecordFor` (`harness/gate/src/wait-for-gate.ts`), make `waitForRecord` return not-ready once without polling, leave `clearGateRecord` a no-op, set `DEFAULT_TIMEOUT_SECONDS` to 300, or remove the deadline timer so a record-less wait never settles. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `harness/gate/tests/unit/wait-for-gate.test.ts` — "resolves with the record when it is
  written after the wait starts"
- unit — `harness/gate/tests/unit/wait-for-gate.test.ts` — "accepts a valid record already on disk,
  as the re-issued wait sees it"
- unit — `harness/gate/tests/unit/wait-for-gate.test.ts` — "settles not ready at the deadline when
  no record is written"
- unit — `harness/gate/tests/unit/wait-for-gate.test.ts` — "does not accept a record that belongs to
  another ticket"
- unit — `harness/gate/tests/unit/wait-for-gate.test.ts` — "clearGateRecord removes a record left by
  an earlier run"
- unit — `harness/gate/tests/unit/wait-for-gate.test.ts` — "the default deadline stays under the
  shell tool foreground limit"

### RISK-harness-gate-03 — The encoding check reads a failed state as clean

| Field        | Value                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                      |
| Failure      | `scanEncoding` stops redding a file carrying U+FFFD or the cp1252 mojibake of an em dash, so a non-UTF-8 write ships as intended text while the gate reports green. |
| Impact       | 4 (Major): a non-UTF-8 write ships as intended text while the gate reports green; a re-write from a clean source recovers, but only if someone notices.             |
| Likelihood   | 2 (Unlikely): the scanner is small and pinned; a regression takes an edit to one pattern.                                                                           |
| Tier         | high                                                                                                                                                                |
| Requirements | `REQ-harness-gate-03`                                                                                                                                               |
| Red if       | A changed file carrying U+FFFD or the cp1252 mojibake passes `scanEncoding`.                                                                                        |
| Mutation     | Drop the `REPLACEMENT` check from `scanEncoding` (`harness/gate/src/verify-encoding.ts`), or drop the `MOJIBAKE_EM_DASH` pattern.                                   |
| Verified     | read, 2026-12-30                                                                                                                                                    |
| Status       | partial                                                                                                                                                             |

**Tests**

- unit - `harness/gate/tests/unit/verify-encoding.test.ts` - "reds a file carrying U+FFFD, naming
  its line"
- unit - `harness/gate/tests/unit/verify-encoding.test.ts` - "reds a cp1252 em dash, naming its
  line"

### RISK-harness-gate-04 — The reference lint misses a stale or invalid pointer

| Field        | Value                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                           |
| Failure      | The reference lint reports a valid pointer or misses a stale step, anchor, out-of-range `path:line` or missing `path:line` target, or reports an empty scan clean, so a broken citation passes `verify`. |
| Impact       | 4 (Major): the gate is the only proof that citations resolve; a green gate certifies a pointer chain nobody can trust, and recovery is a doc or reader fix plus a re-run.                                |
| Likelihood   | 2 (Unlikely): each check is a small pure scan.                                                                                                                                                           |
| Tier         | high                                                                                                                                                                                                     |
| Requirements | `REQ-harness-gate-04`                                                                                                                                                                                    |
| Red if       | A stale `analyzer.md step 6`, an anchor the target no longer carries, a stale child segment, an out-of-range or missing `path:line` target, or an empty scan passes the reference lint.                  |
| Mutation     | Drop the `document.steps.has` check in the reference resolver (`harness/gate/src/references/resolve.ts`), so `flags a stale analyzer.md step 6` reds.                                                    |
| Verified     | read, 2026-12-30                                                                                                                                                                                         |
| Status       | partial                                                                                                                                                                                                  |

**Tests**

- unit — `harness/gate/tests/unit/verify-references.test.ts` — "flags a stale analyzer.md step 6"
- unit — `harness/gate/tests/unit/verify-references.test.ts` — "flags an anchor the target no longer
  carries"
- unit — `harness/gate/tests/unit/verify-references.test.ts` — "flags a stale child segment instead
  of falling back to its parent"
- unit — `harness/gate/tests/unit/verify-references.test.ts` — "passes a line inside the target and
  flags one past its end"
- unit — `harness/gate/tests/unit/verify-references.test.ts` — "flags a missing file:line target"
- unit — `harness/gate/tests/unit/verify-references.test.ts` — "fails an empty scan instead of
  reporting clean"

### RISK-harness-gate-05 — The Result reader misses a structural contradiction

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | `analyseResult` misses a structural contradiction in a ticket's `## Result` — a missing `## Result` section, a missing or foreign gate record, ticket-path or added-file drift, a claimed-but-unchanged or unclaimed change, an unresolved `path:line`, an undeclared `RISK` or `REQ`, an unanswered or short checklist, a docs-only claim beside a non-doc change, a record whose exit is not zero, a failing encoding or baseline task log, or a task log no summary row names — so the check-result CLI exits 0 or omits the finding from `--json`; or a passing task log is reported as blocking. |
| Impact       | 3 (Moderate): the Developer's hand-over and the Reviewer's agenda rest on this structural read, so a missed contradiction reaches review as a claimed-green change or a passing task blocks the hand-over; a re-read and a re-run recover.                                                                                                                                                                                                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): each classification is a small pure branch pinned by one spec.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-harness-gate-05`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Red if       | A valid fixture does not return `{ blocking: 0 }`; a missing `## Result` section, a missing or foreign record, ticket-path or added-file drift, a claimed-but-unchanged or unclaimed file, an unresolved citation, an undeclared `RISK` or `REQ`, an unanswered or short checklist, a docs-only mismatch, a record whose exit is not zero, or a failing log the collector reads is not Blocking; sibling drift or the coarse `tree` mismatch it causes is Blocking; or a passing task that prints is reported as blocking.                                                                            |
| Mutation     | Return `[]` from `analyseResult` (`harness/gate/src/check-result/analyse.ts`), so `blocks a missing gate record` reds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | partial                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `harness/gate/tests/unit/check-result.test.ts` — "passes a Result its own record and
  working tree back"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a missing gate record"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a record that names another
  ticket"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks ticket-path drift and reports
  sibling drift"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks an added file written after the
  record started"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not block a memory write after the
  record started"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "still blocks a non-memory new file
  written after the record started"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a claimed file git status does not
  list and an unclaimed changed file"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks an unresolved path:line citation"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a RISK id no ledger declares"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a REQ id no ledger declares"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks an unanswered checklist item"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a docs-only claim beside a changed
  non-doc file"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a missing Result section"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "passes an explicit none checklist answer
  on a docs-only Result"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks an explicit none answer when the
  ticket lists a real item"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a Result shorter than a two-item
  ticket checklist"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not block a docs-only claim beside a
  cited changed non-doc sibling"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not block a cited changed sibling
  outside ### Changed"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not block a negated docs-only claim
  beside a non-doc change"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a failing encoding or baseline
  task log"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a record whose exit is not zero"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "reads the latest Result section and its
  subsections"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "slices the Result body at the next ##
  heading"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not read a URL authority and port as
  a citation"

### RISK-harness-gate-17 — The gate's parallel task log names drift from the tasks that write them

| Field        | Value                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                        |
| Failure      | An encoding or baseline task's log is read under a filename that no longer matches the task that wrote it, so the Result check sees the task as absent, stale or clean; a failed encoding or baseline check then leaves the hand-over unblocked.                                      |
| Impact       | 4 (Major): the gate's only automated encoding/baseline check reads green while the task failed, so mojibake or a moved baseline reaches review; recovery needs a re-run and a manual repair.                                                                                          |
| Likelihood   | 2 (Unlikely): the writer's `PHASES` names and the reader's `LOG_TASKS` names agree today; the trigger is a rename or an added log-reading task, a code edit rather than an ordinary path.                                                                                             |
| Tier         | high                                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-harness-gate-05`                                                                                                                                                                                                                                                                 |
| Red if       | A task whose log `check-result` reads is renamed in the gate's phase list while the reader still names the old task, or the reader spells a task's log filename itself, so a failed encoding or baseline task's log is read under a name no task wrote and the hand-over stays green. |
| Mutation     | Rename `verify:encoding` to `verify:encoding-check` in `verify.ts`'s `PHASES` while `collect.ts`'s `LOG_TASKS` still names `verify:encoding`, or spell `verify-encoding.log` in `collect.ts` instead of deriving it through `taskLogName`.                                            |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `harness/gate/tests/unit/check-result.test.ts` — "parallel task log names
  (RISK-harness-gate-17) > derives every collected log from a PHASES task name"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "parallel task log names
  (RISK-harness-gate-17) > derives every collected log path through taskLogName, with no task
  filename literal"

### RISK-harness-gate-19 — A verification check rejects a valid tree and blocks every gate

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Failure      | A verification check's reader tightens and reports a valid step, anchor or `path:line`, a valid ledger row, a faithful Result or a passing task log as a problem, so `verify` exits non-zero on a clean change and no ticket can close until the parser is fixed.                                                                                                                                                                                                                 |
| Impact       | 4 (Major): the gate is the only path to a record, so every run blocks until the reader is fixed; a reader fix and a re-run recover.                                                                                                                                                                                                                                                                                                                                               |
| Likelihood   | 2 (Unlikely): the trigger is a parser edit, not an input variation; every valid shape that would be misread is pinned by a case below.                                                                                                                                                                                                                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-harness-gate-03`, `REQ-harness-gate-04`, `REQ-harness-gate-05`                                                                                                                                                                                                                                                                                                                                                                                                               |
| Red if       | A valid step, anchor or `path:line`, a ledger row, a faithful Result or a passing task log is reported as a problem, so the check exits non-zero on a clean tree.                                                                                                                                                                                                                                                                                                                 |
| Mutation     | Drop the › segment split in `isAnchorResolved` (`harness/gate/src/references/resolve.ts:199-219`) so the whole "Analysis › Write the spec" anchor matches no heading and the valid `§` case reports a finding; or compare headings by full equality in `isHeadingMatch` (`resolve.ts:240-242`), redding `resolves a quoted anchor wrapped over two lines`; or the equivalent one-line tightening in `verify-risks.ts`/`check-result`/`verify-encoding` reds its cited valid case. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `harness/gate/tests/unit/verify-references.test.ts` — "passes a valid § Analysis › Write
  the spec"
- unit — `harness/gate/tests/unit/verify-references.test.ts` — "passes a step the target still
  numbers"
- unit — `harness/gate/tests/unit/verify-references.test.ts` — "ignores a pointer quoted in a fenced
  example"
- unit — `harness/gate/tests/unit/verify-references.test.ts` — "passes a clean tree with nothing to
  resolve"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a risk naming the REQ passes"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a `—` row names no REQ"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a test citing a declared RISK passes"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a REQ named only by a member ledger
  passes"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a Requirements value with an escaped pipe
  keeps every REQ after it"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "an escaped backslash leaves the pipe a
  boundary, an escaped pipe does not"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "reads a tool ledger and passes when its
  risk is cited"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "passes a Result its own record and
  working tree back"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "exits 0 for a Result its record and
  working tree back"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "passes an explicit none checklist answer
  on a docs-only Result"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not block a docs-only claim beside a
  cited changed non-doc sibling"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not block a cited changed sibling
  outside ### Changed"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not block a negated docs-only claim
  beside a non-doc change"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not block a passing task that
  prints"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not read a URL authority and port as
  a citation"
- unit - `harness/gate/tests/unit/verify-encoding.test.ts` - "passes a clean file"
- unit — `harness/gate/tests/unit/verify-references.test.ts` — "resolves a quoted anchor wrapped
  over two lines"

### RISK-harness-gate-20 — The gate record drops the untracked map, or its reader requires it

| Field        | Value                                                                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                      |
| Failure      | `initialGateRecord` writes a `GateRecord` without `treeReport()`'s `untracked` map, or `readGateRecord`/`isGateRecord` requires the field, so the record cannot name an untracked deliverable the gate proved, or an older record without the field is refused where it is history. |
| Impact       | 3 (Moderate): the record is the review's only evidence; a missing untracked map hides a deliverable added after the gate, and a required one refuses every record written before the field existed until a fresh run.                                                               |
| Likelihood   | 2 (Unlikely): the writer copies the report field and the reader is non-requiring today; a regression takes an edit to the literal or to `isGateRecord`.                                                                                                                             |
| Tier         | medium                                                                                                                                                                                                                                                                              |
| Requirements | —                                                                                                                                                                                                                                                                                   |
| Red if       | `initialGateRecord()` returns a record whose `untracked` field is absent or differs from `report.untracked`, or `readGateRecord()`/`isGateRecord()` rejects a record written without `untracked`.                                                                                   |
| Mutation     | Drop `untracked: report.untracked` from `initialGateRecord`, or add `untracked` to `isGateRecord`'s required fields, in `harness/gate/src/gate-record.ts`; the writer or the oldest-record case reds respectively.                                                                  |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                              |

**Tests**

- unit — `harness/gate/tests/unit/gate-record.test.ts` — "builds a record carrying the untracked
  map"
- unit — `harness/gate/tests/unit/gate-record.test.ts` — "reads a record without untracked"

### RISK-harness-gate-21 — The read-only tree inspector silently reports no drift or no artifact

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | `renderTreeReport` (`harness/gate/src/gate-tree.ts`) returns the empty string or drops the `tree`, tracked/untracked count or unstaged diff line; the default report prints the full `treePaths` map or omits an artifact's `drift: <n>` count or a `tracked drift`/`untracked drift` path when `treePathDrift`/`untrackedDrift` finds one; `--verbose` omits the map, `--json` is not exactly the `{ tree, treePaths, untracked }` object, or either flag is rejected as an unknown argument; `readRecord`/`readSnapshot` swallow an absent or unreadable artifact instead of printing `absent`/`unreadable`; or the report writes a file or takes the checkout lock, or the CLI exits 0 for a drifted artifact, a first review, or an unreadable artifact (with or without `--json --ticket`), so a reviewer reads a silent report as a clean tree and trusts a delta the command never printed; or the content block drops a verify task row, a red task's reason or the test totals, or invents a zero total or a title the log does not name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Impact       | 3 (Moderate): the inspector is the read-only half of the gate a Developer and Reviewer use to decide whether a record still describes the checkout, so a silent drift or an unnamed artifact sends a stale tree to review as verified; a re-read and a re-run of the gate recover.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): the drift and artifact branches are small and pinned by one spec; a regression takes an edit to a call site or a branch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Requirements | `REQ-harness-gate-08`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Red if       | A case prints no `tree`/`tracked`/`untracked`/`unstaged diff` line; the default report contains `"treePaths": {` or omits `drift: <n>`; a differing tracked or untracked path in a record or snapshot is not named; `--verbose` omits the map, `--json` does not parse to exactly `tree`/`treePaths`/`untracked`, or either flag exits 2; a missing gate record does not print `absent` or an absent snapshot does not print `no snapshot yet — first review`, a malformed one does not print `unreadable`; the CLI exits 0 for a drifted record without a snapshot or a first review, with or without `--json --ticket`; the CLI exits 0 (or 3) for an unreadable record or snapshot, or a drift finding does not outrank an unreadable artifact; the usage line after a usage error does not name `0`/`1`/`2`/`3`/`4`; a drifted path's `attribution:` line omits its class, mtime or reference time, or a deleted path invents a class instead of `mtime: absent`; the content block omits a task row, a red task's `reason:`, the summed totals or a failing title, guesses an absent artifact's content, or changes the exit code; a red task's reason is a dotted host with a port (`Server listening on https://example.com:3000`) instead of the real `path:line` below it, or a bare `file.ts:12` is not read as a `path:line` reason; or the report writes a file or takes the lock.                                                                                                                                                                                                                                                     |
| Mutation     | Return `''` from `renderTreeReport` (the print and CLI cases red), print the `current:` map in the default branch (the default case reds), drop the `drift: <n>` line from `driftLines` (the default case reds), reject `--verbose`/`--json` in `parseArguments` or ignore them in `renderTreeReport` (the flag cases red), return `[]` from the `untrackedDrift`/`treePathDrift` calls (the drift and snapshot cases red), drop the `absent`/`unreadable` branches in `readRecord`/`readSnapshot` (the absent and malformed cases red), call `acquireGateLock`/write a file in `renderTreeReport` (the read-only case reds), return 0 from `reportExitCode` always (the exit cases red), return 0 for an unreadable artifact in `reportExitCode` (the two unreadable exit cases red), put the unreadable check before the drift check in `reportExitCode` (the precedence case reds), return 0 whenever `--json` is set (the `--json --ticket` cases red), or use the first-review label in `recordArtifact` (the first-review-label case reds), or omit each drifted path's `attribution:` line or force every class to `ticket-path` (the attribution cases red), or drop the content spread or return `[]` from `renderContentBlock`, stop `parseVerifySummary` at a header, drop the `path:line` preference in `logEntry`, or return `undefined` from `parseTestTotals` (the content cases red), or widen `logEntry`'s `PATH_LINE` back to accept a dotted host with a port like `example.com:3000` (the host:port content case reds), or narrow its path segment to require a directory (`(?:[\w.-]+\/)+`, the bare `file.ts:12` case reds). |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "prints the tree, both counts and the
  unstaged diff byte length"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "default output names each drift and counts
  it without the full maps"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "spawns the built entry and exits 0"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "--verbose prints the full maps beside the
  summary"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "--json prints only the snapshot object and
  parses"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "names the tracked and untracked paths that
  differ from a gate record"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "prints an absent record as absent"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "a first review names the absent snapshot
  instead of a bare absent"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "a drifted record exits with the drift code"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "a first review exits with the no-snapshot
  code"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "--json --ticket keeps the no-snapshot code
  for a first review"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "--json --ticket keeps the drift code for a
  drifted record"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "a matching record and snapshot exit clean
  with drift: none"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "an unreadable snapshot exits with its own
  code"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "an unreadable record exits with its own
  code"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "a drift finding outranks an unreadable
  artifact"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "the usage line names every exit code after
  an unknown flag"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "prints a malformed record as unreadable"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "prints the snapshot delta when verified.json
  is present"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "a ticket Work path is attributed
  ticket-path"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "a path written after the record is
  sibling-post-record"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "a path older than the record is
  sibling-pre-record"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "a deleted path prints mtime absent"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "a present snapshot attributes against its
  verdictTime"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "writes nothing and takes no lock"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "renders task exits, the firstFillTab reason
  and the summed test totals"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "prefers a real path:line over a dotted
  host:port in a red task log"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "reads a bare file.ts:12 as a path:line
  reason"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "renders a red verify record and names an
  absent test record, keeping exit 3"
- unit — `harness/gate/tests/unit/gate-tree.test.ts` — "names an absent verify.log and an absent
  task log instead of crashing"

### RISK-harness-gate-22 — A changed-scope `test` gate under-selects and certifies a delta it never ran

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | `selectTestScope` (`harness/gate/src/change-scope.ts`) drops a dependent of a shared-package change, the site suite an app change reaches, the package GUI suite a package test change owns (`hasPackageSuite`), a testless member as a selection instead of refusing, or a test-only member; reports an unmappable or empty delta as an empty green instead of refusing; `testCommand` uses a selector that reaches the root package, or its two-phase member run drops a phase filter so an app suite runs in the concurrent phase or a member runs twice; or the selection input ignores the ticket's declared `## Work` delta, so a sibling refused path or sibling member outside it forces the full suite or widens the recorded scope, while a scoped `test` record is closure evidence for work it never ran or a member ran the wrong number of times.                                                                                                                                                                                                                                                                           |
| Impact       | 4 (Major): a scoped `test` record is a ticket's test evidence, so a missed dependent or suite reaches review as a proven green; a full re-run recovers only once someone notices the selection was wrong.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Likelihood   | 3 (Possible): the predicate is a branching mapping over members, dependents, root suites and the couplings pnpm's graph cannot see, and every GUI suite depends on it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Requirements | `REQ-harness-gate-06`, `REQ-harness-gate-07`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Red if       | An app change omits `test:site`, a shared-package change omits `test:packages`/`test:site` or the dependent fan-out, a test-only change pulls in dependents, a package GUI-suite test change omits `test:packages`, a ledger/docs-only delta runs a suite, a testless member delta reports a selection instead of refusing, a root manifest, lockfile or test config, a shared harness config or build factory, a gate selection/closure core file, or an unknown path is scoped instead of refused, an empty or member-less delta reports a selection, the member filter is not directory-scoped, the two-phase member command omits the `!./apps/*` guard from its concurrent phase or a non-app tier guard from its serial app phase, or the ticket's declared `## Work` delta does not scope the selection input so a sibling refused path or sibling member outside it forces the full suite or widens the recorded scope.                                                                                                                                                                                                           |
| Mutation     | Drop `test:site` from `addSuites` in `harness/gate/src/change-scope.ts`, so `selects an app and the site suite for an app-local code change` reds; or drop the testless-member refusal in `selectTestScope` (`!hasRunnableMember`), so `refuses a member delta whose test script is missing` reds; or drop the concurrent phase's `--filter "!./apps/*"` or the app phase's `--filter "!./packages/*"`, redding the exact-command cases `selects a package and excludes the root package from its dependent fan-out`, `runs the member alone for a test-only change` and `scopes the member run, excludes the root and appends the root suites`; or make `ticketScopedChanged` return the whole changed set unchanged (`harness/gate/src/ticket-scope.ts`), so `scopes the changed input to the ticket Work delta`, `scopes the start plan to the ticket Work delta`, `excludes a ## Read first path from the ticket delta` and `returns only the changed paths inside the resolved Work set` red; or have `ticketScopedChanged` return `[]` when `## Work` resolves no path, so `returns the whole changed set when Work is empty` reds. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Status       | partial                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

**Tests**

- unit — `harness/gate/tests/unit/change-scope.test.ts` — "selects an app and the site suite for an
  app-local code change"
- unit — `harness/gate/tests/unit/change-scope.test.ts` — "selects a shared package and its
  dependents for a code change"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "selects a package and excludes the root
  package from its dependent fan-out"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "selects a test-only change's member
  alone, with no dependents"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "selects the component suite for a package
  GUI-suite test change"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "selects nothing and says why for a ledger
  or docs-only change"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "selects nothing and says why for an oxfmt
  config change"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "selects nothing and says why for an
  oxcruise config change"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "selects nothing and says why for an
  oxlint config change"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "selects a harness member alone, with no
  app suite"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "marks a member with a package GUI suite
  from its manifest"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "refuses a member delta whose test script
  is missing"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "refuses the shared harness configs, the
  build factory, the gate and an unknown path"
- unit - `harness/gate/tests/unit/change-scope.test.ts` - "refuses a root manifest, lockfile or test
  config, naming the full gate"
- unit — `harness/gate/tests/unit/change-scope.test.ts` — "refuses a path that names no workspace
  member, not an empty selection"
- unit — `harness/gate/tests/unit/change-scope.test.ts` — "scopes the member run, excludes the root
  and appends the root suites"
- unit — `harness/gate/tests/unit/change-scope.test.ts` — "runs the member alone for a test-only
  change"
- unit — `harness/gate/tests/unit/change-scope.test.ts` — "selects the harness/gate member for a
  non-selection gate change"
- unit — `harness/gate/tests/unit/change-scope.test.ts` — "selects the harness/gate member alone for
  a test-only gate change"
- unit — `harness/gate/tests/unit/change-scope.test.ts` — "selects the harness/gate member for a
  gate vitest config change"
- unit — `harness/gate/tests/unit/ticket-scope.test.ts` — "ticket scope (RISK-harness-gate-22) >
  resolves full-path and bare-name Work targets against candidates"
- unit — `harness/gate/tests/unit/ticket-scope.test.ts` — "ticket scope (RISK-harness-gate-22) >
  excludes a ## Read first path from the ticket delta"
- unit — `harness/gate/tests/unit/ticket-scope.test.ts` — "ticket scope (RISK-harness-gate-22) >
  returns only the changed paths inside the resolved Work set"
- unit — `harness/gate/tests/unit/ticket-scope.test.ts` — "ticket scope (RISK-harness-gate-22) >
  returns the whole changed set when the body is missing"
- unit — `harness/gate/tests/unit/ticket-scope.test.ts` — "ticket scope (RISK-harness-gate-22) >
  returns the whole changed set when Work is empty"
- unit — `harness/gate/tests/unit/ticket-scope.test.ts` — "ticket scope (RISK-harness-gate-22) >
  returns the whole changed set when no resolved Work path is in changed"
- unit — `harness/gate/tests/unit/ticket-scope.test.ts` — "ticket scope (RISK-harness-gate-22) >
  finds and reads a ticket under .devtool/features"
- unit — `harness/gate/tests/unit/gate.test.ts` — "planTestRun (RISK-harness-gate-22) > scopes the
  changed input to the ticket Work delta"
- unit — `harness/gate/tests/unit/gate.test.ts` — "startGate spawns the planned command
  (RISK-harness-gate-22) > scopes the start plan to the ticket Work delta"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > passes a scoped record when a sibling refused path is outside the ticket
  delta"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a scoped record when a sibling refused path has no ticket-scoped
  delta"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks when a ticket-scoped change is outside the recorded scope"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks when a same-head baseline differs on a sibling path outside the
  ticket delta"

### RISK-harness-gate-23 — The verify runner exits 0 on a failed phase or task

| Field        | Value                                                                                                                                                                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                      |
| Failure      | The `verify` runner (`harness/gate/src/verify.ts`) stops counting failures — a failed phase does not stop the later phases, a failed task is not counted by `printSummary`, or `process.exitCode` does not reflect the failures — so `pnpm verify` exits 0 with failed tasks and the gate writes a green record for a tree its own checks reddened. |
| Impact       | 4 (Major): the gate record is the only proof a change is verified; a green record over a failed typecheck, lint or build reaches review as evidence, and the only recovery is a re-run once the runner is fixed.                                                                                                                                    |
| Likelihood   | 2 (Unlikely): the runner's stop/count/exit lines are small and untouched today; the trigger is an edit to the phase loop or the failure count.                                                                                                                                                                                                      |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                   |
| Red if       | A run whose `checks` phase holds one task that exits 1 beside tasks that exit 0 leaves `process.exitCode` 0, stops no later phase outside `--keep-going`, or prints a summary that does not count the failed task, so the record's `exit` reads 0 for a tree with a red task.                                                                       |
| Mutation     | Return `failureCount - 1` from `countFailures` (`harness/gate/src/verify-runner.ts`), set `process.exitCode = 0` unconditionally after the summary, or break the phase loop before the failed phase records its stop; the record written for a run with a failed task then reads green.                                                             |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                                    |
| Status       | partial                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `harness/gate/tests/unit/verify-runner.test.ts` — "verify runner failure accounting
  (RISK-harness-gate-23) > leaves the exit code 1 when a checks task fails beside passing tasks"
- unit — `harness/gate/tests/unit/verify-runner.test.ts` — "verify runner failure accounting
  (RISK-harness-gate-23) > stops the later phases when a phase fails outside --keep-going"
- unit — `harness/gate/tests/unit/verify-runner.test.ts` — "verify runner failure accounting
  (RISK-harness-gate-23) > counts the failed task in the summary count"

### RISK-harness-gate-24 — A changed `test` run records a scoped record with no covering full baseline

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Failure      | A no-flag `test` run whose selection names a member or root suite, or whose no-suite selection has a whole-tree changed path outside `scope.changed`, with no green full `test` record at the same `head` covering the delta, records a scoped record and spawns the selection, so `pnpm check-result` bounces it with `scope-no-baseline` and the ticket needs a second gate invocation; the run should have paid the full `pnpm test` in the same invocation and recorded `{kind: "full", reason}`. A no-suite selection whose whole-tree changed set lies in `scope.changed` is not its fallback.                                                                                                                                                                                                         |
| Impact       | 3 (Moderate): the wasted scoped attempt and the bounce cost a gate invocation, not correctness — `check-result` still fails closed — so the wrong state is recovered by the re-run it forces.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Likelihood   | 3 (Possible): the first code ticket after a commit has no same-head full record, which is the common case, so the bounce happens whenever the pre-check is missing or reads the baseline wrong.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-harness-gate-06`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Red if       | A no-flag `test` run whose selection names a member or root suite, or whose no-suite selection has an unlisted changed path, with no covering full record at its `head`, spawns a command other than `pnpm test`, records `scope.kind: "changed"`, or omits the `{kind: "full", reason}` scope; a no-suite selection whose whole-tree changed set lies in `scope.changed` is treated as its fallback; a run with a matching same-head covering baseline does not stay scoped; or a same-head baseline that differs on a path outside `scope.changed` does not fall back to the full suite.                                                                                                                                                                                                                   |
| Mutation     | Remove the `findFullTestBaseline` pre-check from `withBaselineFallback` in `startGate` (`harness/gate/src/gate.ts`); the no-baseline case reds at `expect(recorder.commands).toStrictEqual(['pnpm test'])` because the run records `changed` and spawns the scoped command; or make `testCommand` return `'pnpm test'` for an empty selection (`harness/gate/src/change-scope.ts`), so a no-suite selection spawns the full suite and `spawns nothing and records the reason for a ledger-only delta` reds at `expect(recorder.commands).toStrictEqual([])`; or drop the `!hasUnlistedChange` condition from the early return in `withBaselineFallback` (`harness/gate/src/gate.ts`), so `falls back for a no-suite ticket delta with an unlisted changed path and no baseline` reds by spawning no command. |
| Verified     | read, 2026-12-23                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**Tests**

- unit — `harness/gate/tests/unit/gate.test.ts` — "startGate baseline pre-check
  (RISK-harness-gate-24) > runs the full suite when no green full test record covers the delta"
- unit — `harness/gate/tests/unit/gate.test.ts` — "startGate baseline pre-check
  (RISK-harness-gate-24) > keeps the changed scope when a green full record at the same head covers
  the tree"
- unit — `harness/gate/tests/unit/gate.test.ts` — "startGate baseline pre-check
  (RISK-harness-gate-24) > falls back when the baseline tree differs outside the changed scope"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a scoped record with no full baseline"
- unit — `harness/gate/tests/unit/gate.test.ts` — "spawns nothing and records the reason for a
  ledger-only delta"
- unit — `harness/gate/tests/unit/gate.test.ts` — "startGate baseline pre-check
  (RISK-harness-gate-24) > falls back for a no-suite ticket delta with an unlisted changed path and
  no baseline"
- unit — `harness/gate/tests/unit/gate.test.ts` — "startGate baseline pre-check
  (RISK-harness-gate-24) > keeps a no-suite ticket delta when a same-head full baseline covers the
  whole tree"

### RISK-harness-gate-25 — Root `gate:wait` runs a source waiter or builds instead of the compiled shared entry

| Field        | Value                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                          |
| Failure      | Root `gate:wait` runs the waiter from `.ts` source or prefixes a build instead of the compiled `harness/dist/wait-for-gate.js`, so the wait needs a type-stripping runtime or rebuilds and cleans the shared folder beside a live gate. |
| Impact       | 4 (Major): `pnpm gate:wait` fails to start or deletes the entry a live gate is loading; restoring the compiled shared entry recovers.                                                                                                   |
| Likelihood   | 2 (Unlikely): only an edit to the root script reaches it; the script is one literal command.                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                    |
| Requirements | `REQ-harness-gate-02`                                                                                                                                                                                                                   |
| Red if       | Root `gate:wait` is not exactly `node harness/dist/wait-for-gate.js`, names `.ts`, or contains `build:`.                                                                                                                                |
| Mutation     | Point root `gate:wait` at `node harness/gate/src/wait-for-gate.ts` (`package.json:18`); `harness/gate/tests/unit/wait-script.test.ts` "runs the compiled waiter from the shared folder" then reds.                                      |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                  |

**Tests**

- unit — `harness/gate/tests/unit/wait-script.test.ts` — "runs the compiled waiter from the shared
  folder"

### RISK-harness-gate-26 — The waiter gains a separate build output or `build:wait` script

| Field        | Value                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                      |
| Failure      | `harness/gate` adds a `build:wait` script or emits `wait-for-gate` into a separate `dist-wait` folder or entry, so a wait-only build cleans or shadows the shared entry another process is loading. |
| Impact       | 3 (Moderate): a wait-only build can delete or shadow the shared entry a live gate loads and adds a build path to maintain; removing the script or extra output recovers.                            |
| Likelihood   | 2 (Unlikely): only an edit to the member manifest or its tsdown config reaches it.                                                                                                                  |
| Tier         | medium                                                                                                                                                                                              |
| Requirements | `REQ-harness-gate-02`                                                                                                                                                                               |
| Red if       | `harness/gate/package.json` declares `build:wait`, the tsdown config lacks the single `'wait-for-gate'` entry at `HARNESS_OUT_DIR`, or names `dist-wait`.                                           |
| Mutation     | Add `"build:wait": "tsdown"` to `harness/gate/package.json`; `harness/gate/tests/unit/wait-script.test.ts` "starts no build and has no separate output" then reds.                                  |
| Verified     | read, 2026-12-21                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                              |

**Tests**

- unit — `harness/gate/tests/unit/wait-script.test.ts` — "starts no build and has no separate
  output"

### RISK-harness-gate-27 — `verify:risks` passes an unmapped requirement or an undeclared citation

| Field        | Value                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                            |
| Failure      | `verify:risks` passes a declared `REQ` no risk names, an undeclared `RISK` citation, a test that cites a `REQ`, a member with no ledger or a stray document, so a broken risk-requirement chain stays green.                                              |
| Impact       | 4 (Major): the gate is the only proof that requirements map to risks and citations resolve; a green gate certifies a ledger chain nobody can trust, and recovery is a doc or reader fix plus a re-run.                                                    |
| Likelihood   | 2 (Unlikely): each check is a small pure scan.                                                                                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                      |
| Requirements | `REQ-harness-gate-04`                                                                                                                                                                                                                                     |
| Red if       | A declared `REQ` no `Requirements` row names passes `checkRequirements`, an undeclared `RISK` citation passes, a test citing a declared `REQ` passes, a member or tool with no ledger passes, or a stray `<member>/REQUIREMENTS.md` or `RISKS.md` passes. |
| Mutation     | Return `[]` from `checkRequirements` (`harness/gate/src/verify-risks.ts`), so `a declared REQ no Requirements row names fails` reds.                                                                                                                      |
| Verified     | read, 2026-12-16                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a declared REQ no Requirements row names
  fails"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "an undeclared RISK citation fails, naming
  the file and the id"
- unit - `harness/gate/tests/unit/verify-risks.test.ts` - "an undeclared RISK cited in a root
  `tests/<tier>` spec fails, naming the file"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "an undeclared RISK cited in a
  `tests/workspace` spec fails, naming the file"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "an undeclared RISK cited in a
  `tools/<tool>/tests` spec fails, naming the file"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a member with no ledger fails, naming
  both missing documents"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a tool with no ledger fails, naming both
  missing documents"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a tool with only a requirements document
  fails, naming the risks document"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a test citing a declared REQ fails,
  because tests cite risks"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a stray `<member>/REQUIREMENTS.md` fails"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a stray `<member>/RISKS.md` fails"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "reads a tool ledger and passes when its
  risk is cited"

### RISK-harness-gate-28 — A ledger row disagrees with its summary table or `Medium+ totals`

| Field        | Value                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                            |
| Failure      | `verify:risks` passes a ledger whose summary table or `Medium+ totals` line disagrees with its sections, so the gate certifies a ledger whose own counts are wrong.                                                                                       |
| Impact       | 3 (Moderate): a reader trusts a wrong summary or count; fixing the row or totals and re-running recovers.                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): the reconciliation is a small pure scan pinned on both sides.                                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                    |
| Requirements | `REQ-harness-gate-04`                                                                                                                                                                                                                                     |
| Red if       | A heading with no summary-table row, a summary-table row with no heading, a Tier/Kind/Status mismatch, a `Medium+ totals` count that disagrees or overcounts, a missing Status field, or a ledger missing its table or totals line passes `verify:risks`. |
| Mutation     | Skip `reconcileLedger` in `checkRiskLedgerSummaries` (`harness/gate/src/verify-risks-summary.ts`), so `a heading with no summary-table row fails, naming the id` reds.                                                                                    |
| Verified     | read, 2026-12-16                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a heading with no summary-table row
  fails, naming the id"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a summary-table row with no heading
  fails, naming the id"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a Tier mismatch between the table and its
  section fails, naming the field and id"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a Kind mismatch between the table and its
  section fails, naming the field and id"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a Status mismatch between the table and
  its section fails, naming the field and id"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a Medium+ totals count that disagrees
  with the table fails, naming the field and file"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "an overcounted Medium+ totals line fails,
  naming the field and file"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a section missing a Status field row
  fails, naming the file, id and field"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a ledger missing its summary table fails,
  naming the file"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a ledger missing its Medium+ totals line
  fails, naming the file"

### RISK-harness-gate-29 — `MARKER` accepts or rejects the wrong risk id shape

| Field        | Value                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                    |
| Failure      | `MARKER` accepts an id shape the other reader rejects, or rejects a tool-namespaced id or a valid id shape, so one reader cannot see a citation the other writes. |
| Impact       | 3 (Moderate): a citation is missed or a bogus id is accepted; fixing the shared marker and re-running recovers.                                                   |
| Likelihood   | 2 (Unlikely): the id shape is one shared pattern.                                                                                                                 |
| Tier         | medium                                                                                                                                                            |
| Requirements | `REQ-harness-gate-04`                                                                                                                                             |
| Red if       | `MARKER` rejects a tool-namespaced id in either reader, or accepts a single-digit suffix or an unknown namespace.                                                 |
| Mutation     | Drop `tool` from `MARKER` (`harness/gate/src/ids.ts`), so `accepts a tool-namespaced id in both readers` reds.                                                    |
| Verified     | read, 2026-12-16                                                                                                                                                  |
| Status       | tested                                                                                                                                                            |

**Tests**

- unit — `harness/gate/tests/unit/ids.test.ts` — "accepts a namespaced and a flat id in both
  readers"
- unit — `harness/gate/tests/unit/ids.test.ts` — "accepts a tool-namespaced id in both readers"
- unit — `harness/gate/tests/unit/ids.test.ts` — "rejects a single-digit suffix and an unknown
  namespace"

### RISK-harness-gate-30 — The check-result CLI exits 0 or drops findings on a blocking Result

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                          |
| Failure      | The check-result CLI exits 0 regardless of `report.blocking`, or drops the findings from `--json`, so a blocking fixture reads green or cannot be read by the Reviewer. |
| Impact       | 3 (Moderate): the Reviewer's only machine read of a Result says green for a blocking fixture; re-running after the fix recovers.                                        |
| Likelihood   | 2 (Unlikely): the CLI maps one report field to one exit code and prints one JSON array.                                                                                 |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-harness-gate-05`                                                                                                                                                   |
| Red if       | The CLI exits 0 for a blocking fixture, omits the finding from `--json`, or fails to exit 0 for a valid Result.                                                         |
| Mutation     | Set the check-result CLI exit to 0 regardless of `report.blocking`, so `exits 1 naming a ticket path that moved after the record` reds.                                 |
| Verified     | read, 2026-12-16                                                                                                                                                        |
| Status       | tested                                                                                                                                                                  |

**Tests**

- unit — `harness/gate/tests/unit/check-result.test.ts` — "exits 0 for a Result its record and
  working tree back"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "exits 1 naming a ticket path that moved
  after the record"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "emits the findings as JSON"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "exits 1 naming an unresolved root-file
  citation"

### RISK-harness-gate-31 — The summary parser drifts from its producer or reads a task's log wrongly

| Field        | Value                                                                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                              |
| Failure      | The shared `verify-summary` producer and parser drift so a row does not parse back to its exit, a task no summary row names reports `undefined` instead of blocking, or the log collector swallows a failed task log or reports a passing task as blocking. |
| Impact       | 3 (Moderate): a failed task's evidence reads green or a passing task blocks the hand-over; a re-read and re-run recover.                                                                                                                                    |
| Likelihood   | 2 (Unlikely): the producer and parser are small pure branches pinned on both sides.                                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                      |
| Requirements | `REQ-harness-gate-05`                                                                                                                                                                                                                                       |
| Red if       | A row the producer formats does not parse back to its exit (`ok` to `0`, `FAILED (exit N)` to `N`), a task no row names returns a value, a passing task that prints is reported blocking, or a failing task's log is not blocking.                          |
| Mutation     | Change the producer's `ok` token to `okay` in `harness/gate/src/verify-summary.ts`, so `parses an ok row and a FAILED row back to their exits` reds.                                                                                                        |
| Verified     | read, 2026-12-16                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                      |

**Tests**

- unit — `harness/gate/tests/unit/check-result.test.ts` — "parses an ok row and a FAILED row back to
  their exits"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "returns undefined for a task no row
  names"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not block a passing task that
  prints"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a failing task's output"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks a task log when no summary row
  names its exit"

### RISK-harness-gate-32 — `renderScaffold` turns a red record green or fabricates its totals

| Field        | Value                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                             |
| Failure      | `renderScaffold` turns a red record green, fabricates a test total, quotes a `tree`, `duration` or record path from a run other than the recorded one, pre-fills a section, or drops a present record, so the scaffold certifies a build that was not run. |
| Impact       | 3 (Moderate): the Reviewer reads a wrong quoted tree or total for a change that was not recorded; a re-read and a re-run recover.                                                                                                                          |
| Likelihood   | 2 (Unlikely): each rendering branch is pinned by one spec.                                                                                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                                                                     |
| Requirements | `REQ-harness-gate-05`                                                                                                                                                                                                                                      |
| Red if       | A red record renders as `exit 0`, a test total is fabricated or includes the `Test Files` count, a `tree`/`duration`/record path names another run, a section is pre-filled, or a present record is dropped.                                               |
| Mutation     | Emit `exit 0` for `record.exit` in `renderScaffold` (`harness/gate/src/scaffold-result.ts`), so `quotes a red record non-zero exit instead of turning it green` reds.                                                                                      |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                           |
| Status       | partial                                                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "quotes a green record exit, tree,
  duration, path and test totals"
- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "quotes a red record non-zero exit
  instead of turning it green"
- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "leaves the manual checklist and
  recorded sections empty for the Developer"
- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "sums every suite summary line and
  ignores the Test Files count"
- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "returns undefined when no summary line
  can be read"
- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "prints both MISSING lines and exits 1
  for a ticket with no records"
- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "renders the present record and names
  the missing one"

### RISK-harness-gate-33 — Path parsing mints a bare root file or counts a Work read as a write claim

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Failure      | A `### Changed` bullet opening with a full `→/RISKS.md` path mints a separate bare `RISKS.md` claim and blocks `claimed-unchanged`; a `## Work` line reading a file through `git show <rev>:<path>` (a root file included) or `path:line` is counted as a write claim and blocks `unclaimed-change`; a nested `package.json`/`tsconfig.json` path is truncated to `package.js`/`tsconfig.js`; or an extension the tokenizer omits truncates a path (a dotted `playwright.config.ts.tmpl` to `playwright.config.ts` or a bare `model.tmpl` name dropped) so a `### Changed` bullet blocks `claimed-unchanged`, a `## Work` line loses the real claim, or drift is read against the truncated path. |
| Impact       | 3 (Moderate): a clean Result blocks on a fake claim; re-reading the paths and re-running recovers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Likelihood   | 2 (Unlikely): each path tokenizer branch is pinned by one spec.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Requirements | `REQ-harness-gate-05`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Red if       | A `### Changed` bullet opening with a full `→/RISKS.md` path mints a bare `RISKS.md` claim, a `## Work` read through `git show <rev>:<path>` or `path:line` is counted as a write claim, a nested `package.json`/`tsconfig.json` path is truncated to `package.js`/`tsconfig.js`, or a path whose extension the tokenizer omits (such as `.tmpl`) is truncated so a `### Changed` bullet, `## Work` line or drift check reads the truncated path.                                                                                                                                                                                                                                                 |
| Mutation     | Order `PATH_TOKEN`'s extension alternation shortest-first (`js` before `json`, `ts` before `tsx`) so a nested `package.json` matches as `package.js`, so `reads a nested package.json as the whole path in ### Changed and ## Work` reds; or drop `tmpl` from `PATH_TOKEN` and `BARE_FILE` (`harness/gate/src/check-result/parse.ts`), so the two `.tmpl` path-token cases red.                                                                                                                                                                                                                                                                                                                   |
| Verified     | read, 2026-12-20                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not mint a bare RISKS.md from a full
  path in ### Changed"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not count a Work git-show or
  path:line read as a claim"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "does not count a Work HEAD:root-file read
  as a claim"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks drift on a root RISKS.md beside
  nested RISKS.md files"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "blocks an omitted root package.json claim
  beside a nested package.json"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "reads a nested package.json as the whole
  path in ### Changed and ## Work"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "check-result analysis
  (RISK-harness-gate-05) > reads a dotted .ts.tmpl path as the whole path in ### Changed, ## Work
  and drift (RISK-harness-gate-33)"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "check-result analysis
  (RISK-harness-gate-05) > reads a bare .tmpl name as a whole path token (RISK-harness-gate-33)"

### RISK-harness-gate-34 — A test run records no scope or accepts a caller-chosen one

| Field        | Value                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                             |
| Failure      | A `test` run spawns the selection without storing the `scope` it ran, or a full fallback's record does not carry `{kind: "full", reason}`, or the CLI still accepts a scope flag, or `planTestRun` takes a caller-chosen scope, so a reviewer cannot tell a scoped record from a full one. |
| Impact       | 4 (Major): the gate record no longer says what it ran, so a scoped record is read as a full proof of the tree; a re-run after the fix recovers.                                                                                                                                            |
| Likelihood   | 2 (Unlikely): the record shape and plan call are small, pinned behind the runner.                                                                                                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-harness-gate-06`, `REQ-harness-gate-07`                                                                                                                                                                                                                                               |
| Red if       | A `test` run's record does not carry its `scope`, a full fallback's record does not carry `{kind: "full", reason}`, the CLI still accepts a scope flag, or `planTestRun` takes a caller-chosen scope.                                                                                      |
| Mutation     | Omit `scope` from `initialGateRecord` (`harness/gate/src/gate-record.ts`), so `writes the scope a changed run applied` reds.                                                                                                                                                               |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                           |
| Status       | partial                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/gate/tests/unit/gate.test.ts` — "spawns the scoped command and records the scope"
- unit — `harness/gate/tests/unit/gate.test.ts` — "spawns the full gate and records a full scope on
  an unmappable delta"
- unit — `harness/gate/tests/unit/gate.test.ts` — "spawns nothing and records the reason for a
  ledger-only delta"
- unit — `harness/gate/tests/unit/gate-record.test.ts` — "writes the scope a changed run applied"
- unit — `harness/gate/tests/unit/gate-record.test.ts` — "omits the scope when a run has none"
- unit — `harness/gate/tests/unit/gate.test.ts` — "rejects --full as an unknown argument"
- unit — `harness/gate/tests/unit/gate.test.ts` — "rejects --changed as an unknown argument"

### RISK-harness-gate-35 — `check-result` accepts a scoped record that does not cover the delta

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Failure      | `analyseResult` (`harness/gate/src/check-result/analyse.ts`) accepts a scoped record — with a selected member or root suite — whose `scope` does not cover the current delta, that descends from no green full `test` record at the same `head`, whose baseline tree differs on a path outside the scoped `scope.changed`, or whose present-but-malformed `scope` reads as full or throws (`isFullTestBaseline` in `harness/gate/src/test-baseline.ts`), so a scoped record becomes closure evidence for work it never ran. |
| Impact       | 4 (Major): a scoped `test` record is a ticket's test evidence, so an uncovered delta reaches review as a proven green; a full re-run recovers only once someone notices the selection was wrong.                                                                                                                                                                                                                                                                                                                            |
| Likelihood   | 3 (Possible): the closure check reads the selection predicate, baseline records and a record's scope shape.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-harness-gate-06`, `REQ-harness-gate-07`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Red if       | `analyseResult` passes a scoped record whose selection names a member or root suite with no green full baseline at the same `head`, with a same-head baseline whose tree differs on a path outside the scoped `scope.changed`, with a selected member, root suite or changed path outside its recorded `scope`, or with a present-but-malformed `scope` (absent, it reads as full).                                                                                                                                         |
| Mutation     | Drop `scopeFindings` from `analyseResult` in `harness/gate/src/check-result/analyse.ts`, so `blocks a changed path outside the recorded scope` reds.                                                                                                                                                                                                                                                                                                                                                                        |
| Verified     | read, 2026-12-16                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > passes a scoped record whose scope covers the delta against a full
  baseline"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a changed path outside the recorded scope"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a scoped record with no full baseline"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > reads a record with no scope as full"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a same-head baseline whose record is not green"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a same-head baseline that is itself scoped"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a same-head baseline with a null scope rather than throwing"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a baseline for a different head"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a same-head baseline whose tree differs outside the recorded
  scope"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks when the workspace membership could not be read"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks when the current delta cannot be mapped by the selection
  predicate"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a recorded scope that omits a selected member"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a recorded scope that omits a selected root suite"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a record with a null scope instead of reading it as full"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a record with a scope with an unknown kind instead of reading it
  as full"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a record with a changed scope missing its fields instead of
  reading it as full"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-harness-gate-22) > blocks a record with a string scope instead of reading it as full"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "check-result CLI (RISK-harness-gate-05) >
  accepts a scoped record whose scope covers the delta against a full baseline"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "check-result CLI (RISK-harness-gate-05) >
  blocks a scoped record whose scope omits a changed path"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "check-result CLI (RISK-harness-gate-05) >
  blocks a null-scope test record as malformed rather than throwing"
- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "scoped test record rendering
  (RISK-harness-gate-22) > quotes a scoped record scope and the full baseline it descends from"
- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "scoped test record rendering
  (RISK-harness-gate-22) > renders a record with no scope as full"
- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "findMissingRecords
  (RISK-harness-gate-05)
    > finds a sibling full test record for the scoped head and quotes it"
- unit — `harness/gate/tests/unit/scaffold-result.test.ts` — "findMissingRecords
  (RISK-harness-gate-05) > renders a null-scope test record as malformed rather than throwing"

### RISK-harness-gate-36 — `scopeFindings()` blocks a valid no-suite changed record with `scope-no-baseline`

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Failure      | `scopeFindings()` in `harness/gate/src/check-result/scope.ts` requires a full `test` baseline for a no-suite changed record (`members: []`, `suites: []`) whose whole-tree changed set lies inside `scope.changed`, so `pnpm check-result` blocks the valid record with `scope-no-baseline` even though the run spawned nothing; or it passes a no-suite record whose whole-tree changed set includes a path outside `scope.changed` without a covering same-head full baseline. Re-running `pnpm gate test` writes the same no-suite record for the first case and the ticket loops without ever reaching review.                                                                                                                                                            |
| Impact       | 4 (Major): a valid verify-only, ledger/docs/config-only ticket at a fresh head with no full baseline is blocked from review, and a no-suite record with an unlisted changed path escapes closure without a covering baseline; fixing the checker recovers it without re-running a suite.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Likelihood   | 3 (Possible): the first no-suite ticket after a commit has no same-head full baseline, the common case for a no-suite delta.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-harness-gate-07`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Red if       | `analyseResult` blocks a no-suite changed record whose whole-tree changed set lies in `scope.changed` with `scope-no-baseline`, passes a no-suite changed record with an unlisted changed path and no covering same-head full baseline without `scope-no-baseline`, passes a no-suite changed record whose current delta selects a member or root suite without `scope-under-selects`, or passes a no-suite changed record whose current delta cannot be mapped without `scope-unmappable`.                                                                                                                                                                                                                                                                                   |
| Mutation     | Make `baselineRequired` return `true` for every changed record in `scopeFindings` (`harness/gate/src/check-result/scope.ts`), so `passes a no-suite changed scope without a full baseline` reds with `scope-no-baseline`; drop the unlisted-changed-path disjunct from `baselineRequired`, so `blocks a no-suite ticket delta when an unlisted changed path has no full baseline` and `blocks a no-suite ticket delta when a same-head baseline differs on the unlisted path` red by passing the record; return `[]` before the selection recompute, so `blocks a no-suite changed scope when the current delta selects a member` reds with `scope-under-selects` and `blocks a no-suite changed scope when the current delta cannot be mapped` reds with `scope-unmappable`. |
| Verified     | read, 2026-12-23                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

**Tests**

- unit — `harness/gate/tests/unit/check-result.test.ts` — "no-suite changed record closure
  (RISK-harness-gate-36) > passes a no-suite changed scope without a full baseline"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "no-suite changed record closure
  (RISK-harness-gate-36) > blocks a no-suite ticket delta when an unlisted changed path has no full
  baseline"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "no-suite changed record closure
  (RISK-harness-gate-36) > blocks a no-suite ticket delta when a same-head baseline differs on the
  unlisted path"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "no-suite changed record closure
  (RISK-harness-gate-36) > passes a no-suite ticket delta when a same-head baseline covers the whole
  tree"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "no-suite changed record closure
  (RISK-harness-gate-36) > blocks a no-suite changed scope when the current delta selects a member"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "no-suite changed record closure
  (RISK-harness-gate-36) > blocks a no-suite changed scope when the current delta cannot be mapped"
- unit — `harness/gate/tests/unit/check-result.test.ts` — "check-result CLI (RISK-harness-gate-05) >
  accepts a no-suite test record without a full baseline"

### RISK-harness-gate-37 — The scoped test command emits no app phase for an app test-only change

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Failure      | `testCommand`'s app-phase guard checks only `hasDependents` and drops the `directory.startsWith('apps/')` disjunct, so a test-only change to an app (`apps/<app>/tests/...`, `hasDependents` false) emits no member phase. The command runs only `pnpm run test:prepare` (and any root suites) and exits 0 while the recorded scope names `apps/<app>`, so the `test` record certifies an app spec edit with no member tests run. |
| Impact       | 4 (Major): a scoped `test` record is closure evidence for the ticket, so a missed app test run reaches review as a proven green; re-running the full suite once someone notices recovers.                                                                                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): the guard carries both disjuncts today; an edit dropping the `apps/` disjunct is the trigger, and any later app test-only change is the reachable state.                                                                                                                                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-harness-gate-06`, `REQ-harness-gate-07`                                                                                                                                                                                                                                                                                                                                                                                      |
| Red if       | An `apps/<app>/tests/unit/...` test-only change emits a `testCommand` with no `--workspace-concurrency=1` app phase and no member test run, while the scope names `apps/<app>`.                                                                                                                                                                                                                                                   |
| Mutation     | Drop `member.directory.startsWith('apps/') \|\|` from the app-phase condition in `testCommand` (`harness/gate/src/change-scope.ts`), leaving only `member.hasDependents`; the command for an `apps/*` test-only change is only `pnpm run test:prepare` and the suite stays green.                                                                                                                                                 |
| Verified     | read, 2026-12-23                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `harness/gate/tests/unit/change-scope.test.ts` — "testCommand (RISK-harness-gate-22) > runs
  the app phase for an app test-only change"

### RISK-harness-gate-39 — The risk gate mis-splits a ledger field row's pipes

| Field        | Value                                                                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                      |
| Failure      | `verify:risks` stops flagging an unescaped `                                                                                                                                                                                                                                                                        | ` in a ledger field row or splits escaped pipes/backslashes wrongly, so a field row yields the wrong cells (a Requirements row can lose REQ ids) and a malformed ledger passes clean, or an escaped pipe fails a valid ledger. |
| Impact       | 3 (Moderate): a malformed ledger or lost requirement mapping passes the gate; a valid ledger is rejected until the row is fixed.                                                                                                                                                                                    |
| Likelihood   | 2 (Unlikely): the splitter is one loop over the row; an edit to the boundary or backslash parity reaches it.                                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-harness-gate-04`                                                                                                                                                                                                                                                                                               |
| Red if       | An unescaped pipe row yields no problem, or an escaped pipe/escaped backslash is mis-split.                                                                                                                                                                                                                         |
| Mutation     | Drop the `pipes !== headerPipes` problem in `collectRiskedRequirements` (`harness/gate/src/verify-risks-ledger.ts:187-196`), redding `an unescaped pipe in a field row fails, the escaped form passes`; or break the backslash parity count in `splitCells` (`:116-137`), redding the escaped-pipe/backslash cases. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                              |

**Tests**

- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "an unescaped pipe in a field row fails,
  the escaped form passes"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "a Requirements value with an escaped pipe
  keeps every REQ after it"
- unit — `harness/gate/tests/unit/verify-risks.test.ts` — "an escaped backslash leaves the pipe a
  boundary, an escaped pipe does not"
