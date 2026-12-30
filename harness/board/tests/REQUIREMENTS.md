# Requirements — harness-board

The compiled `@repo/harness-board` CLI (`pnpm board`, `node harness/dist/cli.js`). It is the only
writer of `.devtool/features`, so its model, comparator and registry decide how a ticket is stored
and which command runs.

### REQ-harness-board-01 — The frontmatter model round-trips a ticket

- `readTicket`/`serialize` preserve a quoted label list and a bare `null` byte-for-byte, and a
  present-but-empty `order:` key is dropped rather than surfaced as the string `''`.

### REQ-harness-board-02 — One order comparator owns the queue

- `compareOrder` reads all-digit keys numerically, orders an upper-case key before its lower-case
  twin, and sorts a missing key last, so a `place`/`merge` renumber and the queue read agree.

### REQ-harness-board-03 — The closing policy records a legitimate close

- A `done` or `owner-review` move needs `## Dev lead review`; `## Wontfix` and `## Superseded` admit
  `done` only; a heading inside a fenced block is an example, not a close.
- A `done` ticket closed with the unfenced `## Wontfix` heading is abandoned and `pnpm board audit`
  skips it entirely in `done/` and under `--include-archive`; the heading, not the `wontfix` label,
  is the record.

### REQ-harness-board-04 — The command registry dispatches every command

- `runCli` exits 2 and names an unknown command, exits 0 for `--help` listing the registered
  commands, and a registered command is reachable through the dispatcher.
- The root `board` script builds the harness member's own entry with tsdown into the shared
  `harness/dist/` and runs it, carrying no `.ts` path.

### REQ-harness-board-05 — A coverage handoff is recorded on its origin ticket

- `pnpm board coverage-handoff open` appends a `### Coverage handoff <id> — open` record (`CH1`,
  `CH2`, ...) with the required fields (`origin`, `created`, `tree`, `review`, `subject`, `spec`,
  `case`, `claim`, `ask`, `blocking`, `evidence`) under the ticket's one `## Coverage handoff`
  section and adds the `coverage-handoff` label once; `resolve` appends the outcome, rows, tickets,
  evidence and resolution stamp, changes the heading to `resolved` and removes the label while
  keeping the record as history.
- One open handoff per origin ticket: a second `open`, an unknown ticket, a missing field, a
  non-canonical origin ticket (refused before writing, so `open`/`resolve` never relocate the origin
  ticket) or a resolution of a missing, malformed, already-resolved or unknown handoff is refused
  with exit 1 and leaves the ticket bytes unchanged; headings and fields inside a fenced block are
  examples, not records.

### REQ-harness-board-06 — A closed ticket's gate record is history for the tree-drift audit

- `pnpm board audit` compares a cited gate record's `treePaths` and `untracked` maps against the
  checkout only while the ticket is `owner-review`; a ticket whose status is `done` keeps its record
  as history whether present or pruned.

### REQ-harness-board-07 — Dependency sign-off is enforced on entry to to-plan, merge and the live audit

- A `move` or `new` into `to-plan` refuses a resulting label set with `dep-review` and no
  `dep-signoff`; `merge` refuses an unsigned `dep-review` member or umbrella, and `merge-candidates`
  excludes it; the refusal names the ticket id, the missing `dep-signoff`, the `dependency-auditor`
  sign-off and the hand-back, and leaves every ticket unchanged.
- `pnpm board audit` reports a live `to-plan` or `todo` ticket carrying `dep-review` without
  `dep-signoff` (stderr, exit 1); a ticket with both labels or neither is clean and a `done` ticket
  is not checked.
