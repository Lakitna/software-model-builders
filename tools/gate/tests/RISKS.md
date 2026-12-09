# Risks — tool-gate (`@repo/tool-gate`)

The gate's lock, wait, verification checks and Result and Scaffold readers. The workspace tier also
pins several of these behaviours; the former root rows now live here as the tool's own dated
entries, including the `verify:risks` chain row.

Medium+ totals: 16 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                | Tier   | Kind           | Status |
| ------------------- | ------ | -------------- | ------ |
| `RISK-tool-gate-01` | high   | test-integrity | tested |
| `RISK-tool-gate-02` | high   | test-integrity | tested |
| `RISK-tool-gate-03` | high   | test-integrity | tested |
| `RISK-tool-gate-04` | high   | test-integrity | tested |
| `RISK-tool-gate-05` | medium | test-integrity | tested |
| `RISK-tool-gate-06` | high   | test-integrity | tested |
| `RISK-tool-gate-07` | high   | test-integrity | tested |
| `RISK-tool-gate-08` | high   | test-integrity | tested |
| `RISK-tool-gate-09` | high   | test-integrity | tested |
| `RISK-tool-gate-10` | medium | test-integrity | tested |
| `RISK-tool-gate-11` | high   | test-integrity | tested |
| `RISK-tool-gate-12` | medium | test-integrity | tested |
| `RISK-tool-gate-13` | high   | test-integrity | tested |
| `RISK-tool-gate-14` | medium | test-integrity | tested |
| `RISK-tool-gate-15` | medium | test-integrity | tested |
| `RISK-tool-gate-16` | low    | model          | tested |
| `RISK-tool-gate-17` | high   | test-integrity | tested |
| `RISK-tool-gate-18` | low    | model          | tested |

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

### RISK-tool-gate-06 — Two `test` gates race one checkout's server

| Field        | Value                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                          |
| Failure      | The `test` gate's lock is not taken, or a live owner is treated as stale, so a second `test` gate reuses the shared serve server the first run's build spawned (`tools/build/dist/serve.js`); the run that spawned it kills it at teardown and the second reports a burst of `net::ERR_CONNECTION_REFUSED` as test failures while both rebuild `dist/`. |
| Impact       | 4 (Major): a whole suite reads red for infrastructure and neither record is evidence; re-running alone after the first finishes recovers.                                                                                                                                                                                                               |
| Likelihood   | 3 (Possible): two agents on one checkout is the ordinary parallel workflow this repo documents, and the lock is the only guard.                                                                                                                                                                                                                         |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-tool-gate-01`                                                                                                                                                                                                                                                                                                                                      |
| Red if       | `acquireGateLock` on a path held by a live pid returns `{ acquired: true }`, or a release/stale path deletes a lock another pid still holds.                                                                                                                                                                                                            |
| Mutation     | Make `acquireGateLock` ignore `isAlive(owner.pid)` and take the stale branch every time.                                                                                                                                                                                                                                                                |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "refuses while this process holds the lock,
  naming the owner"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "never deletes a lock that belongs to another
  run"

### RISK-tool-gate-07 — A wait accepts a record from another run

| Field        | Value                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                             |
| Failure      | `waitForRecord` resolves on the first `tmp/gate/<ticket>/<gate>.exit.json` it can parse without checking the record's `ticket`, or `clearGateRecord` leaves the previous run's record, so an agent reads a finished run's exit as the one it just started. |
| Impact       | 4 (Major): the evidence names a run that did not happen on this tree; a red or green is attributed to the wrong code, and only noticing the timestamps recovers.                                                                                           |
| Likelihood   | 2 (Unlikely): needs a leftover record or a wait against a directory another ticket wrote.                                                                                                                                                                  |
| Tier         | high                                                                                                                                                                                                                                                       |
| Requirements | `REQ-tool-gate-02`                                                                                                                                                                                                                                         |
| Red if       | A wait started for `alpha-ticket` resolves on a record whose `ticket` is `beta-ticket`, or a run's `clearGateRecord` leaves the previous `<gate>.exit.json`.                                                                                               |
| Mutation     | Delete the `value.ticket === ticket` clause from `isRecordFor` in `tools/gate/src/wait-for-gate.ts`, so `readRecord` accepts a record addressed to another ticket.                                                                                         |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                     |

**Tests**

- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "does not accept a record that belongs to
  another ticket"
- unit — `tools/gate/tests/unit/wait-for-gate.test.ts` — "clearGateRecord removes a record left by
  an earlier run"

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

### RISK-tool-gate-09 — The `verify:risks` gate stops enforcing the requirement-to-risk chain

| Field        | Value                                                                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                           |
| Failure      | `tools/gate/src/verify-risks.ts` reports no problems when a declared `REQ` has no risk, a test cites an undeclared `RISK`, a test cites a `REQ`, a member carries a stray ledger, or a tool carries no ledger (or only its requirements document), so the gate stays green while the chain it exists to check is broken. |
| Impact       | 4 (Major): the gate is the only proof that declared requirements map to risks and cited ids exist; a green gate certifies a ledger nobody can trust.                                                                                                                                                                     |
| Likelihood   | 2 (Unlikely): a regression in the gate's checks; the gate is correct today.                                                                                                                                                                                                                                              |
| Tier         | high                                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-tool-gate-04`                                                                                                                                                                                                                                                                                                       |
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
| Verified     | read, 2026-12-05                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reds a file carrying U+FFFD, naming its
  line"
- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reds a cp1252 em dash, naming its line"
- unit — `tools/gate/tests/unit/verify-encoding.test.ts` — "reports the first corrupted line, not a
  later one"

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
| Verified     | read, 2026-12-05                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "reds when a baseline moved"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "passes a moved baseline under
  GATE_BASELINE_RESEED=1"
- unit — `tools/gate/tests/unit/verify-baseline-drift.test.ts` — "does not treat another value as
  the reseed signal"

### RISK-tool-gate-12 — The Result scaffold invents a pass or a count it cannot derive

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Failure      | `renderScaffold` in `tools/gate/src/scaffold-result.ts` reports a red record as `exit 0`, `parseTestTotals` reads the `Test Files` count as tests (or fabricates a zero when no summary line exists), `main` renders a scaffold for a missing gate record instead of printing `MISSING` and exiting 1, `main` drops a present record so the scaffold omits an `exit` it could have quoted, or `renderScaffold` fills a manual-checklist or `Recorded` answer - so the scaffold claims a green gate, a test total or a judgement it never saw. |
| Impact       | 3 (Moderate): the Developer and the reviewer trust the scaffold's mechanical half, so a fabricated green, count or section reaches review as evidence.                                                                                                                                                                                                                                                                                                                                                                                        |
| Likelihood   | 2 (Unlikely): the fields are pinned by one spec today.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-tool-gate-05`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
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

### RISK-tool-gate-13 — The gate lock steals a fresh empty lock or wedges on an unreadable one

| Field        | Value                                                                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                               |
| Failure      | `acquireGateLock` steals a freshly created, still-empty lock as stale (letting a second gate run on the same checkout), or treats an unreadable lock as a live owner so no gate can start until the file is removed by hand. |
| Impact       | 4 (Major): a stolen lock lets two gates share one `dist/` and write records over each other's build; a wedged lock blocks every gate until someone removes the file.                                                         |
| Likelihood   | 2 (Unlikely): the empty and unreadable shapes are edge states of the publication path, not the ordinary acquire.                                                                                                             |
| Tier         | high                                                                                                                                                                                                                         |
| Requirements | `REQ-tool-gate-01`                                                                                                                                                                                                           |
| Red if       | `acquireGateLock` on a freshly created empty lock returns `{ acquired: true }`, or on a non-lock file returns not-acquired so no gate can start.                                                                             |
| Mutation     | In `acquireGateLock`, treat an empty file as absent (`undefined` → the stale branch), so the empty-lock case reds, or return `{ acquired: false }` on a parse failure, so the unreadable-lock case reds.                     |
| Verified     | read, 2026-12-06                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                       |

**Tests**

- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "refuses to steal a freshly created,
  still-empty lock"
- unit — `tools/gate/tests/unit/gate-lock.test.ts` — "treats an unreadable lock as stale rather than
  wedging the next gate"

### RISK-tool-gate-14 — The gate wait never settles on a written record or outlives its deadline

| Field        | Value                                                                                                                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                 |
| Failure      | `waitForRecord` does not resolve when the record lands, rejects a valid record already on disk, or never settles at its deadline; or `DEFAULT_TIMEOUT_SECONDS` is not under the shell tool's foreground limit, so the wait hangs, times out spuriously, or is killed before the gate finishes. |
| Impact       | 3 (Moderate): the agent's wait returns not-ready for a finished gate (a re-issue recovers) or hangs until the tool kills it; the record is still on disk, so no work is lost.                                                                                                                  |
| Likelihood   | 2 (Unlikely): the wait is small and pinned today; a regression takes a poll or return edit.                                                                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                                                         |
| Requirements | `REQ-tool-gate-02`                                                                                                                                                                                                                                                                             |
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

### RISK-tool-gate-15 — The Result check passes a Result its own record and tree contradict

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Failure      | `analyseResult` in `tools/gate/src/check-result/analyse.ts` misses a structural contradiction in a ticket's `## Result`: a missing `## Result` section, a missing or foreign gate record, ticket-path drift against the record's `treePaths`, an added ticket file whose mtime is after the record's `startedAt`, a `### Changed` claim `git status` does not list or a changed ticket path it omits, an unresolved `path:line`, a cited `RISK-*`/`REQ-*` no ledger declares, an unanswered checklist item, a docs-only claim beside a non-doc change, a failing encoding/baseline log the collector reads, or reds a passing encoding/baseline task log the collector reads - so the script certifies a Result the record and working tree do not back. The shared `verify-summary` producer and parser can also drift, so a green row is read as no exit and a passing task log is reported as blocking. It also fails if it reds sibling-only drift. |
| Impact       | 3 (Moderate): the Developer's hand-over and the Reviewer's agenda both rest on this structural read, so a missed contradiction reaches review as a claimed-green change, and a false blocking finding sends a correct Result back.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Likelihood   | 2 (Unlikely): each classification is a small pure branch pinned by one spec.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-tool-gate-05`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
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

### RISK-tool-gate-16 — The reference lint misreads a step, anchor or path pointer

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | `resolveStepReference`/`resolveAnchorReference`/`resolvePathReference` in `tools/gate/src/references/resolve.ts` reports a valid pointer, misses a stale one, resolves a bare qualifier in the wrong file, or treats a fenced example as a pointer.                                                                                                                                                     |
| Impact       | 2 (Minor): the lint is read-only and advisory, so a wrong finding misleads the reviewer rather than shipping a defect; re-reading the target recovers.                                                                                                                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): each pointer kind is one resolver over a small parsed document, pinned by a fixture case.                                                                                                                                                                                                                                                                                                 |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-tool-gate-04`                                                                                                                                                                                                                                                                                                                                                                                      |
| Red if       | A stale `analyzer.md step 6` passes, a stale `§` child segment resolves by falling back to its parent, an out-of-range `path:line` or a missing target passes, a valid `§ Analysis › Write the spec` or an in-range `path:line` flags, a bare `§`/`step` resolves outside its own file, an empty scan reports clean, a `path:line` to a `.jsonc` file is skipped, or a pointer quoted in a fence flags. |
| Mutation     | Drop the `document.steps.has` check so a stale step passes, trim a nested anchor across its `›` so a stale child falls back to its parent, compare an anchor heading by full equality so a heading with a suffix fails, or skip the line-bound check so an out-of-range reference passes.                                                                                                               |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references step pointers
  (RISK-tool-gate-16) > flags a stale analyzer.md step 6"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references step pointers
  (RISK-tool-gate-16) > passes a step the target still numbers"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors
  (RISK-tool-gate-16) > passes a valid § Analysis › Write the spec"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors
  (RISK-tool-gate-16) > flags an anchor the target no longer carries"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors
  (RISK-tool-gate-16) > flags a stale child segment instead of falling back to its parent"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors
  (RISK-tool-gate-16) > flags a sibling segment that is not nested under the first"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors
  (RISK-tool-gate-16) > flags a stale quoted anchor"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references § anchors
  (RISK-tool-gate-16) > flags a stale bare anchor in its own file"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references path:line pointers
  (RISK-tool-gate-16) > flags a missing file:line target"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references path:line pointers
  (RISK-tool-gate-16) > passes a line inside the target and flags one past its end"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references path:line pointers
  (RISK-tool-gate-16) > flags an out-of-range line in a .jsonc target"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references path:line pointers
  (RISK-tool-gate-16) > ignores a pointer quoted in a fenced example"
- unit — `tools/gate/tests/unit/verify-references.test.ts` — "lint-references output
  (RISK-tool-gate-16) > fails an empty scan instead of reporting clean"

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
| Mutation     | Rename `verify:encoding` to `verify:encoding-check` in `verify.ts`'s `PHASES` while `collect.ts`'s `LOG_TASKS` still names `verify:encoding`, so the tie case fails on a phase name that no longer exists and `check-result` would read `verify-encoding.log` that no task writes.    |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                                      |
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
| Mutation     | Re-introduce `const DUPLICATE = /(?:REQ\|RISK)-duplicate-probe/u;` into `tools/gate/src/verify-risks.ts`, so `ids.test.ts`'s single-declaration case names two declarers instead of `ids.ts` alone.                  |
| Verified     | read, 2026-12-07                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                               |

**Tests**

- unit — `tools/gate/tests/unit/ids.test.ts` — "RISK/REQ id grammar (RISK-tool-gate-18) > accepts a
  namespaced and a flat id in both readers"
- unit — `tools/gate/tests/unit/ids.test.ts` — "RISK/REQ id grammar (RISK-tool-gate-18) > declares
  the marker literal once under tools/gate/src"
