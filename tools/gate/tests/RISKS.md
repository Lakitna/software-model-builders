# Risks — tool-gate (`@repo/tool-gate`)

The gate's lock, wait, verification checks and Result and Scaffold readers. The workspace tier also
pins several of these behaviours. The 2026-12-09 move brought the former root rows here; the rows
that only restated a failure already recorded below have merged into their survivor, and the rest
merge once the spec citations that still name them move.

Medium+ totals: 11 tested · 4 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                | Tier   | Kind           | Status   |
| ------------------- | ------ | -------------- | -------- |
| `RISK-tool-gate-01` | high   | test-integrity | partial  |
| `RISK-tool-gate-02` | high   | test-integrity | tested   |
| `RISK-tool-gate-03` | high   | test-integrity | tested   |
| `RISK-tool-gate-04` | high   | test-integrity | tested   |
| `RISK-tool-gate-05` | medium | test-integrity | partial  |
| `RISK-tool-gate-08` | high   | test-integrity | partial  |
| `RISK-tool-gate-10` | medium | test-integrity | tested   |
| `RISK-tool-gate-11` | high   | test-integrity | tested   |
| `RISK-tool-gate-12` | medium | test-integrity | tested   |
| `RISK-tool-gate-15` | medium | test-integrity | partial  |
| `RISK-tool-gate-16` | low    | model          | low_risk |
| `RISK-tool-gate-17` | high   | test-integrity | tested   |
| `RISK-tool-gate-18` | low    | model          | low_risk |
| `RISK-tool-gate-19` | high   | test-integrity | tested   |
| `RISK-tool-gate-20` | medium | test-integrity | tested   |
| `RISK-tool-gate-21` | medium | test-integrity | tested   |
| `RISK-tool-gate-22` | high   | test-integrity | tested   |

### RISK-tool-gate-01 — The checkout lock lets two gates share a tree or wedges the next gate

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | `acquireGateLock` ignores `isAlive` and steals a live run's lock, steals a freshly created empty lock, treats an unreadable lock as a live owner so no gate can start, never replaces a lock left by a killed run, deletes a lock another run holds, or locks only the `test` gate so two `verify` runs share one `dist/` and `.tsbuildinfo`; a lock that is not taken also lets two `test` runs share one serve server, so the run that spawned it kills it at teardown and the second reports a burst of `net::ERR_CONNECTION_REFUSED` as test failures while both rebuild `dist/`. |
| Impact       | 4 (Major): a second gate shares one `dist/` and writes records over a build it did not make, a whole `test` suite reads red for infrastructure when that server dies, or every gate blocks until the lock file is removed by hand; a clean re-run recovers once the lock is fixed.                                                                                                                                                                                                                                                                                                    |
| Likelihood   | 3 (Possible): the repo runs several agents on one checkout, and the lock is the only guard.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-tool-gate-01`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | `acquireGateLock` on a lock held by a live pid returns `{ acquired: true }`, on a freshly created empty lock returns `{ acquired: true }`, on an unreadable file returns not-acquired, a lock left by a killed run is not replaced, a release path deletes a lock another pid still holds, or a `verify` run takes no lock.                                                                                                                                                                                                                                                           |
| Mutation     | Make `acquireGateLock` ignore `isAlive(owner.pid)` and take the stale branch every time, treat an empty file as absent, return `{ acquired: false }` on a parse failure, treat every present lock as live so a dead-pid lock is never replaced, keep the lock conditional on `gate === 'test'`, or drop the owner check in `releaseGateLock`.                                                                                                                                                                                                                                         |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | partial                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "refuses to steal a freshly created,
  still-empty lock"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "refuses while this process holds the lock,
  naming the owner"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "replaces a stale lock from a killed run and
  reports it"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "treats an unreadable lock as stale rather than
  wedging the next gate"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "never deletes a lock that belongs to another
  run"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "locks every gate, not only test"

### RISK-tool-gate-02 — A wait accepts another ticket's record or never settles

| Field        | Value                                                                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                           |
| Failure      | `waitForRecord` resolves on a record addressed to another ticket, never settles at its deadline, leaves an earlier run's record in place, or has a default deadline at or over the shell tool's foreground limit.                                                                                        |
| Impact       | 4 (Major): an agent reads a finished run's exit as the one it just started, or the wait hangs until the shell kills it; the evidence names a run that did not happen on this tree, and a clean re-run recovers.                                                                                          |
| Likelihood   | 2 (Unlikely): needs a leftover record or a one-line return edit; the record path is per ticket.                                                                                                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-tool-gate-02`                                                                                                                                                                                                                                                                                       |
| Red if       | A wait started for `alpha-ticket` resolves on a record whose `ticket` is `beta-ticket`, a wait with no record never settles `{ ready: false }`, `clearGateRecord` leaves the previous record, or `DEFAULT_TIMEOUT_SECONDS` is 120 or more.                                                               |
| Mutation     | Delete the `value.ticket === ticket` clause from `isRecordFor` (`tools/gate/src/wait-for-gate.ts`), make `waitForRecord` return not-ready once without polling, leave `clearGateRecord` a no-op, set `DEFAULT_TIMEOUT_SECONDS` to 300, or remove the deadline timer so a record-less wait never settles. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                   |

