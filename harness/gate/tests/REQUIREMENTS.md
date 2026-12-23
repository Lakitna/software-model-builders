# Requirements — harness-gate

The `@repo/harness-gate` CLI and library: the checkout lock, the record wait, the verification
checks and the Result and Scaffold readers. Every root `pnpm verify` phase runs one of these
entries, so a wrong answer here is a gate record that certifies a tree it did not prove.

### REQ-harness-gate-01 — One lock serialises every gate on a checkout

- `acquireGateLock` takes an absent lock, refuses while a live pid holds it, replaces a stale
  (dead-pid) lock, never steals a freshly created empty lock, and treats an unreadable lock as
  stale; every gate, not only `test`, takes the lock.

### REQ-harness-gate-02 — A wait reads only its own ticket's record

- `waitForRecord` resolves when the record lands, accepts a record already on disk, settles
  `{ ready: false }` at the deadline, and accepts only a record whose `ticket` matches;
  `clearGateRecord` removes an earlier run's record, and the default deadline stays under the shell
  tool's foreground limit. `pnpm gate:wait` runs the compiled `harness/dist/wait-for-gate.js` and
  starts no build, so it never cleans a shared entry another process is rebuilding.

### REQ-harness-gate-03 — The parallel verification checks read what they claim

- `scanEncoding` reds a U+FFFD replacement character or the cp1252 mojibake of an em dash at its
  first line.

### REQ-harness-gate-04 — The text and ledger checks reject a stale pointer or a broken chain

- The reference lint flags a stale step, anchor or out-of-range `path:line` and fails an empty scan;
  `verify:risks` fails a declared `REQ` no risk names, an undeclared `RISK` citation and a stray
  document; it reconciles each ledger's summary table and `Medium+ totals:` line with its sections
  (table/heading id sets, each row's `Tier`/`Kind`/`Status`, and non-low totals by `Status`) and
  fails a missing table or totals line; `MARKER` is the one id grammar, and it accepts a
  tool-namespaced id.

### REQ-harness-gate-05 — The Result and Scaffold readers never invent evidence

- `analyseResult` blocks a structural contradiction (a missing or foreign record, drift, an
  unresolved citation, an undeclared id, an unanswered checklist item) and the check-result CLI
  exits on it; `renderScaffold` quotes a red record as non-zero, never fabricates a total or a
  section, and names every missing record.
- Added-path drift skips paths excluded by the fingerprint (`isFingerprintExcluded`), so a
  post-record write under `agent_memory/**` stays clean while a non-memory new file still blocks;
  `treePathDrift`, `untrackedDrift` and `isBaselineTreeCovered` keep no `agent_memory` special case.

### REQ-harness-gate-06 — The `test` gate always decides its scope, falling back to the full suite

- `selectTestScope` maps a changed set to the workspace members and root suites the test tier runs
  (a code change fans out to dependents, a test-only change runs its member alone, a
  ledger/docs-only change runs nothing and records why), and refuses an unmappable path saying the
  full test gate runs instead. The gate's selection/closure core files under `harness/gate/src/`
  refuse while every other non-doc `harness/gate/**` path scopes to the leaf `harness/gate` member
  (its `tests/**` test-only, other paths code, no root suite); a `.md` doc or ledger under it is
  no-test and selects nothing. The `test` gate accepts no scope flag: `pnpm gate test --ticket <id>`
  spawns the selected command when `selectTestScope` maps the delta and stores the selection on the
  record's `scope`; an unmappable delta runs the full `pnpm test` and records
  `scope: {kind: "full", reason}`. The changed input handed to `selectTestScope` is the ticket's
  declared delta (the paths named in its `## Work` section, resolved against the changed and tracked
  paths); when the ticket file is absent or unreadable, `## Work` resolves no path, or no resolved
  Work path intersects the changed set, it falls back to the whole-tree changed set unchanged, so
  `--ticket owner` and a missing board file over-select rather than under-select. Sibling paths
  outside that declared delta are omitted from the selection input, but stay in the record's
  whole-tree `tree`, `treePaths` and `untracked` evidence. A mapped delta that selects a member or
  root suite, or a no-suite selection whose whole-tree changed set has a path outside
  `scope.changed`, with no green full `test` record at the same `head` covering the tree also runs
  `pnpm test` in the same invocation and records `scope: {kind: "full", reason}`; a
  ledger/docs/config-only selection whose whole-tree changed set lies entirely in `scope.changed`
  runs nothing and needs no baseline; `check-result` keeps `scope-no-baseline` for a selected member
  or root suite, or a no-suite selection with an unlisted changed path, whose baseline is missing or
  a path moved after the run. The baseline coverage rule stays whole-tree.

### REQ-harness-gate-07 — A scoped `test` record is closure evidence only when its scope covers the delta

- `analyseResult` accepts a scoped `test` record only when a green full `test` record proves the
  same `head`, its tree differs from the scoped record only on paths in the scoped `scope.changed`,
  and the recorded `scope` covers the current delta (the selected members and root suites plus the
  changed paths under them). `scopeFindings` recomputes the current selection from the ticket's
  declared `## Work` delta (`scopeChanged`), falling back to the whole changed set unchanged when
  the ticket file is absent or unreadable, `## Work` resolves no path, or no resolved Work path
  intersects the changed set; claims, docs-only, drift and added-path checks stay whole-tree, and
  the baseline tree coverage stays whole-tree. Otherwise it blocks with a finding telling the reader
  to re-run `pnpm gate test` for this ticket, which runs the full suite itself. A no-suite selection
  (`members: []`, `suites: []`) whose whole-tree changed set lies entirely in `scope.changed` needs
  no full baseline; one with an unlisted changed path needs a green full `test` record at the same
  `head` covering the tree outside `scope.changed` and otherwise blocks `scope-no-baseline`. A
  no-suite selection still blocks when the current delta selects a member or root suite
  (`scope-under-selects`) or cannot be mapped (`scope-unmappable`); a scoped record that names a
  selected member or root suite still needs a green full `test` record at the same `head`. A record
  with no `scope` (or `kind: "full"`) reads as full, while a present-but-malformed `scope` blocks
  rather than reading as full. `scaffold-result` quotes the record's `scope` (changed paths, member
  directories and suites) and the full baseline it descends from.

### REQ-harness-gate-08 — The tree inspector reports content from the record and logs, never a guess

- `renderContentBlock` in `harness/gate/src/gate-tree-content.ts` prints each `verify summary`
  task's name and exit from `verify.log`, a red task's first `path:line` line from its parallel log,
  and the `test` gate's summed totals and `FAIL <title>` lines from `test.log`; an absent or
  unreadable record, log or totals block is named `absent`/`unreadable`/`not parsed`, never
  invented, and the block never changes the inspector's exit code.
