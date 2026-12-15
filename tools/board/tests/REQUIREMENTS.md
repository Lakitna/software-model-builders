# Requirements — tool-board

The compiled `@repo/tool-board` CLI (`pnpm board`, `node tools/dist/cli.js`). It is the only writer
of `.devtool/features`, so its model, comparator and registry decide how a ticket is stored and
which command runs.

### REQ-tool-board-01 — The frontmatter model round-trips a ticket

- `readTicket`/`serialize` preserve a quoted label list and a bare `null` byte-for-byte, and a
  present-but-empty `order:` key is dropped rather than surfaced as the string `''`.

### REQ-tool-board-02 — One order comparator owns the queue

- `compareOrder` reads all-digit keys numerically, orders an upper-case key before its lower-case
  twin, and sorts a missing key last, so a `place`/`merge` renumber and the queue read agree.

### REQ-tool-board-03 — The closing policy records a legitimate close

- A `done` or `owner-review` move needs `## Dev lead review`; `## Wontfix` and `## Superseded` admit
  `done` only; a heading inside a fenced block is an example, not a close.

### REQ-tool-board-04 — The command registry dispatches every command

- `runCli` exits 2 and names an unknown command, exits 0 for `--help` listing the registered
  commands, and a registered command is reachable through the dispatcher.
- The root `board` script builds the tool's own entry with tsdown into the shared `tools/dist/` and
  runs it, carrying no `.ts` path and no `build:tools`.