**Tests**

- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "resolves with the record when it is
  written after the wait starts"
- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "accepts a valid record already on disk, as
  the re-issued wait sees it"
- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "settles not ready at the deadline when no
  record is written"
- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "does not accept a record that belongs to
  another ticket"
- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "clearGateRecord removes a record left by
  an earlier run"
- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "the default deadline stays under the shell
  tool foreground limit"

### RISK-tool-gate-03 — The encoding or baseline check reads a failed state as clean

| Field        | Value                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                          |
| Failure      | `scanEncoding` stops redding a file carrying U+FFFD or the cp1252 mojibake of an em dash, or `evaluateBaselineDrift` returns exit 0 for a moved baseline, ignores the reseed signal so an intentional reseed can never land, or treats any value other than `GATE_BASELINE_RESEED=1` as a reseed.                                                       |
| Impact       | 4 (Major): a non-UTF-8 write ships as intended text or a moved baseline becomes the new approved picture while the gate reports green; a re-write from a clean source or a re-capture recovers, but only if someone notices.                                                                                                                            |
| Likelihood   | 2 (Unlikely): both scanners are small and pinned; a regression takes an edit to one pattern or the reseed branch.                                                                                                                                                                                                                                       |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-tool-gate-03`                                                                                                                                                                                                                                                                                                                                      |
| Red if       | A changed file carrying U+FFFD or the cp1252 mojibake passes `scanEncoding`, a moved baseline exits 0 without `GATE_BASELINE_RESEED=1`, an intentional reseed with the exact flag exits 1, or a different reseed value is accepted.                                                                                                                     |
| Mutation     | Drop the `REPLACEMENT` check from `scanEncoding` (`tools/gate/src/verify-encoding.ts`), drop the `MOJIBAKE_EM_DASH` pattern, return `exitCode: 0` unconditionally from `evaluateBaselineDrift` (`tools/gate/src/verify-baseline-drift.ts`), require an exact value that is never read so the reseed case reds, or treat any value as the reseed signal. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reds a file carrying U+FFFD, naming its
  line"
- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reds a cp1252 em dash, naming its line"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "reds when a baseline moved"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "passes a moved baseline under
  GATE_BASELINE_RESEED=1"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "does not treat another value as
  the reseed signal"

### RISK-tool-gate-04 — The pointer or requirement-risk check passes a stale link

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | The reference lint reports a valid pointer or misses a stale step, anchor, out-of-range `path:line` or missing `path:line` target, reports an empty scan clean; `verify:risks` passes a declared `REQ` no risk names, an undeclared `RISK` citation, a test that cites a `REQ`, a member with no ledger or a stray document; or `MARKER` accepts an id shape the other reader rejects.    |
| Impact       | 4 (Major): the gate is the only proof that citations resolve and requirements map to risks; a green gate certifies a ledger chain nobody can trust, and recovery is a doc or reader fix plus a re-run.                                                                                                                                                                                    |
| Likelihood   | 2 (Unlikely): each check is a small pure scan pinned on both sides.                                                                                                                                                                                                                                                                                                                       |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                      |
| Requirements | `REQ-tool-gate-04`                                                                                                                                                                                                                                                                                                                                                                        |
| Red if       | A stale `analyzer.md step 6`, an out-of-range `path:line` or a missing `path:line` target passes, an empty scan reports clean, a declared `REQ` no `Requirements` row names passes `checkRequirements`, an undeclared `RISK` citation passes, a valid `§` or step pointer or a declared ledger id is rejected, or `MARKER` rejects a tool-namespaced id or accepts a single-digit suffix. |
| Mutation     | Drop the `document.steps.has` check in the reference resolver (`tools/gate/src/references/resolve.ts`), return `[]` from `checkRequirements` (`tools/gate/src/verify-risks.ts`), compare an anchor heading by full equality so a valid `§` with a suffix fails, or drop `tool` from `MARKER` (`tools/gate/src/ids.ts`).                                                                   |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags a stale analyzer.md step 6"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags an anchor the target no longer
  carries"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags a stale child segment instead of
  falling back to its parent"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "passes a line inside the target and
  flags one past its end"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags a missing file:line target"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "passes a step the target still
  numbers"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "passes a valid § Analysis › Write the
  spec"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "ignores a pointer quoted in a fenced
  example"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "fails an empty scan instead of
  reporting clean"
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
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "reads a tool ledger and passes when its
  risk is cited"
- unit — `tools/gate/tests/unit/ids.test.ts` — "accepts a namespaced and a flat id in both readers"
- unit — `tools/gate/tests/unit/ids.test.ts` — "accepts a tool-namespaced id in both readers"
- unit — `tools/gate/tests/unit/ids.test.ts` — "rejects a single-digit suffix and an unknown
  namespace"

### RISK-tool-gate-05 — The Result or Scaffold reader certifies a contradiction

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | `analyseResult` misses a structural contradiction in a ticket's `## Result` (a missing or foreign record, ticket-path or added-file drift, an unresolved `path:line`, an undeclared `RISK` or `REQ`, an unanswered checklist item, a failing task log) and the CLI exits 0; or `renderScaffold` turns a red record green, fabricates a test total, quotes a `tree`, `duration` or record path from a run other than the recorded one, pre-fills a section, or drops a present record. |
| Impact       | 3 (Moderate): the Developer's hand-over and the Reviewer's agenda rest on this structural read, so a missed contradiction reaches review as a claimed-green change, and a wrong quoted tree certifies a build that was not run; a re-read and a re-run recover.                                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): each classification is a small pure branch pinned by one spec.                                                                                                                                                                                                                                                                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-tool-gate-05`                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | A valid fixture does not return `{ blocking: 0 }`; a missing or foreign record, drift, an unresolved citation, an undeclared `RISK` or `REQ`, an unanswered checklist item or a failing log is not Blocking and the CLI exits 0; or a red record renders as `exit 0`, a test total is fabricated or includes the `Test Files` count, a `tree`, `duration` or record path names a run other than the recorded one, a section is pre-filled, or a present record is dropped.            |
| Mutation     | Return `[]` from `analyseResult` (`tools/gate/src/check-result/analyse.ts`), drop its `isRequirementId` branch so an undeclared `REQ-*` passes, emit `exit 0` for `record.exit` in `renderScaffold`, return a zero total from `parseTestTotals` for an empty log (`tools/gate/src/scaffold-result.ts`), count the `Test Files` line as passed tests, or emit the ticket id as the quoted `tree`.                                                                                      |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | partial                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `tools/gate/tests/unit/check-result.test.ts` — "passes a Result its own record and working
  tree back"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a missing gate record"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a record that names another ticket"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks ticket-path drift and reports
  sibling drift"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks an unresolved path:line citation"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a RISK id no ledger declares"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks an unanswered checklist item"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "blocks a failing encoding or baseline task
  log"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "returns undefined for a task no row names"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "exits 0 for a Result its record and working
  tree back"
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
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "prints both MISSING lines and exits 1
  for a ticket with no records"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "renders the present record and names the
  missing one"

### RISK-tool-gate-08 — Two `verify` runs share `dist/` and `.tsbuildinfo`

| Field        | Value                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                          |
| Failure      | `runGate` does not take the checkout lock for every gate, so two `verify` runs on one tree both run `build` and `verify:dist`; each writes the tree's single `dist/` and the packages' `tsconfig.node.tsbuildinfo`, and both can write `exit: 0` records that describe a build the other process wrote. |
| Impact       | 4 (Major): a green record certifies a raced build or a corrupted incremental file; the deployable artifact is the thing under review, and a clean re-run is the only recovery.                                                                                                                          |
| Likelihood   | 3 (Possible): the repo runs several agents on one checkout, and `build.md` says the runs must still be serialised; the lock is the only enforcement, and a conditional lock would skip `verify`.                                                                                                        |
| Tier         | high                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-tool-gate-01`                                                                                                                                                                                                                                                                                      |
| Red if       | Two `verify` gates started together on one tree both write a record; the second is not refused (exit 2, no record) and its `build` window overlaps the first's.                                                                                                                                         |
| Mutation     | Keep `runGate`'s lock conditional on `gate === 'test'` — a `verify` run takes no lock.                                                                                                                                                                                                                  |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                        |
| Status       | partial                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "locks every gate, not only test"

