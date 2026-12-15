# Requirements — tool-gate

The `@repo/tool-gate` CLI and library: the checkout lock, the record wait, the verification checks
and the Result and Scaffold readers. Every root `pnpm verify` phase runs one of these entries, so a
wrong answer here is a gate record that certifies a tree it did not prove.

### REQ-tool-gate-01 — One lock serialises every gate on a checkout

- `acquireGateLock` takes an absent lock, refuses while a live pid holds it, replaces a stale
  (dead-pid) lock, never steals a freshly created empty lock, and treats an unreadable lock as
  stale; every gate, not only `test`, takes the lock.

### REQ-tool-gate-02 — A wait reads only its own ticket's record

- `waitForRecord` resolves when the record lands, accepts a record already on disk, settles
  `{ ready: false }` at the deadline, and accepts only a record whose `ticket` matches;
  `clearGateRecord` removes an earlier run's record, and the default deadline stays under the shell
  tool's foreground limit. `pnpm gate:wait` runs the compiled `tools/dist/wait-for-gate.js` and
  starts no tool build, so it never cleans a shared entry another process is rebuilding.

### REQ-tool-gate-03 — The parallel verification checks read what they claim

- `scanEncoding` reds a U+FFFD replacement character or the cp1252 mojibake of an em dash at its
  first line, and `evaluateBaselineDrift` reds a moved baseline unless `GATE_BASELINE_RESEED=1` is
  the exact signal.

### REQ-tool-gate-04 — The text and ledger checks reject a stale pointer or a broken chain

- The reference lint flags a stale step, anchor or out-of-range `path:line` and fails an empty scan;
  `verify:risks` fails a declared `REQ` no risk names, an undeclared `RISK` citation and a stray
  document; it reconciles each ledger's summary table and `Medium+ totals:` line with its sections
  (table/heading id sets, each row's `Tier`/`Kind`/`Status`, and non-low totals by `Status`) and
  fails a missing table or totals line; `MARKER` is the one id grammar, and it accepts a
  tool-namespaced id.

### REQ-tool-gate-05 — The Result and Scaffold readers never invent evidence

- `analyseResult` blocks a structural contradiction (a missing or foreign record, drift, an
  unresolved citation, an undeclared id, an unanswered checklist item) and the check-result CLI
  exits on it; `renderScaffold` quotes a red record as non-zero, never fabricates a total or a
  section, and names every missing record.
- Added-path drift skips paths excluded by the fingerprint (`isFingerprintExcluded`), so a
  post-record write under `agent_memory/**` stays clean while a non-memory new file still blocks;
  `treePathDrift`, `untrackedDrift` and `isBaselineTreeCovered` keep no `agent_memory` special case.

### REQ-tool-gate-06 — The `test` gate always decides its scope, falling back to the full suite

- `selectTestScope` maps a changed set to the workspace members and root suites the test tier runs
  (a code change fans out to dependents, a test-only change runs its member alone, a
  ledger/docs-only change runs nothing and records why), and refuses an unmappable path saying the
  full test gate runs instead. The `test` gate accepts no scope flag: `pnpm gate test --ticket <id>`
  spawns the selected command when `selectTestScope` maps the delta and stores the selection on the
  record's `scope`; an unmappable delta runs the full `pnpm test` and records
  `scope: {kind: "full", reason}`. A mapped delta with no green full `test` record at the same
  `head` covering the delta also runs `pnpm test` in the same invocation and records
  `scope: {kind: "full", reason}`; `check-result` keeps `scope-no-baseline` for a baseline removed
  or a path moved after the run.

### REQ-tool-gate-07 — A scoped `test` record is closure evidence only when its scope covers the delta

- `analyseResult` accepts a scoped `test` record only when a green full `test` record proves the
  same `head`, its tree differs from the scoped record only on paths in the scoped `scope.changed`,
  and the recorded `scope` covers the current delta (the selected members and root suites plus the
  changed paths under them); otherwise it blocks with a finding telling the reader to re-run
  `pnpm gate test` for this ticket, which runs the full suite itself. A record with no `scope` (or
  `kind: "full"`) reads as full, while a present-but-malformed `scope` blocks rather than reading as
  full. `scaffold-result` quotes the record's `scope` (changed paths, member directories and suites)
  and the full baseline it descends from.

### REQ-tool-gate-08 — The tree inspector reports content from the record and logs, never a guess

- `renderContentBlock` in `tools/gate/src/gate-tree-content.ts` prints each `verify summary` task's
  name and exit from `verify.log`, a red task's first `path:line` line from its parallel log, and
  the `test` gate's summed totals and `FAIL <title>` lines from `test.log`; an absent or unreadable
  record, log or totals block is named `absent`/`unreadable`/`not parsed`, never invented, and the
  block never changes the inspector's exit code.
