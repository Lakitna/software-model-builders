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
  tool's foreground limit.

### REQ-tool-gate-03 — The parallel verification checks read what they claim

- `scanEncoding` reds a U+FFFD replacement character or the cp1252 mojibake of an em dash at its
  first line, and `evaluateBaselineDrift` reds a moved baseline unless `GATE_BASELINE_RESEED=1` is
  the exact signal.

### REQ-tool-gate-04 — The text and ledger checks reject a stale pointer or a broken chain

- The reference lint flags a stale step, anchor or out-of-range `path:line` and fails an empty scan;
  `verify:risks` fails a declared `REQ` no risk names, an undeclared `RISK` citation and a stray
  document; `MARKER` is the one id grammar, and it accepts a tool-namespaced id.

### REQ-tool-gate-05 — The Result and Scaffold readers never invent evidence

- `analyseResult` blocks a structural contradiction (a missing or foreign record, drift, an
  unresolved citation, an undeclared id, an unanswered checklist item) and the check-result CLI
  exits on it; `renderScaffold` quotes a red record as non-zero, never fabricates a total or a
  section, and names every missing record.