### RISK-tool-gate-10 — The `verify:encoding` gate misses a corrupted text write

| Field        | Value                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                         |
| Failure      | `scanEncoding` in `tools/gate/src/verify-encoding.ts` stops redding a changed file that carries a U+FFFD replacement character or the cp1252 mojibake of an em dash, so a non-UTF-8 write ships and the corrupted text is read as if it were intended. |
| Impact       | 3 (Moderate): the corrupted line reaches review and later agents read it as ground truth; re-writing the file from a clean source recovers, but only if someone notices.                                                                               |
| Likelihood   | 2 (Unlikely): the scanner is small and pinned today; the failure is a regression in one of its two patterns.                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                 |
| Requirements | `REQ-tool-gate-03`                                                                                                                                                                                                                                     |
| Red if       | A changed text file carrying U+FFFD or the cp1252 mojibake of an em dash passes `verify:encoding`.                                                                                                                                                     |
| Mutation     | Drop the `REPLACEMENT` check from `scanEncoding`, so a U+FFFD file no longer reds.                                                                                                                                                                     |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                 |

Duplicate of `03`'s encoding half; it merges into `03` once the `(RISK-tool-gate-10)` citations in
`verify-encoding.test.ts` move.

**Tests**

- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reds a file carrying U+FFFD, naming its
  line"
- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reds a cp1252 em dash, naming its line"

### RISK-tool-gate-11 — The `verify:baselines` gate accepts a moved baseline

| Field        | Value                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                          |
| Failure      | `evaluateBaselineDrift` in `tools/gate/src/verify-baseline-drift.ts` returns exit 0 for a moved baseline, or treats any value other than `GATE_BASELINE_RESEED=1` as a reseed, so an accidental pixel change passes the gate and ships. |
| Impact       | 4 (Major): a baseline that moved without intent becomes the new approved picture; the regression is hidden by its own baseline, and only re-capturing recovers it.                                                                      |
| Likelihood   | 2 (Unlikely): the decision is small and pinned both ways today.                                                                                                                                                                         |
| Tier         | high                                                                                                                                                                                                                                    |
| Requirements | `REQ-tool-gate-03`                                                                                                                                                                                                                      |
| Red if       | `git status --short -- "apps/*/tests/e2e/__screenshots__/**"` names a path and `verify:baselines` exits 0 without `GATE_BASELINE_RESEED=1`.                                                                                             |
| Mutation     | Return `exitCode: 0` unconditionally from `evaluateBaselineDrift`, so a moved baseline passes.                                                                                                                                          |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                  |

