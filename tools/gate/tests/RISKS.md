# Risks — tool-gate (`@repo/tool-gate`)

The gate's lock, wait, verification checks and Result and Scaffold readers. The workspace tier also
pins several of these behaviours; the root `RISK-02`, `RISK-03`, `RISK-06`, `RISK-23`, `RISK-24`,
`RISK-25`, `RISK-33`, `RISK-38`, `RISK-50`, `RISK-56`, `RISK-58` and `RISK-59` own those dated rows,
while this file is the tool's own unit-tier record.

Medium+ totals: 5 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                | Tier   | Kind           | Status |
| ------------------- | ------ | -------------- | ------ |
| `RISK-tool-gate-01` | high   | test-integrity | tested |
| `RISK-tool-gate-02` | high   | test-integrity | tested |
| `RISK-tool-gate-03` | high   | test-integrity | tested |
| `RISK-tool-gate-04` | high   | test-integrity | tested |
| `RISK-tool-gate-05` | medium | test-integrity | tested |

### RISK-tool-gate-01 — The checkout lock lets two gates share a tree or wedges the next gate

| Field        | Value                                                                                                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                    |
| Failure      | `acquireGateLock` ignores `isAlive` and steals a live run's lock, steals a freshly created empty lock, treats an unreadable lock as a live owner so no gate can start, deletes a lock another run holds, or locks only the `test` gate so two `verify` runs share one `dist/` and `.tsbuildinfo`. |
| Impact       | 4 (Major): a second gate shares one `dist/` and writes records over a build it did not make, or every gate blocks until the lock file is removed by hand; a clean re-run recovers once the lock is fixed.                                                                                         |
| Likelihood   | 3 (Possible): the repo runs several agents on one checkout, and the lock is the only guard.                                                                                                                                                                                                       |
| Tier         | high                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-tool-gate-01`                                                                                                                                                                                                                                                                                |
| Red if       | `acquireGateLock` on a lock held by a live pid returns `{ acquired: true }`, on a freshly created empty lock returns `{ acquired: true }`, on an unreadable file returns not-acquired, a release/stale path deletes a lock another pid still holds, or a `verify` run takes no lock.              |
| Mutation     | Make `acquireGateLock` ignore `isAlive(owner.pid)` and take the stale branch every time, treat an empty file as absent, return `{ acquired: false }` on a parse failure, keep the lock conditional on `gate === 'test'`, or drop the owner check in `releaseGateLock`.                            |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "acquires an absent lock and leaves nothing
  behind on release"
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

| Field        | Value                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                             |
| Failure      | `waitForRecord` resolves on a record addressed to another ticket, never settles at its deadline, leaves an earlier run's record in place, or has a default deadline at or over the shell tool's foreground limit.                          |
| Impact       | 4 (Major): an agent reads a finished run's exit as the one it just started, or the wait hangs until the shell kills it; the evidence names a run that did not happen on this tree, and a clean re-run recovers.                            |
| Likelihood   | 2 (Unlikely): needs a leftover record or a one-line return edit; the record path is per ticket.                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                       |
| Requirements | `REQ-tool-gate-02`                                                                                                                                                                                                                         |
| Red if       | A wait started for `alpha-ticket` resolves on a record whose `ticket` is `beta-ticket`, a wait with no record never settles `{ ready: false }`, `clearGateRecord` leaves the previous record, or `DEFAULT_TIMEOUT_SECONDS` is 120 or more. |
| Mutation     | Delete the `value.ticket === ticket` clause from `isRecordFor` (`tools/gate/src/wait-for-gate.ts`), make `waitForRecord` return ready without polling, leave `clearGateRecord` a no-op, or set `DEFAULT_TIMEOUT_SECONDS` to 300.           |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                     |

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

| Field        | Value                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                |
| Failure      | `scanEncoding` stops redding a file carrying U+FFFD or the cp1252 mojibake of an em dash, or `evaluateBaselineDrift` returns exit 0 for a moved baseline or treats any value other than `GATE_BASELINE_RESEED=1` as a reseed. |
| Impact       | 4 (Major): a non-UTF-8 write ships as intended text or a moved baseline becomes the new approved picture while the gate reports green; a re-write from a clean source or a re-capture recovers, but only if someone notices.  |
| Likelihood   | 2 (Unlikely): both scanners are small and pinned; a regression takes an edit to one pattern or the reseed branch.                                                                                                             |
| Tier         | high                                                                                                                                                                                                                          |
| Requirements | `REQ-tool-gate-03`                                                                                                                                                                                                            |
| Red if       | A changed file carrying U+FFFD or the cp1252 mojibake passes `scanEncoding`, or a moved baseline exits 0 without `GATE_BASELINE_RESEED=1`, or a different reseed value is accepted.                                           |
| Mutation     | Drop the `REPLACEMENT` check from `scanEncoding` (`tools/gate/src/verify-encoding.ts`), or return `exitCode: 0` unconditionally from `evaluateBaselineDrift` (`tools/gate/src/verify-baseline-drift.ts`).                     |
| Verified     | read, 2026-12-09                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                        |

**Tests**

- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reds a file carrying U+FFFD, naming its
  line"
- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reds a cp1252 em dash, naming its line"
- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reports the first corrupted line, not a
  later one"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "reds when a baseline moved"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "passes a moved baseline under
  GATE_BASELINE_RESEED=1"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "does not treat another value as
  the reseed signal"

### RISK-tool-gate-04 — The pointer or requirement-risk check passes a stale link

| Field        | Value                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                         |
| Failure      | The reference lint reports a valid pointer or misses a stale step, anchor or out-of-range `path:line`, reports an empty scan clean; `verify:risks` passes a declared `REQ` no risk names, an undeclared `RISK` citation or a stray document; or `MARKER` accepts an id shape the other reader rejects. |
| Impact       | 4 (Major): the gate is the only proof that citations resolve and requirements map to risks; a green gate certifies a ledger chain nobody can trust, and recovery is a doc or reader fix plus a re-run.                                                                                                 |
| Likelihood   | 2 (Unlikely): each check is a small pure scan pinned on both sides.                                                                                                                                                                                                                                    |
| Tier         | high                                                                                                                                                                                                                                                                                                   |
| Requirements | `REQ-tool-gate-04`                                                                                                                                                                                                                                                                                     |
| Red if       | A stale `analyzer.md step 6` or an out-of-range `path:line` passes, an empty scan reports clean, a declared `REQ` no `Requirements` row names passes `checkRequirements`, an undeclared `RISK` citation passes, or `MARKER` rejects a tool-namespaced id or accepts a single-digit suffix.             |
| Mutation     | Drop the `document.steps.has` check in the reference resolver (`tools/gate/src/references/resolve.ts`), return `[]` from `checkRequirements` (`tools/gate/src/verify-risks.ts`), or drop `tool` from `MARKER` (`tools/gate/src/ids.ts`).                                                               |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags a stale analyzer.md step 6"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags an anchor the target no longer
  carries"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "flags a stale child segment instead of
  falling back to its parent"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "passes a line inside the target and
  flags one past its end"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "fails an empty scan instead of
  reporting clean"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a declared REQ no Requirements row names
  fails"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "an undeclared RISK citation fails, naming
  the file and the id"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "a stray `<member>/RISKS.md` fails"
- unit — `tools/gate/tests/unit/verify-risks.test.ts` — "reads a tool ledger and passes when its
  risk is cited"
- unit — `tools/gate/tests/unit/ids.test.ts` — "accepts a namespaced and a flat id in both readers"
- unit — `tools/gate/tests/unit/ids.test.ts` — "accepts a tool-namespaced id in both readers"
- unit — `tools/gate/tests/unit/ids.test.ts` — "rejects a single-digit suffix and an unknown
  namespace"
- unit — `tools/gate/tests/unit/ids.test.ts` — "declares the marker literal once under
  tools/gate/src"

### RISK-tool-gate-05 — The Result or Scaffold reader certifies a contradiction

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                  |
| Failure      | `analyseResult` misses a structural contradiction in a ticket's `## Result` (a missing or foreign record, ticket-path or added-file drift, an unresolved `path:line`, an undeclared `RISK`/`REQ`, an unanswered checklist item, a failing task log) and the CLI exits 0; or `renderScaffold` turns a red record green, fabricates a test total, pre-fills a section, or drops a present record. |
| Impact       | 3 (Moderate): the Developer's hand-over and the Reviewer's agenda rest on this structural read, so a missed contradiction reaches review as a claimed-green change; a re-read and a re-run recover.                                                                                                                                                                                             |
| Likelihood   | 2 (Unlikely): each classification is a small pure branch pinned by one spec.                                                                                                                                                                                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-tool-gate-05`                                                                                                                                                                                                                                                                                                                                                                              |
| Red if       | A valid fixture does not return `{ blocking: 0 }`; a missing or foreign record, drift, an unresolved citation, an undeclared id, an unanswered checklist item or a failing log is not Blocking and the CLI exits 0; or a red record renders as `exit 0`, a test total is fabricated, a section is pre-filled, or a present record is dropped.                                                   |
| Mutation     | Return `[]` from `analyseResult` (`tools/gate/src/check-result/analyse.ts`), emit `exit 0` for `record.exit` in `renderScaffold`, or return a zero total from `parseTestTotals` for an empty log (`tools/gate/src/scaffold-result.ts`).                                                                                                                                                         |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                          |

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
- unit — `tools/gate/tests/unit/check-result.test.ts` — "exits 0 for a Result its record and working
  tree back"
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