Duplicate of `03`'s baseline half; it merges into `03` once the `(RISK-tool-gate-11)` citations in
`verify-baseline-drift.test.ts` move.

**Tests**

- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "reds when a baseline moved"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "passes a moved baseline under
  GATE_BASELINE_RESEED=1"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "does not treat another value as
  the reseed signal"

### RISK-tool-gate-12 — The Result scaffold invents a pass or a count it cannot derive

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Failure      | `renderScaffold` in `tools/gate/src/scaffold-result.ts` reports a red record as `exit 0`, `parseTestTotals` reads the `Test Files` count as tests (or fabricates a zero when no summary line exists), `main` renders a scaffold for a missing gate record instead of printing `MISSING` and exiting 1, `main` drops a present record so the scaffold omits an `exit` it could have quoted, or `renderScaffold` fills a manual-checklist or `Recorded` answer, so the scaffold claims a green gate, a test total or a judgement it never saw. |
| Impact       | 3 (Moderate): the Developer and the reviewer trust the scaffold's mechanical half, so a fabricated green, count or section reaches review as evidence.                                                                                                                                                                                                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): the fields are pinned by one spec today.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-tool-gate-05`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Red if       | A red record renders as `exit 0`; the parsed test total includes the `Test Files` count or a fabricated `{ passed: 0, failed: 0 }` replaces `undefined`; a ticket with no records renders without two `MISSING` lines and exit 1; a verify-only ticket's present record is dropped so no `verify — exit ...` line renders; or the manual-checklist or `Recorded` section is non-empty.                                                                                                                                                       |
| Mutation     | Emit `exit 0` for `record.exit` in `renderScaffold`, so the red-record case renders green; alternatively return a zero total from `parseTestTotals` for an empty log, count the `Test Files` line as passed tests, return 0 from `main` on a missing record, drop the present records (`const records = []`) from `main`, or pre-fill the checklist or `Recorded`.                                                                                                                                                                           |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

Duplicate of `05`'s scaffold half; it merges into `05` once the `(RISK-tool-gate-12)` citations in
`scaffold-result.test.ts` move.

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
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "prints both MISSING lines and exits 1
  for a ticket with no records"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "renders the present record and names the
  missing one"

### RISK-tool-gate-15 — The Result check passes a Result its own record and tree contradict

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Failure      | `analyseResult` in `tools/gate/src/check-result/analyse.ts` misses a structural contradiction in a ticket's `## Result`: a missing `## Result` section, a missing or foreign gate record, ticket-path drift against the record's `treePaths`, an added ticket file whose mtime is after the record's `startedAt`, a `### Changed` claim `git status` does not list or a changed ticket path it omits, an unresolved `path:line`, a cited `RISK-*` or `REQ-*` no ledger declares, an unanswered checklist item, a docs-only claim beside a non-doc change, a failing encoding or baseline log the collector reads, or a passing task log it reports as blocking, so the script certifies a Result the record and working tree do not back. The shared `verify-summary` producer and parser can also drift, so a green row is read as no exit. |
| Impact       | 3 (Moderate): the Developer's hand-over and the Reviewer's agenda both rest on this structural read, so a missed contradiction reaches review as a claimed-green change, and a false blocking finding sends a correct Result back.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Likelihood   | 2 (Unlikely): each classification is a small pure branch pinned by one spec.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-tool-gate-05`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Red if       | A valid fixture does not return `{ blocking: 0 }`; a missing or foreign record, ticket-path drift, added-file drift, a claimed-but-unchanged or unclaimed file, an unresolved citation, an undeclared `RISK-*` or `REQ-*`, an unanswered checklist item, a docs-only mismatch, or a failing log the collector reads is not Blocking; sibling drift or the coarse `tree` mismatch it causes is Blocking; or the CLI exits 0, or omits the finding from `--json`, for a blocking fixture; or a row the producer formats does not parse back to its exit (`ok` to `0`, `FAILED (exit N)` to `N`).                                                                                                                                                                                                                                               |
| Mutation     | Return `[]` from `analyseResult` (every blocking case reds), drop its `isRequirementId` branch so an undeclared `REQ-*` passes, classify ticket drift as `reported`, set the CLI exit to 0 regardless of `report.blocking`, remove the `exit === 0` short-circuit in `logEntry`, or change the producer's `ok` token to `okay` in `tools/gate/src/verify-summary.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Status       | partial                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

Duplicate of `05`'s `analyseResult` half; it merges into `05` once the `(RISK-tool-gate-15)`
citations in `check-result.test.ts` and `agent_memory/build.md` move.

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
- unit — `tools/gate/tests/unit/check-result.test.ts` — "exits 1 naming a ticket path that moved
  after the record"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "emits the findings as JSON"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "passes an explicit none checklist answer on
  a docs-only Result"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not block a cited changed sibling
  outside ### Changed"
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

### RISK-tool-gate-16 — The reference lint misreads a step, anchor or path pointer

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                      |
| Failure      | `resolveStepReference`/`resolveAnchorReference`/`resolvePathReference` in `tools/gate/src/references/resolve.ts` reports a valid pointer, misses a stale one, resolves a bare qualifier in the wrong file, or treats a fenced example as a pointer.                                                                                                                                                        |
| Impact       | 2 (Minor): the lint is read-only and advisory, so a wrong finding misleads the reviewer rather than shipping a defect; re-reading the target recovers.                                                                                                                                                                                                                                                     |
| Likelihood   | 2 (Unlikely): each pointer kind is one resolver over a small parsed document, pinned by a fixture case.                                                                                                                                                                                                                                                                                                    |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-tool-gate-04`                                                                                                                                                                                                                                                                                                                                                                                         |
| Red if       | A stale `analyzer.md step 6` passes, a stale `§` child segment resolves by falling back to its parent, an out-of-range `path:line` or a missing target passes, a valid `§ Analysis › Write the spec` or an in-range `path:line` flags, a bare `§` or `step` resolves outside its own file, an empty scan reports clean, a `path:line` to a `.jsonc` file is skipped, or a pointer quoted in a fence flags. |
| Mutation     | Drop the `document.steps.has` check so a stale step passes, trim a nested anchor across its `›` so a stale child falls back to its parent, compare an anchor heading by full equality so a heading with a suffix fails, or skip the line-bound check so an out-of-range reference passes.                                                                                                                  |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                           |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                                                                                   |

Low tier: the medium+ half of this row is `04`'s. Its four low-only resolver shapes are named for
deletion below; the kept cases are cited by `04` and `19`. It merges into `04` once the
`(RISK-tool-gate-16)` describe prefixes in `verify-references.test.ts` move.

**Tests**

- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags a sibling segment that is not
  nested under the first" → remove
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags a stale quoted anchor" → remove
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags a stale bare anchor in its own
  file" → remove
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags an out-of-range line in a .jsonc
  target" → remove

### RISK-tool-gate-17 — The gate's parallel task log names drift from the tasks that write them

| Field        | Value                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                        |
| Failure      | An encoding or baseline task's log is read under a filename that no longer matches the task that wrote it, so the Result check sees the task as absent, stale or clean; a failed encoding or baseline check then leaves the hand-over unblocked.                                      |
| Impact       | 4 (Major): the gate's only automated encoding/baseline check reads green while the task failed, so mojibake or a moved baseline reaches review; recovery needs a re-run and a manual repair.                                                                                          |
| Likelihood   | 2 (Unlikely): the writer's `PHASES` names and the reader's `LOG_TASKS` names agree today; the trigger is a rename or an added log-reading task, a code edit rather than an ordinary path.                                                                                             |
| Tier         | high                                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-tool-gate-05`                                                                                                                                                                                                                                                                    |
| Red if       | A task whose log `check-result` reads is renamed in the gate's phase list while the reader still names the old task, or the reader spells a task's log filename itself, so a failed encoding or baseline task's log is read under a name no task wrote and the hand-over stays green. |
| Mutation     | Rename `verify:encoding` to `verify:encoding-check` in `verify.ts`'s `PHASES` while `collect.ts`'s `LOG_TASKS` still names `verify:encoding`, or spell `verify-encoding.log` in `collect.ts` instead of deriving it through `taskLogName`.                                            |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `tools/gate/tests/unit/check-result.test.ts` — "parallel task log names
  (RISK-tool-gate-17) > derives every collected log from a PHASES task name"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "parallel task log names
  (RISK-tool-gate-17) > derives every collected log path through taskLogName, with no task filename
  literal"

### RISK-tool-gate-18 — The `RISK`/`REQ` id grammar can be spelled in two modules again

| Field        | Value                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                |
| Failure      | The `RISK`/`REQ` id grammar has one declaration today; a new or edited reader can reintroduce its own regex, so one reader accepts an id the other rejects and a citation or identifier check silently diverges.     |
| Impact       | 2 (Minor): the one declaration is the tie today, so a reintroduced second spelling is latent until the next id-shape edit; a test that pins the single declaration and both readers catches it before a gate splits. |
| Likelihood   | 2 (Unlikely): a new id shape is an `agent_memory/tests.md` edit, not an everyday change; a reader edit that spells its own regex is the trigger.                                                                     |
| Tier         | low                                                                                                                                                                                                                  |
| Requirements | `REQ-tool-gate-04`                                                                                                                                                                                                   |
| Red if       | A second `(?:REQ\|RISK)` marker literal is declared under `tools/gate/src`, or `MARKER` and `extractIdentifiers` accept different id sets.                                                                           |
| Mutation     | Re-introduce `const DUPLICATE = /(?:REQ\|RISK)-duplicate-probe/u;` in `tools/gate/src/verify-risks.ts`, so `ids.test.ts`'s single-declaration case names two declarers instead of `ids.ts` alone.                    |
| Verified     | read, 2026-12-09                                                                                                                                                                                                     |
| Status       | low_risk                                                                                                                                                                                                             |

Low tier: the medium+ half of this row is `04`'s `MARKER` clause. The single-declaration case guards
a low duplication property and is named for deletion; the two-reader case is cited by `04`. It
merges into `04` once the `(RISK-tool-gate-18)` citations in `ids.test.ts` move.

**Tests**

- unit — `tools/gate/tests/unit/ids.test.ts` — "declares the marker literal once under
  tools/gate/src" → remove

### RISK-tool-gate-19 — A verification check rejects a valid tree and blocks every gate

| Field        | Value                                                                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                              |
| Failure      | A verification check's reader tightens and reports a valid step, anchor or `path:line`, a valid ledger row, a faithful Result or a passing task log as a problem, so `verify` exits non-zero on a clean change and no ticket can close until the parser is fixed.           |
| Impact       | 4 (Major): the gate is the only path to a record, so every run blocks until the reader is fixed; a reader fix and a re-run recover.                                                                                                                                         |
| Likelihood   | 2 (Unlikely): the trigger is a parser edit, not an input variation; every valid shape that would be misread is pinned by a case below.                                                                                                                                      |
| Tier         | high                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-tool-gate-03`, `REQ-tool-gate-04`, `REQ-tool-gate-05`                                                                                                                                                                                                                  |
| Red if       | A valid step, anchor or `path:line`, a ledger row, a faithful Result or a passing task log is reported as a problem, so the check exits non-zero on a clean tree.                                                                                                           |
| Mutation     | Tighten one reader so a valid shape reds: compare an anchor heading by full equality in `tools/gate/src/references/resolve.ts` so the valid `§ Analysis › Write the spec` case reports a finding, or the same one-line tightening in another check reds its own valid case. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `tools/gate/tests/unit/verify-references.test.ts` — "passes a valid § Analysis › Write the
  spec"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "passes a step the target still
  numbers"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "ignores a pointer quoted in a fenced
  example"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "passes a clean tree with nothing to
  resolve"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a risk naming the REQ passes"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a `-` row names no REQ"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a test citing a declared RISK passes"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a REQ named only by a member ledger passes"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a Requirements value with an escaped pipe
  keeps every REQ after it"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "an escaped backslash leaves the pipe a
  boundary, an escaped pipe does not"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "reads a tool ledger and passes when its
  risk is cited"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "passes a Result its own record and working
  tree back"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "exits 0 for a Result its record and working
  tree back"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "passes an explicit none checklist answer on
  a docs-only Result"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not block a docs-only claim beside a
  cited changed non-doc sibling"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not block a cited changed sibling
  outside ### Changed"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not block a negated docs-only claim
  beside a non-doc change"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not block a passing task that prints"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "does not read a URL authority and port as a
  citation"
- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "passes a clean file"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "passes when no baseline moved"

### RISK-tool-gate-20 — The gate record drops the untracked map, or its reader requires it

| Field        | Value                                                                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                      |
| Failure      | `initialGateRecord` writes a `GateRecord` without `treeReport()`'s `untracked` map, or `readGateRecord`/`isGateRecord` requires the field, so the record cannot name an untracked deliverable the gate proved, or an older record without the field is refused where it is history. |
| Impact       | 3 (Moderate): the record is the review's only evidence; a missing untracked map hides a deliverable added after the gate, and a required one refuses every record written before the field existed until a fresh run.                                                               |
| Likelihood   | 2 (Unlikely): the writer copies the report field and the reader is non-requiring today; a regression takes an edit to the literal or to `isGateRecord`.                                                                                                                             |
| Tier         | medium                                                                                                                                                                                                                                                                              |
| Requirements | —                                                                                                                                                                                                                                                                                   |
| Red if       | `initialGateRecord()` returns a record whose `untracked` field is absent or differs from `report.untracked`, or `readGateRecord()`/`isGateRecord()` rejects a record written without `untracked`.                                                                                   |
| Mutation     | Drop `untracked: report.untracked` from `initialGateRecord`, or add `untracked` to `isGateRecord`'s required fields, in `tools/gate/src/gate-record.ts`; the writer or the oldest-record case reds respectively.                                                                    |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                              |

**Tests**

- unit — `tools/gate/tests/unit/gate-record.test.ts` — "builds a record carrying the untracked map"
- unit — `tools/gate/tests/unit/gate-record.test.ts` — "reads a record without untracked"

### RISK-tool-gate-21 — The read-only tree inspector silently reports no drift or no artifact

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | `renderTreeReport` (`tools/gate/src/gate-tree.ts`) returns the empty string or drops the `tree`, tracked/untracked count or unstaged diff line; the default report prints the full `treePaths` map or omits an artifact's `drift: <n>` count or a `tracked drift`/`untracked drift` path when `treePathDrift`/`untrackedDrift` finds one; `--verbose` omits the map, `--json` is not exactly the `{ tree, treePaths, untracked }` object, or either flag is rejected as an unknown argument; `readRecord`/`readSnapshot` swallow an absent or unreadable artifact instead of printing `absent`/`unreadable`; or the report writes a file or takes the checkout lock, or the CLI exits 0 for a drifted artifact, a first review, or an unreadable artifact (with or without `--json --ticket`), so a reviewer reads a silent report as a clean tree and trusts a delta the command never printed; or the content block drops a verify task row, a red task's reason or the test totals, or invents a zero total or a title the log does not name.                                                                                                                                                                                                                                                                                                                                                      |
| Impact       | 3 (Moderate): the inspector is the read-only half of the gate a Developer and Reviewer use to decide whether a record still describes the checkout, so a silent drift or an unnamed artifact sends a stale tree to review as verified; a re-read and a re-run of the gate recover.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Likelihood   | 2 (Unlikely): the drift and artifact branches are small and pinned by one spec; a regression takes an edit to a call site or a branch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-tool-gate-08`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | A case prints no `tree`/`tracked`/`untracked`/`unstaged diff` line; the default report contains `"treePaths": {` or omits `drift: <n>`; a differing tracked or untracked path in a record or snapshot is not named; `--verbose` omits the map, `--json` does not parse to exactly `tree`/`treePaths`/`untracked`, or either flag exits 2; a missing gate record does not print `absent` or an absent snapshot does not print `no snapshot yet — first review`, a malformed one does not print `unreadable`; the CLI exits 0 for a drifted record without a snapshot or a first review, with or without `--json --ticket`; the CLI exits 0 (or 3) for an unreadable record or snapshot, or a drift finding does not outrank an unreadable artifact; the usage line after a usage error does not name `0`/`1`/`2`/`3`/`4`; a drifted path's `attribution:` line omits its class, mtime or reference time, or a deleted path invents a class instead of `mtime: absent`; the content block omits a task row, a red task's `reason:`, the summed totals or a failing title, guesses an absent artifact's content, or changes the exit code; or the report writes a file or takes the lock.                                                                                                                                                                                                                |
| Mutation     | Return `''` from `renderTreeReport` (the print and CLI cases red), print the `current:` map in the default branch (the default case reds), drop the `drift: <n>` line from `driftLines` (the default case reds), reject `--verbose`/`--json` in `parseArguments` or ignore them in `renderTreeReport` (the flag cases red), return `[]` from the `untrackedDrift`/`treePathDrift` calls (the drift and snapshot cases red), drop the `absent`/`unreadable` branches in `readRecord`/`readSnapshot` (the absent and malformed cases red), call `acquireGateLock`/write a file in `renderTreeReport` (the read-only case reds), return 0 from `reportExitCode` always (the exit cases red), return 0 for an unreadable artifact in `reportExitCode` (the two unreadable exit cases red), put the unreadable check before the drift check in `reportExitCode` (the precedence case reds), return 0 whenever `--json` is set (the `--json --ticket` cases red), or use the first-review label in `recordArtifact` (the first-review-label case reds), or omit each drifted path's `attribution:` line or force every class to `ticket-path` (the attribution cases red), or drop the content spread or return `[]` from `renderContentBlock`, stop `parseVerifySummary` at a header, drop the `path:line` preference in `logEntry`, or return `undefined` from `parseTestTotals` (the content cases red). |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "prints the tree, both counts and the unstaged
  diff byte length"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "default output names each drift and counts it
  without the full maps"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "spawns the built entry and exits 0"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "--verbose prints the full maps beside the
  summary"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "--json prints only the snapshot object and
  parses"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "names the tracked and untracked paths that
  differ from a gate record"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "prints an absent record as absent"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "a first review names the absent snapshot
  instead of a bare absent"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "a drifted record exits with the drift code"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "a first review exits with the no-snapshot
  code"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "--json --ticket keeps the no-snapshot code for
  a first review"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "--json --ticket keeps the drift code for a
  drifted record"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "a matching record and snapshot exit clean with
  drift: none"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "an unreadable snapshot exits with its own
  code"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "an unreadable record exits with its own code"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "a drift finding outranks an unreadable
  artifact"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "the usage line names every exit code after an
  unknown flag"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "prints a malformed record as unreadable"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "prints the snapshot delta when verified.json
  is present"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "a ticket Work path is attributed ticket-path"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "a path written after the record is
  sibling-post-record"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "a path older than the record is
  sibling-pre-record"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "a deleted path prints mtime absent"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "a present snapshot attributes against its
  verdictTime"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "writes nothing and takes no lock"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "renders task exits, the firstFillTab reason
  and the summed test totals"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "renders a red verify record and names an
  absent test record, keeping exit 3"
- unit — `tools/gate/tests/unit/gate-tree.test.ts` — "names an absent verify.log and an absent task
  log instead of crashing"

### RISK-tool-gate-22 — A changed-scope `test` gate under-selects and certifies a delta it never ran

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | `selectTestScope` (`tools/gate/src/change-scope.ts`) drops a dependent of a shared-package change, the site suite an app change reaches, the component suite a ui/svg/e2e-support test change owns, the scaffolder's `typescript-config` reader, or a test-only member; reports an unmappable or empty delta as an empty green instead of refusing; `testCommand` uses a selector that reaches the root package; or `gate test --changed` spawns the full `pnpm test`/the selection without storing the `scope` it ran, so a reviewer cannot tell a scoped record from a full one; or `analyseResult` (`tools/gate/src/check-result/scope.ts`) accepts a scoped record whose `scope` does not cover the current delta, that descends from no green full `test` record at the same `head`, whose baseline tree differs on a path outside the scoped `scope.changed`, or whose present-but-malformed `scope` reads as full or throws (`isFullTestBaseline` in `tools/gate/src/test-baseline.ts`), so a scoped record becomes closure evidence for work it never ran. |
| Impact       | 4 (Major): a scoped `test` record is a ticket's test evidence, so a missed dependent or suite reaches review as a proven green; a full re-run recovers only once someone notices the selection was wrong.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Likelihood   | 3 (Possible): the predicate is a new branching mapping over members, dependents, root suites and the couplings pnpm's graph cannot see, and every GUI suite depends on it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Requirements | `REQ-tool-gate-06`, `REQ-tool-gate-07`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Red if       | An app change omits `test:site`, a shared-package change omits `test:packages`/`test:site` or the dependent fan-out, a test-only change pulls in dependents, a ui/svg/e2e-support test change omits `test:packages`, a ledger/docs-only delta runs a suite, a tool change runs an app suite, the scaffolder change omits `typescript-config`, a root manifest/lockfile/test config or a shared config/build/site/gate path is scoped instead of refused, an empty or member-less delta reports a selection, the member filter is not directory-scoped, a scoped run's record does not carry its `scope`, or `analyseResult` passes a scoped record with no green full baseline at the same `head`, with a same-head baseline whose tree differs on a path outside the scoped `scope.changed`, with a selected member, root suite or changed path outside its recorded `scope`, or with a present-but-malformed `scope` (absent, it reads as full).                                                                                                                 |
| Mutation     | Drop `test:site` from `addSuites`, set `hasDependents` to `false` on a code change, return a `selected` empty scope for a refused/empty delta, drop the `MEMBER_READERS` branch, print `--filter "...[HEAD]"`, omit `scope` from `initialGateRecord`, drop `scopeFindings` from `analyseResult`, skip the baseline tree-coverage check, or read a malformed `scope` as full; each reds its case in `change-scope.test.ts`/`gate.test.ts`/`gate-record.test.ts`/`check-result.test.ts`/`scaffold-result.test.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `tools/gate/tests/unit/change-scope.test.ts` — "selects an app and the site suite for an
  app-local code change"
- unit — `tools/gate/tests/unit/change-scope.test.ts` — "selects a shared package and its dependents
  for a code change"
- unit — `tools/gate/tests/unit/change-scope.test.ts` — "selects a test-only change’s member alone,
  with no dependents"
- unit — `tools/gate/tests/unit/change-scope.test.ts` — "selects the component suite for a
  ui/svg/e2e-support test change"
- unit — `tools/gate/tests/unit/change-scope.test.ts` — "selects nothing and says why for a ledger
  or docs-only change"
- unit — `tools/gate/tests/unit/change-scope.test.ts` — "selects a tool alone, with no app suite"
- unit — `tools/gate/tests/unit/change-scope.test.ts` — "adds the scaffolder’s typescript-config
  reader outside the dependency graph"
- unit — `tools/gate/tests/unit/change-scope.test.ts` — "refuses a root manifest, lockfile or test
  config, naming the full gate"
- unit — `tools/gate/tests/unit/change-scope.test.ts` — "refuses a path that names no workspace
  member, not an empty selection"
- unit — `tools/gate/tests/unit/change-scope.test.ts` — "scopes the member run and appends the root
  suites"
- unit — `tools/gate/tests/unit/gate.test.ts` — "spawns the scoped command and records the scope"
- unit — `tools/gate/tests/unit/gate.test.ts` — "spawns the full gate and records a full scope on an
  unmappable delta"
- unit — `tools/gate/tests/unit/gate.test.ts` — "spawns nothing and records the reason for a
  ledger-only delta"
- unit — `tools/gate/tests/unit/gate-record.test.ts` — "writes the scope a changed run applied"
- unit — `tools/gate/tests/unit/gate-record.test.ts` — "omits the scope on a full run"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > passes a scoped record whose scope covers the delta against a full baseline"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a changed path outside the recorded scope"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a scoped record with no full baseline"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > reads a record with no scope as full"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a same-head baseline whose record is not green"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a same-head baseline that is itself scoped"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a same-head baseline with a null scope rather than throwing"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a baseline for a different head"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a same-head baseline whose tree differs outside the recorded scope"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks when the workspace membership could not be read"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks when the current delta cannot be mapped by the selection predicate"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a recorded scope that omits a selected member"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a recorded scope that omits a selected root suite"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a record with a null scope instead of reading it as full"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a record with a scope with an unknown kind instead of reading it as
  full"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a record with a changed scope missing its fields instead of reading
  it as full"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "scoped test record closure
  (RISK-tool-gate-22) > blocks a record with a string scope instead of reading it as full"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "check-result CLI (RISK-tool-gate-05) >
  accepts a scoped record whose scope covers the delta against a full baseline"
- unit — `tools/gate/tests/unit/check-result.test.ts` — "check-result CLI (RISK-tool-gate-05) >
  blocks a scoped record whose scope omits a changed path"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "scoped test record rendering
  (RISK-tool-gate-22) > quotes a scoped record scope and the full baseline it descends from"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "scoped test record rendering
  (RISK-tool-gate-22) > renders a record with no scope as full"
- unit — `tools/gate/tests/unit/scaffold-result.test.ts` — "findMissingRecords (RISK-tool-gate-05)
    > finds a sibling full test record for the scoped head and quotes it"
