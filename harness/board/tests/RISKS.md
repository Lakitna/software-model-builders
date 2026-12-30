# Risks — harness-board (`@repo/harness-board`)

The compiled board CLI: the frontmatter model, the one order comparator, the closing-column policy
and the command registry. The behaviours are pinned from this tool's own unit tier; the former root
rows now live here as the tool's dated entries. `RISK-harness-board-02` restated
`RISK-harness-board-04` and has merged into it. `RISK-harness-board-08` restated
`RISK-harness-board-03`; the registry spec's citation moved to `-03`
(`board-risk-tool-boar-f5f72c1a97`, done), so the duplicate row is deleted with this apply. The
remaining rows are rebuilt to the 2026-12-11 bundled-row rule: a `Failure`/`Red if` that folds
several claims across several mutations is lettered per clause and stays `partial` until it is split
into one entry per clause (`agent_memory/tests.md`, `.agents/skills/judging-tests/SKILL.md` —
`RISK-pkg-builder-02`/`-03` are the precedent). `RISK-harness-board-03`'s two clauses are split into
`RISK-harness-board-15` (the unknown-command refusal) and `RISK-harness-board-16` (the registry's
reachability and `--help` listing); the registry spec's citations moved to `-15` and `-16` first, so
the bundled row is deleted. Both entries were probed red 2026-12-13 — clause (b)'s `--help` half
reds only the `commandSummaries()` drop in `globalUsage`, not the `COMMANDS` removal, because
`lint-checklist` still contains `list`. `RISK-harness-board-01`'s five bundled clauses are split per
clause into `RISK-harness-board-10`–`RISK-harness-board-14`, each probed red 2026-12-13, so the
bundled row is deleted. `RISK-harness-board-04`'s four bundled clauses are split per clause into
`RISK-harness-board-17`–`RISK-harness-board-20`, each probed red 2026-12-13, so the bundled row is
deleted. `RISK-harness-board-05`'s twelve bundled clauses are split per clause into
`RISK-harness-board-21`–`RISK-harness-board-33`, each probed red 2026-12-13, so the bundled row is
deleted; clause (i)'s board lock and validate-before-write order take two entries (`-29`, `-30`)
because each needs its own mutation, and clause (e)'s only observable is the refusal message, so
`-25` is honestly `low_risk`. `RISK-harness-board-06`'s comparator and empty-`order` clauses are
already pinned by `RISK-harness-board-11`–`RISK-harness-board-14`, so its bundled row is deleted and
its eleven CLI citations move to those entries (2026-12-13); no id is added.
`RISK-harness-board-46`'s bundled abandoned-Wontfix row is split per clause on 2026-12-19 (`CH1`):
`-46` keeps the `auditClosedTickets` skip, `-48` the owner-review over-match and `-49` the
Superseded over-match; the fenced-heading case moves to `RISK-harness-board-20`,
`RISK-harness-board-18` stays `partial` because the refactor duplicated its `status === 'done'`
guard, `RISK-harness-board-19`'s mutation moved to `isAbandonedWontfix`, `RISK-harness-board-35`
retires as the skip reverses its claim, and `RISK-harness-board-50` records the untested label
clause of `REQ-harness-board-03`. `RISK-harness-board-47` (2026-12-20) narrows the tree-drift claim
to `owner-review` admission, so a `done` ticket's cited record is history whether present or pruned.
On 2026-12-20 (`CH1`) `RISK-harness-board-18` narrows to the single-guard `## Superseded` clause,
its two-owner `## Wontfix` clause moves to `RISK-harness-board-51` (`low_risk`), and
`RISK-harness-board-50` moves to `tested` with the label-only audit case. On 2026-12-21 (`CH1`)
`board-narrow-the-clo-f0523b0b17` deletes the shared `model.test.ts` case's `owner-review`
`## Wontfix` assertion. `RISK-harness-board-51` stays `low_risk` with no test, and
`RISK-harness-board-18` and `RISK-harness-board-20` refresh their `model.test.ts` line references to
the shifted assertions.

Medium+ totals: 46 tested · 1 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                    | Tier   | Kind           | Status   |
| ----------------------- | ------ | -------------- | -------- |
| `RISK-harness-board-07` | medium | model          | tested   |
| `RISK-harness-board-09` | medium | model          | tested   |
| `RISK-harness-board-10` | medium | model          | tested   |
| `RISK-harness-board-11` | high   | model          | tested   |
| `RISK-harness-board-12` | high   | model          | tested   |
| `RISK-harness-board-13` | high   | model          | tested   |
| `RISK-harness-board-14` | high   | model          | tested   |
| `RISK-harness-board-15` | medium | test-integrity | tested   |
| `RISK-harness-board-16` | medium | test-integrity | tested   |
| `RISK-harness-board-17` | high   | test-integrity | tested   |
| `RISK-harness-board-18` | medium | test-integrity | tested   |
| `RISK-harness-board-19` | medium | test-integrity | tested   |
| `RISK-harness-board-20` | high   | test-integrity | tested   |
| `RISK-harness-board-21` | high   | model          | tested   |
| `RISK-harness-board-22` | medium | model          | tested   |
| `RISK-harness-board-23` | high   | model          | tested   |
| `RISK-harness-board-24` | high   | model          | tested   |
| `RISK-harness-board-25` | low    | model          | low_risk |
| `RISK-harness-board-26` | high   | model          | tested   |
| `RISK-harness-board-27` | medium | model          | tested   |
| `RISK-harness-board-28` | medium | model          | tested   |
| `RISK-harness-board-29` | high   | model          | tested   |
| `RISK-harness-board-30` | high   | model          | tested   |
| `RISK-harness-board-31` | medium | model          | tested   |
| `RISK-harness-board-32` | high   | model          | tested   |
| `RISK-harness-board-33` | medium | model          | tested   |
| `RISK-harness-board-34` | medium | model          | tested   |
| `RISK-harness-board-36` | medium | model          | tested   |
| `RISK-harness-board-37` | medium | model          | tested   |
| `RISK-harness-board-38` | medium | model          | tested   |
| `RISK-harness-board-39` | medium | model          | tested   |
| `RISK-harness-board-40` | medium | model          | tested   |
| `RISK-harness-board-41` | medium | model          | tested   |
| `RISK-harness-board-42` | medium | test-integrity | tested   |
| `RISK-harness-board-43` | high   | model          | tested   |
| `RISK-harness-board-44` | high   | export         | partial  |
| `RISK-harness-board-45` | medium | model          | tested   |
| `RISK-harness-board-46` | medium | model          | tested   |
| `RISK-harness-board-47` | medium | model          | tested   |
| `RISK-harness-board-48` | medium | model          | tested   |
| `RISK-harness-board-49` | medium | model          | tested   |
| `RISK-harness-board-50` | medium | model          | tested   |
| `RISK-harness-board-51` | low    | test-integrity | low_risk |
| `RISK-harness-board-52` | medium | model          | tested   |
| `RISK-harness-board-53` | medium | test-integrity | tested   |
| `RISK-harness-board-54` | medium | model          | tested   |
| `RISK-harness-board-55` | medium | model          | tested   |
| `RISK-harness-board-56` | high   | model          | tested   |
| `RISK-harness-board-57` | medium | model          | tested   |

### RISK-harness-board-07 — The archived-done audit mistakes a valid close for the pre-rule exception

| Field        | Value                                                                                                                                                                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                  |
| Failure      | `hasClosingSection` in `harness/board/src/model/policy.ts` misses the `## Dev lead review` heading, so `misplacedArchivedDoneRefusal` stays silent on a reviewed `done` ticket stranded in `archived/` instead of naming its expected `done/<id>.md`; `--audit --include-archive` reports clean on a ticket the live board cannot see. |
| Impact       | 3 (Moderate): a reviewed `done` ticket stays in `archived/` where the live board cannot see it, and the audit reports clean.                                                                                                                                                                                                           |
| Likelihood   | 2 (Unlikely): one shared predicate guards the close; a regression takes an edit to `hasClosingSection`.                                                                                                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                 |
| Red if       | an archived `done` ticket with a review heading does not name its expected `done/<id>.md`.                                                                                                                                                                                                                                             |
| Mutation     | Drop `bodyHasHeading(body, '## Dev lead review')` from `hasClosingSection` (`harness/board/src/model/policy.ts`).                                                                                                                                                                                                                      |
| Verified     | probed 2026-12-15 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-audit.test.ts -t "flags a reviewed done ticket in archived/ with its expected done/ path"`, red at `expect(exit).toBe(1)` at `kanban-audit.test.ts:511`, expected 1 received 0)                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-harness-board-07) > flags a reviewed done ticket in archived/ with its expected done/ path"

### RISK-harness-board-09 — A `place` anchor inserts on the wrong side of `--before`/`--after`

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | `insertionIndex` swaps the `--before` and `--after` anchor offsets in `harness/board/src/model/order.ts`, so after `place <id> --before <anchor>` the listing does not name `<id>` immediately before `<anchor>` and after `--after` it does not name it immediately after; the ticket lands on the wrong side of the anchor and the queue then names the wrong next ticket. |
| Impact       | 3 (Moderate): a core flow — choosing which ticket is next — is visibly wrong in the listing, and a second `place` recovers.                                                                                                                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the ternary is correct today; a regression takes an edit to the index arithmetic.                                                                                                                                                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                       |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                            |
| Red if       | after `place <id> --before <anchor>` the listing does not name `<id>` immediately before `<anchor>`, or after `--after` not immediately after.                                                                                                                                                                                                                               |
| Mutation     | Swap the ternary at `harness/board/src/model/order.ts:94` — `flags.before === undefined ? index + 1 : index` — to `flags.before === undefined ? index : index + 1`, so `--before` and `--after` trade places.                                                                                                                                                                |
| Verified     | probed 2026-12-15 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/model.test.ts -t "resolves each place form"`, red at `expect(insertionIndex(others, { before: 'b' }, 'b')).toBe(1)` at `model.test.ts:148`, expected 1 received 2)                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                       |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "resolves each place form to its index and
  refuses a missing anchor (RISK-harness-board-09)"

### RISK-harness-board-10 — A quoted label list does not round-trip

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                    |
| Failure      | `format` stops quoting each label in the list, so `serialize` rewrites `labels: ["area:board", "size:l"]` as the unquoted `[area:board, size:l]`; the board's own reader parses that plain form back to the same labels, so the values survive, but the write is not byte-stable — a read/write cycle rewrites the canonical quoted line, so the stored file departs from the documented canonical form. |
| Impact       | 3 (Moderate): a board write rewrites the canonical label line to an unquoted form, so the stored ticket visibly departs from the documented format and a byte-level check or diff reports churn; the labels still read back, and a hand edit restores the canonical form.                                                                                                                                |
| Likelihood   | 2 (Unlikely): the round-trip is small and pinned; a regression takes an edit to `format`.                                                                                                                                                                                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                   |
| Requirements | `REQ-harness-board-01`                                                                                                                                                                                                                                                                                                                                                                                   |
| Red if       | a quoted label list does not round-trip — `serialize` emits `[area:board, size:l]` rather than `["area:board", "size:l"]`.                                                                                                                                                                                                                                                                               |
| Mutation     | Stop quoting the label list in `format` (`harness/board/src/model/frontmatter.ts`), so `serialize` emits `[area:board, size:l]`.                                                                                                                                                                                                                                                                         |
| Verified     | read, 2026-12-13; probed (`pnpm exec vitest run --root tmp/probe-board -t "round-trips a quoted label list"`, red at the round-trip assertion), 2026-12-13                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                   |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "round-trips a quoted label list and bare null
  byte-for-byte"

### RISK-harness-board-11 — A present-but-empty `order:` is kept instead of dropped

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Failure      | `parseFrontmatter` stops dropping a present-but-empty `order:` (`:`, `null`, `~`), so `readTicket` surfaces `''`, `"null"` or `"~"` as the queue key; a kept `""` sorts before every real key, so the ticket becomes the queue head and every read agrees on the wrong order, while a kept `"null"` sorts after the writer's `a*` keys and a kept `~` sorts last — a `move` writes `order: "~"` instead of dropping the line. |
| Impact       | 4 (Major): the queue decides which ticket is worked next, the failure is silent, and `.devtool/` is untracked; a hand `place` recovers.                                                                                                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): a live column rarely holds an empty key; a regression takes an edit to the guard.                                                                                                                                                                                                                                                                                                                               |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-harness-board-01`                                                                                                                                                                                                                                                                                                                                                                                                        |
| Red if       | a present-but-empty `order:` is kept — `readTicket` reports `fields.has('order') === true`.                                                                                                                                                                                                                                                                                                                                   |
| Mutation     | Remove the `['', 'null', '~']` guard on `order` in `parseFrontmatter` (`harness/board/src/model/frontmatter.ts`).                                                                                                                                                                                                                                                                                                             |
| Verified     | read, 2026-12-13; probed (`pnpm exec vitest run --root tmp/probe-board -t "drops a present-but-empty order key"`, red at the `fields.has('order')` assertion), 2026-12-13                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                        |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "drops a present-but-empty order key"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > renumbers a present-but-empty order "" last, where --stage --limit 1
  names the head (RISK-harness-board-11 / RISK-harness-board-14)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > renumbers a present-but-empty order "null" last, where --stage --limit 1
  names the head (RISK-harness-board-11 / RISK-harness-board-14)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > drops a present-but-empty order "~" on a move, where --stage --limit 1
  names the head (RISK-harness-board-11)"

### RISK-harness-board-12 — `compareOrder` reads an all-digit key lexically instead of numerically

| Field        | Value                                                                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                |
| Failure      | `compareOrder` compares two all-digit keys by `localeCompare`, so `'2'` sorts after `'10'`; every path that shares the comparator — a `place`/merge renumber, a `new` allocation and the `--stage <column> --limit 1` read — names `'10'` before `'2'`, so the whole board agrees on the wrong head. |
| Impact       | 4 (Major): the queue order decides which ticket is worked next, and the wrong order is silent because every path succeeds; a hand `place` pass recovers.                                                                                                                                             |
| Likelihood   | 2 (Unlikely): the writers emit fixed-width keys, so a numeric pair needs an extension-written or hand-edited key; a regression takes one comparator edit.                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-harness-board-02`                                                                                                                                                                                                                                                                               |
| Red if       | `compareOrder('2', '10')` is not less than 0.                                                                                                                                                                                                                                                        |
| Mutation     | Use `localeCompare` in `compareOrder` (`harness/board/src/model/order.ts`).                                                                                                                                                                                                                          |
| Verified     | read, 2026-12-13; probed (`pnpm exec vitest run --root tmp/probe-board -t "compares all-digit keys numerically"`, red at the comparator assertion), 2026-12-13                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "compares all-digit keys numerically"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > renumbers a placed column with order "2" before order "10"
  (RISK-harness-board-12)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > allocates the key after the numeric maximum (RISK-harness-board-12)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > places a merged umbrella with order "2" before order "10"
  (RISK-harness-board-12)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board list --stage todo --limit 1
  orders keys like the queue (RISK-harness-board-12 / RISK-harness-board-13) > names order "2"
  before order "10" as the head (RISK-harness-board-12)"

### RISK-harness-board-13 — `compareOrder` orders a lower-case key before its upper-case twin

| Field        | Value                                                                                                                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                                                          |
| Failure      | `compareStrings` reverses the code-unit order, so `a0a` sorts before `a0A`; every path that shares the comparator names `a0a` before `a0A`, diverging from the extension's base-62 ASCII order (`.agents/skills/kanban-markdown/references/data-model.md`) and renumbering a live column that reaches that pair the other way. |
| Impact       | 4 (Major): the queue decides which ticket is worked next, and a live column reaching the `a0A`/`a0a` keys is renumbered wrong silently; a hand `place` pass recovers.                                                                                                                                                          |
| Likelihood   | 2 (Unlikely): `keyOf` emits the pair only past ten tickets in a column; a regression takes one comparator edit.                                                                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                                                                                           |
| Requirements | `REQ-harness-board-02`                                                                                                                                                                                                                                                                                                         |
| Red if       | `compareOrder('a0A', 'a0a')` is not less than 0.                                                                                                                                                                                                                                                                               |
| Mutation     | Reverse `compareStrings` to `return a < b ? 1 : -1` (`harness/board/src/model/order.ts`).                                                                                                                                                                                                                                      |
| Verified     | read, 2026-12-13; probed (`pnpm exec vitest run --root tmp/probe-board -t "precedes a lower-case key with an upper-case one"`, red at the comparator assertion), 2026-12-13                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                                         |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "precedes a lower-case key with an upper-case
  one"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > renumbers a placed column with order "a0A" before order "a0a"
  (RISK-harness-board-13)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > allocates the key after the fixed-width maximum (RISK-harness-board-13)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > places a merged umbrella with order "a0A" before order "a0a"
  (RISK-harness-board-13)"
- unit — `harness/board/tests/unit/kanban-listing.test.ts` — "pnpm board list --stage todo --limit 1
  orders keys like the queue (RISK-harness-board-12 / RISK-harness-board-13) > names order "a0A"
  before order "a0a" as the head (RISK-harness-board-13)"

### RISK-harness-board-14 — A missing `order` key ties the queue instead of sorting last

| Field        | Value                                                                                                                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                       |
| Failure      | `compareOrder`'s `undefined` branch returns 0 instead of sorting the missing key last, so a ticket with no `order` is never sorted last; the listing breaks the tie by ticket id while a `place` or merge keeps its read order, so the no-key ticket can sit anywhere — the head included — whichever tie the path applies. |
| Impact       | 4 (Major): the queue order decides which ticket is worked next, and a no-key ticket can lead the queue or sit anywhere the path's tie-break leaves it, silently because every path succeeds; a hand `place` recovers.                                                                                                       |
| Likelihood   | 2 (Unlikely): a missing key is a valid state after the guard drops an empty `order:`; a regression takes one comparator edit.                                                                                                                                                                                               |
| Tier         | high                                                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-harness-board-02`                                                                                                                                                                                                                                                                                                      |
| Red if       | `compareOrder(undefined, 'a0')` is not greater than 0.                                                                                                                                                                                                                                                                      |
| Mutation     | Return 0 from `compareOrder`'s `undefined` branch (`harness/board/src/model/order.ts`).                                                                                                                                                                                                                                     |
| Verified     | read, 2026-12-13; probed (`pnpm exec vitest run --root tmp/probe-board -t "sorts a missing key last"`, red at the comparator assertion), 2026-12-13                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "sorts a missing key last"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > renumbers a present-but-empty order "" last, where --stage --limit 1
  names the head (RISK-harness-board-11 / RISK-harness-board-14)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 /
  RISK-harness-board-14) > renumbers a present-but-empty order "null" last, where --stage --limit 1
  names the head (RISK-harness-board-11 / RISK-harness-board-14)"

### RISK-harness-board-15 — `runCli` exits 0 on an unknown command

| Field        | Value                                                                                                                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                       |
| Failure      | `runCli` returns 0 from the unknown-command branch instead of 2, so `pnpm board <unknown>` reports success while doing nothing; a caller that trusts the exit code treats a mistyped or removed command as having run.                                                                                                                               |
| Impact       | 3 (Moderate): a caller that trusts only the exit code reads the zero as "the command ran", so a misspelled `move` or `merge` is treated as done while never dispatching; the branch still writes `error: Unknown command "<name>"` and the usage to stderr, so a reader of the output sees the failure, and re-running with the right name recovers. |
| Likelihood   | 2 (Unlikely): the refusal branch is small and pinned; a regression takes an edit to `runCli`.                                                                                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                               |
| Requirements | `REQ-harness-board-04`                                                                                                                                                                                                                                                                                                                               |
| Red if       | `pnpm board <unknown>` exits 0 — `runCli(['bogus'], io)` returns 0.                                                                                                                                                                                                                                                                                  |
| Mutation     | Return 0 from the unknown-command branch in `runCli` (`harness/board/src/cli.ts`).                                                                                                                                                                                                                                                                   |
| Verified     | read, 2026-12-13; probed (`pnpm exec vitest run --root tmp/probe-board -t "exits 2 and names the command it cannot dispatch"`, red at the `exit` assertion), 2026-12-13                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `harness/board/tests/unit/registry.test.ts` — "exits 2 and names the command it cannot
  dispatch"

### RISK-harness-board-16 — A registered command is not reachable through the registry's surface

| Field        | Value                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                         |
| Failure      | A command module the registry names is not reachable through the dispatcher (an entry missing from `COMMANDS`), so `pnpm board <command>` exits 2 for a command the board ships.                                                                                                                       |
| Impact       | 3 (Moderate): a shipped command is unavailable or invisible — the dispatcher exits 2 and names a real command it cannot reach, so the caller sees the failure; or `--help` silently omits it, so the caller cannot discover it and gets no cue but the missing row; a registry or usage edit fixes it. |
| Likelihood   | 2 (Unlikely): the registry is a small table; the trigger is a missing entry or a dropped summary line.                                                                                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-harness-board-04`                                                                                                                                                                                                                                                                                 |
| Red if       | A command module the registry names does not dispatch — `runCli(['list', …])` exits 2.                                                                                                                                                                                                                 |
| Mutation     | Remove `listCommand` from `COMMANDS` in `harness/board/src/registry.ts`; the dispatcher case reds.                                                                                                                                                                                                     |
| Verified     | read, 2026-12-13; probed (`pnpm exec vitest run --root tmp/probe-board -t "reaches the list command through the dispatcher"` and `-t "exits 0 for --help and lists the registered commands"`, red at the respective exit and listing assertions), 2026-12-13                                           |
| Status       | tested                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `harness/board/tests/unit/registry.test.ts` — "reaches the list command through the
  dispatcher"

### RISK-harness-board-17 — A closing move is admitted with no section recording the check

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                          |
| Failure      | `closingRefusal` returns `undefined` for a body with no recognized close, so `move` and `new --status` accept a ticket into `done` or `owner-review` and `pnpm board audit` exits 0 for one already there; a ticket reaches a closing column with nobody recorded as having checked it, and the audit that exists to catch the writer's blind spot certifies the close. |
| Impact       | 4 (Major): an unreviewed change is admitted as done; the only repair is to reopen and review it by hand, and the board's evidence chain says it was checked.                                                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): the rule is correct today; the failure is a regression in `closingRefusal` or a closing column keyed on the wrong field.                                                                                                                                                                                                                                  |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                                                  |
| Red if       | `--audit` exits 0 for a `done/` or `owner-review` ticket whose body carries no `## Dev lead review` (and, for `done`, no `## Wontfix` or `## Superseded`), or `move`/`new --status` accepts one into a closing column.                                                                                                                                                  |
| Mutation     | Make `closingRefusal` return `undefined` regardless of the body (`harness/board/src/model/policy.ts`).                                                                                                                                                                                                                                                                  |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm exec vitest run --root tmp/probe-board -t "no review section"`, six cited cases red at the audit exit and the direct `closingRefusal` assertions)                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails a done ticket whose body has no
  review section, naming the ticket"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails an owner-review ticket whose body
  has no review section, naming the ticket"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "refuses a review ticket with no review
  section, leaving it in place"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "refuses a new ticket into done with no
  review section, writing nothing"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "refuses a new ticket into owner-review
  with no review section, writing nothing"
- unit — `harness/board/tests/unit/model.test.ts` — "refuses a done move with no review section"

### RISK-harness-board-18 — `owner-review` admits a `## Superseded` close after its `status === 'done'` guard is dropped

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | `hasClosingSection` accepts a `## Superseded` section for `owner-review` after its `status === 'done'` guard is dropped, so `move` admits a ticket into `owner-review` with no `## Dev lead review` and the audit accepts one already there; the owner's admission column receives a ticket nobody reviewed.                                                                                                                                     |
| Impact       | 3 (Moderate): a ticket enters the owner's column with no review recorded, so the owner decides on an unchecked change or sends it back; the body shows the Superseded close, so the miss is visible and a review recovers it.                                                                                                                                                                                                                    |
| Likelihood   | 2 (Unlikely): the guard is correct today; a regression takes one edit to `hasClosingSection`'s done branch.                                                                                                                                                                                                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Red if       | `owner-review` admits a body whose only close is `## Superseded` — `hasClosingSection('owner-review', '## Superseded …')` is true.                                                                                                                                                                                                                                                                                                               |
| Mutation     | Drop the `status === 'done'` guard in `hasClosingSection` (`harness/board/src/model/policy.ts:40`); the `accepts Wontfix and Superseded for done only` case reds at `model.test.ts:169` (the `owner-review` Superseded assertion, expected true to be false).                                                                                                                                                                                    |
| Verified     | read, 2026-12-21 (line refs refreshed after the `owner-review` Wontfix assertion was deleted; the cited `owner-review` Superseded assertion is now `model.test.ts:169`); probed (`pnpm --filter @repo/harness-board exec vitest run tests/unit/model.test.ts -t "accepts Wontfix and Superseded for done only"` with `policy.ts:40`'s guard dropped, red only at the `owner-review` Superseded assertion, expected true to be false), 2026-12-20 |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                           |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "accepts Wontfix and Superseded for done only"

### RISK-harness-board-19 — A legitimate `## Wontfix` close into `done` is refused

| Field        | Value                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                         |
| Failure      | `hasClosingSection` stops accepting `## Wontfix` for `done` after the heading is dropped from the `done` branch, so `move` refuses a ticket carrying the Analyzer's `## Wontfix — <stamp>` reason and the audit flags a `done` ticket that carries one; a legitimate wontfix close cannot be recorded. |
| Impact       | 3 (Moderate): a legitimate close is refused and the audit names a correct ticket; the caller sees the refusal and the body, and the policy or a review heading recovers it.                                                                                                                            |
| Likelihood   | 2 (Unlikely): the `done` branch is small and pinned; a regression takes one edit to `hasClosingSection`.                                                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                 |
| Red if       | A `move` of a review ticket carrying `## Wontfix` into `done` is refused, or `hasClosingSection('done', '## Wontfix …')` is false.                                                                                                                                                                     |
| Mutation     | Drop `isAbandonedWontfix(status, body)` from the `done` branch of `hasClosingSection` (`harness/board/src/model/policy.ts`).                                                                                                                                                                           |
| Verified     | read, 2026-12-19 (mutation re-derived to the `isAbandonedWontfix` call); probed red 2026-12-13 (`pnpm exec vitest run --root tmp/probe-board -t "Wontfix"`, red at `kanban-write.test.ts:407` and `model.test.ts:167`)                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "allows a Wontfix to move into done"
- unit — `harness/board/tests/unit/model.test.ts` — "accepts Wontfix and Superseded for done only"

### RISK-harness-board-20 — A heading inside a fenced block counts as a close

| Field        | Value                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                          |
| Failure      | `bodyHasHeading` stops dropping fenced lines, so a `## Dev lead review` or `## Wontfix` quoted inside a code fence is read as a real section; a `done` or `owner-review` ticket whose body only shows the heading as an example is accepted or skipped as abandoned, and the audit certifies the close. |
| Impact       | 4 (Major): an unreviewed ticket is admitted to a closing column because its body quotes the heading as an example; the board's evidence chain says it was checked, and a hand reopen and review is the repair.                                                                                          |
| Likelihood   | 2 (Unlikely): the fence strip is correct today; a regression takes one edit to `bodyHasHeading`.                                                                                                                                                                                                        |
| Tier         | high                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                  |
| Red if       | A `done` or `owner-review` ticket whose only close heading sits inside a fenced block is accepted (`--audit` exits 0, or `move` accepts it), or `hasClosingSection('done', fenced)` is true.                                                                                                            |
| Mutation     | Drop `stripFencedBlocks` from `bodyHasHeading` (`harness/board/src/model/policy.ts`).                                                                                                                                                                                                                   |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm exec vitest run --root tmp/probe-board -t "fenced block"`, red at `kanban-audit.test.ts:490` and `model.test.ts:173`)                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "fails when the only review heading sits
  inside a fenced block"
- unit — `harness/board/tests/unit/model.test.ts` — "does not read a heading inside a fenced block
  as a close"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit gate records > does not
  treat a fenced Wontfix heading as abandoned"

### RISK-harness-board-21 — A merge retires a member sized larger than the group

| Field        | Value                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                      |
| Failure      | `assertMergeMember` stops checking a member's single `size:*` label is `size:xs`/`size:s`, so a member sized `size:m` is retired into the umbrella as if it were a mergeable member; an oversized ticket closes into `done/` with a `## Superseded` heading, and `.devtool/` is untracked. |
| Impact       | 4 (Major): a ticket deliberately sized larger than the group is closed into `done/` without a review of the merge, so that work stops without a person deciding; a hand reopen from `done/` and a re-plan recover.                                                                         |
| Likelihood   | 2 (Unlikely): the size check is one of the merge's two member gates; a regression takes a dropped size refusal in `assertMergeMember`.                                                                                                                                                     |
| Tier         | high                                                                                                                                                                                                                                                                                       |
| Requirements | —                                                                                                                                                                                                                                                                                          |
| Red if       | A merge retires a member whose only `size:*` label is `size:m` — exit 0 and the member in `done/` with `## Superseded`.                                                                                                                                                                    |
| Mutation     | Drop the `sizes.length !== 1 \|\| !['size:xs', 'size:s'].includes(sizes[0])` refusal in `assertMergeMember` (`harness/board/src/commands/write/merge.ts`).                                                                                                                                 |
| Verified     | probe (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "refuses a member sized m"`, red), 2026-12-13; read, 2026-12-29                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > refuses a member sized m, writing
  nothing"

### RISK-harness-board-22 — An umbrella without `size:m` merges the group

| Field        | Value                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                          |
| Failure      | `assertMergeUmbrella` stops checking the `size:*` label, so an umbrella with no size label or one sized other than `size:m` merges the group; the group's surviving ticket is sized wrong for the work it now carries.         |
| Impact       | 3 (Moderate): the umbrella that survives the merge is sized `size:s` or unlabeled, so Planning and the Developer work a group-scale ticket at a task size; the merge output names the umbrella and a hand label edit recovers. |
| Likelihood   | 2 (Unlikely): the one-label rule is small and pinned; a regression takes an edit to `assertMergeUmbrella`.                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                         |
| Requirements | —                                                                                                                                                                                                                              |
| Red if       | An umbrella whose only `size:*` label is `size:s` merges — exit 0, the umbrella placed and both members in `done/`.                                                                                                            |
| Mutation     | Drop the `sizes.length !== 1 \|\| sizes[0] !== 'size:m'` refusal in `assertMergeUmbrella` (`harness/board/src/commands/write/merge.ts`).                                                                                       |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "refuses an umbrella that is not size:m"`, exit 0 at `kanban-write.test.ts:1077`)               |
| Status       | tested                                                                                                                                                                                                                         |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > refuses an umbrella that is not
  size:m, writing nothing"

### RISK-harness-board-23 — A member another ticket is blocked on is retired

| Field        | Value                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                  |
| Failure      | `assertMembersUnblocked` is not called, so a member named in another ticket's `## Preconditions` is retired into the umbrella; the blocked ticket's precondition now names a `done` ticket, so its work is stranded with no live ticket to satisfy it. |
| Impact       | 4 (Major): a blocked ticket's declared dependency disappears into `done/`, and no ticket in the live board can satisfy the precondition; a hand reopen of the member or a rewrite of the blocker's Preconditions recovers.                             |
| Likelihood   | 2 (Unlikely): the Preconditions scan is the only dependency guard; a regression takes one dropped call.                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                                                      |
| Red if       | A merge retires a member named in another ticket's `## Preconditions` — exit 0 and the member in `done/`.                                                                                                                                              |
| Mutation     | Remove the `assertMembersUnblocked` call in `mergeTickets` (`harness/board/src/commands/write/merge.ts`).                                                                                                                                              |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "refuses a member named in another ticket"`, exit 0 at `kanban-write.test.ts:1107`)                                     |
| Status       | tested                                                                                                                                                                                                                                                 |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > refuses a member named in another
  ticket's Preconditions, writing nothing"

### RISK-harness-board-24 — A duplicate member is retired before the command refuses

| Field        | Value                                                                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                       |
| Failure      | The duplicate-id check is dropped, so a member listed twice is placed and retired once, then the second retirement's `commit` refuses because the member's `done/` target now exists; the merge has already renumbered the column and retired the first copy, then exits 1. |
| Impact       | 4 (Major): the command reports failure after the umbrella has moved and a member has closed, so the board holds half a merge with no rollback because `.devtool/` is untracked; a hand restore of the order and the member recovers.                                        |
| Likelihood   | 2 (Unlikely): the duplicate check is one comparison; a regression takes its removal.                                                                                                                                                                                        |
| Tier         | high                                                                                                                                                                                                                                                                        |
| Requirements | —                                                                                                                                                                                                                                                                           |
| Red if       | A merge with a repeated member exits 1 after the umbrella is renumbered, or retires the member twice.                                                                                                                                                                       |
| Mutation     | Remove the `new Set(memberIds).size !== memberIds.length` refusal in `mergeTickets` (`harness/board/src/commands/write/merge.ts`).                                                                                                                                          |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "refuses a duplicate member"`, `Refusing: board/done/merge-member-one.md exists` at `kanban-write.test.ts:1128`)                             |
| Status       | tested                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > refuses a duplicate member, writing
  nothing"

### RISK-harness-board-25 — The self-member refusal names the member size rule

| Field        | Value                                                                                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                     |
| Failure      | The self-member check is dropped, so an umbrella listed among its own members is refused by `assertMergeMember`'s size rule instead of the self-reference rule; the caller is told to give the umbrella `size:xs`/`size:s`, the size `assertMergeUmbrella` has just required be `size:m`. |
| Impact       | 2 (Minor): the refusal still happens and writes nothing; the message names the wrong rule, so the caller may try to resize the umbrella before re-reading the arguments; a hand look at the command recovers.                                                                             |
| Likelihood   | 2 (Unlikely): the self-reference check is one comparison; a regression takes its removal.                                                                                                                                                                                                 |
| Tier         | low                                                                                                                                                                                                                                                                                       |
| Requirements | —                                                                                                                                                                                                                                                                                         |
| Red if       | `merge <umbrella> <umbrella> <member>` is refused with the member size message rather than `cannot also be a member`.                                                                                                                                                                     |
| Mutation     | Remove the `memberIds.includes(umbrellaId)` refusal in `mergeTickets` (`harness/board/src/commands/write/merge.ts`).                                                                                                                                                                      |
| Verified     | read, 2026-12-19; the prior `kanban-write.test.ts` case was deleted (commit 65a32e5), so no test guards this `low_risk` row.                                                                                                                                                              |
| Status       | low_risk                                                                                                                                                                                                                                                                                  |

**Tests**

### RISK-harness-board-26 — A member whose `done/` target exists is retired before the refusal

| Field        | Value                                                                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                   |
| Failure      | The relocation-target check is not called, so a member whose `done/<id>.md` target exists is not refused before the first write; the merge renumbers the umbrella and retires the earlier members, then `commit` sees the target and refuses, leaving half a merge.     |
| Impact       | 4 (Major): a stray `done/<member>.md` turns the merge into a half-applied command after the umbrella moved; the board has no rollback because `.devtool/` is untracked, and a hand restore recovers.                                                                    |
| Likelihood   | 2 (Unlikely): the target check is one call; a regression takes its removal.                                                                                                                                                                                             |
| Tier         | high                                                                                                                                                                                                                                                                    |
| Requirements | —                                                                                                                                                                                                                                                                       |
| Red if       | A merge whose member's `done/` target exists exits 1 after the umbrella is renumbered, or overwrites the stray file.                                                                                                                                                    |
| Mutation     | Remove the `assertMergeTargetsFree` call in `mergeTickets` (`harness/board/src/commands/write/merge.ts`).                                                                                                                                                               |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "refuses a member whose done/ target already exists"`, `Refusing: board/done/merge-member-two.md exists` at `kanban-write.test.ts:1151`) |
| Status       | tested                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > refuses a member whose done/ target
  already exists, writing nothing"

### RISK-harness-board-27 — A member already at its own `done/` file is refused

| Field        | Value                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                               |
| Failure      | The `isSameFile` carve-out is dropped, so a member already sitting at its own `done/<id>.md` — left by a crash between `commit`'s write and rename — is refused as a stray; `commit` would write that file in place, so the merge is blocked instead of completing. |
| Impact       | 3 (Moderate): a recoverable half-written member blocks the whole merge and the group stays split; the refusal names the member's own file, and a hand move of the member back to the column recovers.                                                               |
| Likelihood   | 2 (Unlikely): the carve-out is one path comparison; the state needs a crash between `commit`'s write and rename.                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                              |
| Requirements | —                                                                                                                                                                                                                                                                   |
| Red if       | A merge refuses a member already at its own `done/` file — exit 1 instead of retiring it in place.                                                                                                                                                                  |
| Mutation     | Drop the `!isSameFile &&` half of the target refusal in `assertMergeTargetsFree` (`harness/board/src/commands/write/merge.ts`).                                                                                                                                     |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "merges a member already sitting at its own done/ file"`, exit 1 at `kanban-write.test.ts:1182`)                                     |
| Status       | tested                                                                                                                                                                                                                                                              |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > merges a member already sitting at
  its own done/ file, writing it in place"

### RISK-harness-board-28 — A member named only in a fenced Preconditions example is refused

| Field        | Value                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                       |
| Failure      | `preconditionBody` stops dropping fenced lines, so a member named only inside a fenced `## Preconditions` example is read as a dependency and refused; a correct merge is blocked by an example the blocker never declared. |
| Impact       | 3 (Moderate): a legitimate merge is refused; the message names the blocker and the id, and editing the example or re-running recovers.                                                                                      |
| Likelihood   | 2 (Unlikely): the fence strip is shared and pinned; a regression takes one dropped call.                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                                                                           |
| Red if       | A merge refuses a member named only inside a fenced Preconditions example — exit 1.                                                                                                                                         |
| Mutation     | Drop `stripFencedBlocks` from `preconditionBody` (`harness/board/src/model/policy.ts`).                                                                                                                                     |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "fenced Preconditions"`, exit 1 at `kanban-write.test.ts:1220`)                              |
| Status       | tested                                                                                                                                                                                                                      |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > merges when a member is named only
  inside a fenced Preconditions example"

### RISK-harness-board-29 — A merge runs outside the board lock

| Field        | Value                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                      |
| Failure      | `mergeTickets` runs outside `withBoardLock`, so the placement and every retirement interleave with another writer's read and renumber; a concurrent `place`, `move` or `new` can write between the umbrella renumber and a member retirement, and the two commands' renumberings disagree.                 |
| Impact       | 4 (Major): two writers apply half of each change, so the queue order and the member retirement can land in either order; no rollback exists because `.devtool/` is untracked, and a hand `place` and reopen recover.                                                                                       |
| Likelihood   | 2 (Unlikely): the lock is the only concurrency guard; a regression takes its removal from the command.                                                                                                                                                                                                     |
| Tier         | high                                                                                                                                                                                                                                                                                                       |
| Requirements | —                                                                                                                                                                                                                                                                                                          |
| Red if       | A merge does not wait for a held board lock — it proceeds while the lock file names a live pid and writes before the lock is released.                                                                                                                                                                     |
| Mutation     | Run the `mergeTickets` body outside `withBoardLock` (`harness/board/src/commands/write/merge.ts`).                                                                                                                                                                                                         |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "waits for a held lock before merging"`, the wait guard at `kanban-write.test.ts:158` throws `Timed out waiting for "waiting for the board lock held by pid"` from `:1236`) |
| Status       | tested                                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > waits for a held lock before
  merging"

### RISK-harness-board-30 — A refused merge writes the renumber before the target check

| Field        | Value                                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                            |
| Failure      | The relocation-target check runs after `renumberColumn`, so a refused merge has already written the umbrella's new order before it refuses; the command exits 1 with the column renumbered and `.devtool/` untracked.                            |
| Impact       | 4 (Major): a refused merge leaves the umbrella at a new queue position while the members stay put, so the board matches neither the pre-merge nor the post-merge state; a hand `place` recovers.                                                 |
| Likelihood   | 2 (Unlikely): the check order is the guard; a regression takes moving the call below the write.                                                                                                                                                  |
| Tier         | high                                                                                                                                                                                                                                             |
| Requirements | —                                                                                                                                                                                                                                                |
| Red if       | A refused merge changes a `.md` file — the umbrella's `order` moves before the target refusal.                                                                                                                                                   |
| Mutation     | Move the `assertMergeTargetsFree` call after `renumberColumn` in `mergeTickets` (`harness/board/src/commands/write/merge.ts`).                                                                                                                   |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "refuses a member whose done/ target already exists"`, the board snapshot differs at `kanban-write.test.ts:1155`) |
| Status       | tested                                                                                                                                                                                                                                           |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > refuses a member whose done/ target
  already exists, writing nothing"

### RISK-harness-board-31 — The audit refuses a ticket whose only close is `## Superseded`

| Field        | Value                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                    |
| Failure      | `hasClosingSection` stops accepting `## Superseded` for `done`, so `--audit` flags a correctly retired member and a `move` of one into `done` is refused; the merge's own retirement close is read as no close.          |
| Impact       | 3 (Moderate): every merged member is reported as a closing-column defect, so the audit that should certify the retirement instead names the whole merged group; the output names the ticket and a policy fix recovers.   |
| Likelihood   | 2 (Unlikely): the `done` branch is small and pinned; a regression takes one dropped heading.                                                                                                                             |
| Tier         | medium                                                                                                                                                                                                                   |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                   |
| Red if       | `--audit` exits 1 for a `done` ticket whose only close is `## Superseded`.                                                                                                                                               |
| Mutation     | Drop `bodyHasHeading(body, '## Superseded')` from the `done` branch of `hasClosingSection` (`harness/board/src/model/policy.ts`).                                                                                        |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-audit.test.ts -t "accepts a done ticket with a Superseded heading"`, exit 1 at `kanban-audit.test.ts:591`) |
| Status       | tested                                                                                                                                                                                                                   |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit accepts a Superseded
  close (RISK-harness-board-31) > accepts a done ticket with a Superseded heading"

### RISK-harness-board-32 — A successful merge leaves every member unretired

| Field        | Value                                                                                                                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                             |
| Failure      | The `supersedeMember` loop is removed, so a successful merge leaves every member in its column with the old status and labels and no `## Superseded` close; the umbrella and each member both dispatch next round.                                                |
| Impact       | 4 (Major): the group is not retired, so the members stay live beside the umbrella that now carries the group; the same work is dispatched twice and `.devtool/` has no record of the merge, and a hand retirement recovers.                                       |
| Likelihood   | 2 (Unlikely): the loop is the merge's only retirement write; a regression takes its removal.                                                                                                                                                                      |
| Tier         | high                                                                                                                                                                                                                                                              |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                            |
| Red if       | A successful merge leaves a member outside `done/` without the `## Superseded` heading and `superseded` label.                                                                                                                                                    |
| Mutation     | Remove the `supersedeMember` loop in `mergeTickets` (`harness/board/src/commands/write/merge.ts`).                                                                                                                                                                |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "merges a group into its umbrella, retiring every member"`, `ENOENT` for `done/merge-member-one.md` at `kanban-write.test.ts:833`) |
| Status       | tested                                                                                                                                                                                                                                                            |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > merges a group into its umbrella,
  retiring every member"

### RISK-harness-board-33 — A merge changes the umbrella's body or labels

| Field        | Value                                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                            |
| Failure      | `mergeTickets` writes a field on the umbrella before `renumberColumn`, so the placement persists a changed body or label set; the Planner's umbrella loses the labels or body it was filed with.                                                 |
| Impact       | 3 (Moderate): the surviving umbrella carries wrong labels or body, so the group's risk and area metadata is lost while the members' copies are gone; a hand restore from the members or the history recovers.                                    |
| Likelihood   | 2 (Unlikely): the placement writes only the order today; a regression takes an added field write.                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                           |
| Requirements | —                                                                                                                                                                                                                                                |
| Red if       | A successful merge changes the umbrella's body or labels — the placed umbrella's label line differs from the filed one.                                                                                                                          |
| Mutation     | Set a field on the umbrella before `renumberColumn` in `mergeTickets` (`harness/board/src/commands/write/merge.ts`).                                                                                                                             |
| Verified     | read, 2026-12-13; probed red 2026-12-13 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts -t "merges a group into its umbrella, retiring every member"`, the label line differs at `kanban-write.test.ts:828`) |
| Status       | tested                                                                                                                                                                                                                                           |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > merges a group into its umbrella,
  retiring every member"

### RISK-harness-board-34 — A comma- or quote-bearing label does not round-trip

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | A write/read cycle turns a comma- or quote-bearing label into corrupted text: `format` JSON-quotes each label, but `splitLabels` splits on every comma and `unquote` strips one quote layer without decoding the escape, so `labels: ["a,b"]` reads back as two labels (`"a` and `b"`) and `["a\"b"]` keeps the raw backslash. Every list filter, merge group and `size:*` check then reads the wrong label set. |
| Impact       | 3 (Moderate): a board write silently rewrites the ticket's label set; labels drive `list --labels`, merge grouping and the size guard, and `.devtool/` is untracked so the lost label has no git recovery; a hand edit recovers.                                                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): the extension can write such a label but its UI rarely offers one; a regression takes an edit to `splitLabels`.                                                                                                                                                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                           |
| Requirements | `REQ-harness-board-01`                                                                                                                                                                                                                                                                                                                                                                                           |
| Red if       | a write/read cycle turns `labels: ["a,b"]` into two labels, or `["a\"b"]` into a label carrying the raw backslash.                                                                                                                                                                                                                                                                                               |
| Mutation     | Restore `splitLabels`' plain `.split(',')` (`harness/board/src/model/frontmatter.ts`), so every comma splits and each piece keeps a quote layer.                                                                                                                                                                                                                                                                 |
| Verified     | probed (`pnpm --filter @repo/harness-board exec vitest run tests/unit/model.test.ts`, red at `toEqual(['a,b', 'a"b'])`), 2026-12-13                                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                           |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "round-trips a comma- and quote-bearing label
  (RISK-harness-board-34)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into
  its umbrella (RISK-harness-board-32 / RISK-harness-board-33) > keeps a comma-bearing label when it
  retires the member (RISK-harness-board-34)"

### RISK-harness-board-36 — The archived-done audit misses a Superseded-close ticket stranded in archived/

| Field        | Value                                                                                                                                                                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                              |
| Failure      | `hasClosingSection` in `harness/board/src/model/policy.ts` misses the `done`-only `## Superseded` heading, so `misplacedArchivedDoneRefusal` stays silent on an archived `done` ticket carrying a Superseded close instead of naming its expected `done/<id>.md`; `--audit --include-archive` reports clean on a ticket the live board cannot see. |
| Impact       | 3 (Moderate): a retired `done` ticket stays in `archived/` where the live board cannot see it, and the audit reports clean.                                                                                                                                                                                                                        |
| Likelihood   | 2 (Unlikely): one shared predicate guards the close; a regression takes an edit to `hasClosingSection`.                                                                                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                             |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                             |
| Red if       | an archived `done` ticket with `## Superseded` does not name its expected `done/<id>.md`.                                                                                                                                                                                                                                                          |
| Mutation     | Drop `bodyHasHeading(body, '## Superseded')` from the `done` branch of `hasClosingSection` (`harness/board/src/model/policy.ts`).                                                                                                                                                                                                                  |
| Verified     | probed 2026-12-15 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-audit.test.ts -t "flags an archived done ticket carrying a Superseded close"`, red at `expect(exit).toBe(1)` at `kanban-audit.test.ts:545`, expected 1 received 0)                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-harness-board-07) > flags an archived done ticket carrying a Superseded close"

### RISK-harness-board-37 — The archived-done audit flags the pre-rule exception as misplaced

| Field        | Value                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                  |
| Failure      | `misplacedArchivedDoneRefusal` in `harness/board/src/commands/audit.ts` treats every archived `done` ticket as misplaced, so the documented pre-rule exception — an archived `done` ticket with no recognized close — is reported as a defect expecting `done/<id>.md`; `--audit --include-archive` exits 1 on a ticket that is legitimately archived. |
| Impact       | 3 (Moderate): the documented exception is reported as a defect, so the audit is noisy on history and a reader must re-check the archived ticket; fixing the guard recovers.                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): one archived branch; a regression drops the shared predicate from `misplacedArchivedDoneRefusal`.                                                                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                                 |
| Red if       | the pre-rule archived exception is flagged — an archived `done` ticket with no recognized close names `done/<id>.md`.                                                                                                                                                                                                                                  |
| Mutation     | Make `misplacedArchivedDoneRefusal` flag every archived `done` ticket — drop its `hasClosingSection` guard (`harness/board/src/commands/audit.ts`).                                                                                                                                                                                                    |
| Verified     | probed 2026-12-15 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-audit.test.ts -t "does not flag the pre-rule archived exception"`, red at `expect(exit).toBe(0)` at `kanban-audit.test.ts:556`, expected 0 received 1)                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-harness-board-07) > does not flag the pre-rule archived exception"

### RISK-harness-board-38 — The default audit reads archived/ tickets

| Field        | Value                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                                                                      |
| Failure      | `auditClosedTickets` in `harness/board/src/commands/audit.ts` drops its archived filter, so the default `pnpm board audit` reads `archived/` as a live column and flags an archived `done` ticket carrying a recognized close as misplaced; a caller who passed no `--include-archive` gets a non-zero exit for history the listing skips. |
| Impact       | 3 (Moderate): the default audit reports history as defects and exits 1, naming `done/alpha-ticket.md` for an archived ticket; the output names the path and a fix to the filter recovers.                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): one filter; a regression removes it.                                                                                                                                                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                     |
| Red if       | the default audit reads `archived/` — `pnpm board audit` without `--include-archive` exits 1 naming `done/alpha-ticket.md`.                                                                                                                                                                                                                |
| Mutation     | Remove the `options.includeArchive \|\| ticket.folder !== 'archived'` filter in `auditClosedTickets` (`harness/board/src/commands/audit.ts`), so the default audit reads `archived/`.                                                                                                                                                      |
| Verified     | probed 2026-12-15 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-audit.test.ts -t "keeps archived/ out of the default audit"`, red at `expect(exit).toBe(0)` at `kanban-audit.test.ts:568`, expected 0 received 1)                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-harness-board-07) > keeps archived/ out of the default audit"

### RISK-harness-board-39 — `place --top` does not put the ticket first

| Field        | Value                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                   |
| Failure      | `insertionIndex` drops the `flags.top === true` branch, so `place <id> --top` does not resolve to index 0 and falls through to the missing-anchor refusal; the ticket is not placed first, and the caller sees a refusal for a valid `--top`.                                                           |
| Impact       | 3 (Moderate): `place --top` fails instead of moving the ticket to the queue head, so the caller's named position is not applied; the refusal is visible and retrying after a fix recovers.                                                                                                              |
| Likelihood   | 2 (Unlikely): one early return; a regression drops the branch.                                                                                                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                                                                  |
| Requirements | —                                                                                                                                                                                                                                                                                                       |
| Red if       | after `--top` the ticket is not first — `insertionIndex(others, { top: true })` is not 0.                                                                                                                                                                                                               |
| Mutation     | Drop the `flags.top === true` branch at `harness/board/src/model/order.ts:80-82`.                                                                                                                                                                                                                       |
| Verified     | probed 2026-12-15 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/model.test.ts -t "resolves each place form"`, red at `expect(insertionIndex(others, { top: true })).toBe(0)` at `model.test.ts:146`, throws `BoardError: place needs --top, --bottom, --before <id> or --after <id>.`) |
| Status       | tested                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "resolves each place form to its index and
  refuses a missing anchor (RISK-harness-board-09)"

### RISK-harness-board-40 — `place --bottom` does not put the ticket last

| Field        | Value                                                                                                                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                  |
| Failure      | `insertionIndex` drops the `flags.bottom === true` branch, so `place <id> --bottom` does not resolve to `others.length` and falls through to the missing-anchor refusal; the ticket is not placed last, and the caller sees a refusal for a valid `--bottom`.                                                          |
| Impact       | 3 (Moderate): `place --bottom` fails instead of moving the ticket to the end of the column, so the caller's named position is not applied; the refusal is visible and retrying after a fix recovers.                                                                                                                   |
| Likelihood   | 2 (Unlikely): one early return; a regression drops the branch.                                                                                                                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                                                                                 |
| Requirements | —                                                                                                                                                                                                                                                                                                                      |
| Red if       | after `--bottom` the ticket is not last — `insertionIndex(others, { bottom: true })` is not `others.length`.                                                                                                                                                                                                           |
| Mutation     | Drop the `flags.bottom === true` branch at `harness/board/src/model/order.ts:83-85`.                                                                                                                                                                                                                                   |
| Verified     | probed 2026-12-15 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/model.test.ts -t "resolves each place form"`, red at `expect(insertionIndex(others, { bottom: true })).toBe(others.length)` at `model.test.ts:147`, throws `BoardError: place needs --top, --bottom, --before <id> or --after <id>.`) |
| Status       | tested                                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "resolves each place form to its index and
  refuses a missing anchor (RISK-harness-board-09)"

### RISK-harness-board-41 — `place` accepts a missing anchor instead of refusing

| Field        | Value                                                                                                                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                       |
| Failure      | `insertionIndex` drops the `index === -1` throw, so an anchor absent from the column resolves to `-1` instead of refusing; `place <id> --before <missing>` accepts the absent anchor and puts the ticket at the wrong index rather than refusing with the missing-anchor message.                           |
| Impact       | 3 (Moderate): a mistyped or absent anchor silently places the ticket somewhere unintended instead of refusing, so the queue order changes without the caller naming a real ticket; the listing shows the wrong position and a correcting `place` recovers.                                                  |
| Likelihood   | 2 (Unlikely): one guard; a regression removes the throw.                                                                                                                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                                                                                                                                                           |
| Red if       | a missing anchor is accepted instead of refused — `insertionIndex(others, { before: 'zzz' }, 'zzz')` does not throw `No ticket "zzz" in that column`.                                                                                                                                                       |
| Mutation     | Remove the `index === -1` throw at `harness/board/src/model/order.ts:91-93`.                                                                                                                                                                                                                                |
| Verified     | probed 2026-12-15 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/model.test.ts -t "resolves each place form"`, red at `expect(() => insertionIndex(others, { before: 'zzz' }, 'zzz')).toThrow('No ticket "zzz" in that column')` at `model.test.ts:150`, returned `-1` instead of throwing) |
| Status       | tested                                                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `harness/board/tests/unit/model.test.ts` — "resolves each place form to its index and
  refuses a missing anchor (RISK-harness-board-09)"

### RISK-harness-board-42 — `pnpm board` runs TypeScript source instead of the compiled shared CLI

| Field        | Value                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                          |
| Failure      | The root `board` script runs `harness/board/src/cli.ts` through Node type stripping instead of building `harness/dist/cli.js` with `build:cli` and running it, so the root command executes untypechecked source rather than the tool's compiled entry. |
| Impact       | 3 (Moderate): the root command runs source the tool build never checked; a type error reaches runtime, and a build or engine change breaks the launch; fixing the script and rebuilding recovers.                                                       |
| Likelihood   | 2 (Unlikely): the script is one literal command; an edit reverting it is the trigger.                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                  |
| Requirements | `REQ-harness-board-04`                                                                                                                                                                                                                                  |
| Red if       | The root `board` script names a `.ts` path, omits `build:cli`, or runs a product `dist` entry instead of `harness/dist/cli.js`.                                                                                                                         |
| Mutation     | Change root `package.json`'s `board` script back to `node harness/board/src/cli.ts`, so `runs the compiled CLI from the shared folder, not a .ts source` reds.                                                                                          |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                  |

**Tests**

- unit — `harness/board/tests/unit/board-script.test.ts` — "pnpm board launch > runs the compiled
  CLI from the shared folder, not a `.ts` source"
- unit - `harness/conformance/tests/tool-dist.test.ts` - "the shared harness/dist folder > the root
  board script builds @repo/harness-board and runs harness/dist/cli.js"

### RISK-harness-board-43 — The compiled board entry fails to list or dispatch through the root command

| Field        | Value                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                               |
| Failure      | The board's compiled `harness/dist/cli.js` entry is missing or miswired, so `pnpm board list` or `pnpm board move` fails or dispatches nothing through the root command even though the script points at the entry. |
| Impact       | 4 (Major): the root command surface cannot list or move a ticket; fixing the build config and rebuilding recovers.                                                                                                  |
| Likelihood   | 2 (Unlikely): the tsdown config declares one entry today; a config edit or a broken build reaches it.                                                                                                               |
| Tier         | high                                                                                                                                                                                                                |
| Requirements | `REQ-harness-board-04`                                                                                                                                                                                              |
| Red if       | `pnpm board list` or `pnpm board move` exits non-zero, or writes the wrong status, through the compiled CLI.                                                                                                        |
| Mutation     | Point the tsdown entry at a missing or non-CLI source in `harness/board/tsdown.config.ts`, so the compiled CLI is absent or empty and both launch cases red.                                                        |
| Verified     | read, 2026-12-15                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                              |

**Tests**

- unit — `harness/board/tests/unit/board-script.test.ts` — "pnpm board launch > lists under the new
  root command"
- unit — `harness/board/tests/unit/board-script.test.ts` — "pnpm board launch > dispatches `--help`
  and `move` through the compiled CLI"

### RISK-harness-board-44 — The board build cleans or leaves the shared `harness/dist` folder

| Field        | Value                                                                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                                                                                                                                                                   |
| Failure      | `harness/board/tsdown.config.ts` omits the shared `HARNESS_OUT_DIR` (`../../harness/dist`) outDir, sets `clean: true`, or adds a second output, or the manifest adds another build script, so a board build writes outside the shared `harness/dist/` or deletes another harness entry or one a live process is loading. |
| Impact       | 4 (Major): the root command surface cannot run another tool until it is rebuilt, and a live process can lose the entry it is loading; a config fix and rebuild recover.                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the one board config passes `HARNESS_OUT_DIR` and declares no clean today; a config or manifest edit reaches it.                                                                                                                                                                                           |
| Tier         | high                                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-harness-board-04`                                                                                                                                                                                                                                                                                                   |
| Red if       | The board config omits the shared `HARNESS_OUT_DIR` (`../../harness/dist`) outDir, sets `clean: true`, declares a second entry, names `dist-wait`, or the board manifest declares a build script other than `build:cli`.                                                                                                 |
| Mutation     | Set `clean: true` in `harness/board/tsdown.config.ts`, so the board-script case `the board config targets harness/dist without a clean` and the tool-dist case `the board config emits to harness/dist without a clean` red.                                                                                             |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                         |
| Status       | partial                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `harness/board/tests/unit/board-script.test.ts` — "pnpm board launch > the board config
  targets harness/dist without a clean"
- unit - `harness/conformance/tests/tool-dist.test.ts` - "the shared harness/dist folder > the board
  config emits to harness/dist without a clean"

### RISK-harness-board-45 — A second open coverage handoff is accepted on the origin ticket

| Field        | Value                                                                                                                                                                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                          |
| Failure      | `openCoverageHandoff` in `harness/board/src/commands/coverage-handoff.ts` drops the already-open refusal, so a second `open` on a ticket that already has an open `### Coverage handoff <id> — open` record or the `coverage-handoff` label exits 0 and appends a duplicate record, leaving one origin ticket with two open coverage handoffs. |
| Impact       | 3 (Moderate): the ticket carries two open handoff records and one label, so a reader or resolver sees an ambiguous state; a hand edit removes the duplicate and retrying after a fix recovers.                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): the open guard is one check in `openCoverageHandoff`; a regression removes it.                                                                                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                         |
| Requirements | `REQ-harness-board-05`                                                                                                                                                                                                                                                                                                                         |
| Red if       | a second open on a ticket with an open coverage handoff exits 0.                                                                                                                                                                                                                                                                               |
| Mutation     | Drop the already-open refusal from `openCoverageHandoff` in `harness/board/src/commands/coverage-handoff.ts`.                                                                                                                                                                                                                                  |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                                                                                         |

**Tests**

- unit — `harness/board/tests/unit/kanban-coverage-handoff.test.ts` — "refuses a second open
  coverage handoff, a missing field and an unknown ticket"

### RISK-harness-board-46 — The audit reports an abandoned `## Wontfix` ticket instead of skipping it

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Failure      | `auditClosedTickets` in `harness/board/src/commands/audit.ts` does not skip a `done` ticket closed with the unfenced `## Wontfix` heading (the skip guard is removed, or `isAbandonedWontfix` in `harness/board/src/model/policy.ts` stops recognizing the heading), so the audit reports the abandoned ticket's cited gate records (foreign, drifted or undiscussed) and, under `--include-archive`, its archived placement instead of reporting clean; `pnpm board audit` exits 1 on a ticket the owner's rule says never flags. |
| Impact       | 3 (Moderate): an abandoned ticket fails the orchestrator's preflight audit and blocks the round on work nobody will do; the output names the ticket or its path, and a skip or heading fix recovers.                                                                                                                                                                                                                                                                                                                               |
| Likelihood   | 2 (Unlikely): the skip is one guard in the audit loop; a regression removes it or edits the heading predicate.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Red if       | a `done` ticket carrying the unfenced `## Wontfix` heading with a cited foreign or drifted record, or archived under `--include-archive`, makes `pnpm board audit` exit non-zero.                                                                                                                                                                                                                                                                                                                                                  |
| Mutation     | Remove the `isAbandonedWontfix` `continue` at the top of the `auditClosedTickets` loop (`harness/board/src/commands/audit.ts`).                                                                                                                                                                                                                                                                                                                                                                                                    |
| Verified     | probed 2026-12-19 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-audit.test.ts -t "Wontfix"`, red at `expect(exit).toBe(0)` at `kanban-audit.test.ts:515`, `:586` and `:605`, expected 0 received 1)                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit gate records > skips a
  done Wontfix ticket's cited gate records"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-harness-board-07) > does not flag an archived done ticket carrying a Wontfix close"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-harness-board-07) > skips an archived Wontfix ticket carrying a foreign citation"

### RISK-harness-board-47 — A `done` ticket's cited record still fails the audit when its tree drifted after close

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Failure      | `citationRefusals` in `harness/board/src/commands/audit.ts` compares a `done` ticket's cited gate record's `treePaths`/`untracked` maps against the checkout after a post-close ledger write or commit, so `pnpm board audit` exits 1 naming a closed ticket whose record is history; a carry-forward coverage handoff resolved after close (or any later tracked write) makes a clean `done` ticket fail admission-time drift checks it should no longer face. |
| Impact       | 3 (Moderate): the orchestrator's preflight audit fails on a closed ticket after ordinary post-close ledger writes, so the round stops and the ticket looks stale; a hand prune or a code fix recovers.                                                                                                                                                                                                                                                          |
| Likelihood   | 2 (Unlikely): the status guard is one check before the drift block; a regression removes it.                                                                                                                                                                                                                                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-harness-board-06`                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Red if       | a `done` ticket cites its own existing record whose `treePaths` or `untracked` map drifted after close and `pnpm board audit` exits non-zero.                                                                                                                                                                                                                                                                                                                   |
| Mutation     | Drop the `if (ticket.status !== 'owner-review') return []` guard before the drift block in `citationRefusals` (`harness/board/src/commands/audit.ts`).                                                                                                                                                                                                                                                                                                          |
| Verified     | probed 2026-12-20 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-audit.test.ts`, red before the guard at `expect(exit).toBe(0)` at `kanban-audit.test.ts:481`, expected 0 received 1; green after, 45 passed)                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit gate records > passes a
  done ticket whose cited record drifted after close"

### RISK-harness-board-48 — The audit skips an `owner-review` ticket carrying only a `## Wontfix` heading

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Failure      | `isAbandonedWontfix` in `harness/board/src/model/policy.ts` returns true for an `owner-review` ticket after its `status === 'done'` guard is dropped, so `auditClosedTickets` in `harness/board/src/commands/audit.ts` skips an owner-review ticket that carries only `## Wontfix` and no review section; `pnpm board audit` exits 0 instead of refusing it, and the owner's admission column holds an unreviewed ticket the audit certifies clean. |
| Impact       | 3 (Moderate): an unreviewed owner-review ticket passes the orchestrator's preflight audit instead of being flagged; the body shows only the Wontfix heading, so the owner can send it back or add a review, and the predicate fix recovers.                                                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): the `status === 'done'` guard is one term in `isAbandonedWontfix`; a regression takes its removal.                                                                                                                                                                                                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Red if       | `pnpm board audit` exits 0 for an `owner-review` ticket whose only close heading is `## Wontfix`, or `isAbandonedWontfix('owner-review', '## Wontfix …')` is true.                                                                                                                                                                                                                                                                                  |
| Mutation     | Drop the `status === 'done'` guard in `isAbandonedWontfix` — return `bodyHasHeading(body, '## Wontfix')` (`harness/board/src/model/policy.ts`).                                                                                                                                                                                                                                                                                                     |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                              |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit gate records > still
  refuses an owner-review ticket carrying only a Wontfix heading"
- unit — `harness/board/tests/unit/model.test.ts` — "treats a done-only Wontfix heading as
  abandoned"

### RISK-harness-board-49 — The audit skips a `## Superseded` ticket when abandonment matches Superseded

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | `isAbandonedWontfix` in `harness/board/src/model/policy.ts` matches the `## Superseded` close as well as `## Wontfix`, so `auditClosedTickets` in `harness/board/src/commands/audit.ts` skips a `done` ticket retired with `## Superseded`; the audit stops naming an archived Superseded ticket as misplaced and ignores its cited gate records, reporting clean on a ticket that is a recognized close. |
| Impact       | 3 (Moderate): an archived merged member is never reported as misplaced and a Superseded ticket's foreign or drifted gate record slips through the preflight audit; the ticket stays on the board and a predicate fix recovers.                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): `isAbandonedWontfix` names only the Wontfix heading today; a regression takes one added `bodyHasHeading(body, '## Superseded')` term.                                                                                                                                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | `pnpm board audit --include-archive` exits 0 for an archived `done` ticket carrying `## Superseded`, or `isAbandonedWontfix('done', '## Superseded …')` is true.                                                                                                                                                                                                                                          |
| Mutation     | Extend `isAbandonedWontfix` to match `## Superseded` as well — `status === 'done' && (bodyHasHeading(body, '## Wontfix') \|\| bodyHasHeading(body, '## Superseded'))` (`harness/board/src/model/policy.ts`).                                                                                                                                                                                              |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-harness-board-07) > flags an archived done ticket carrying a Superseded close"
- unit — `harness/board/tests/unit/model.test.ts` — "treats a done-only Wontfix heading as
  abandoned"

### RISK-harness-board-50 — A `wontfix` label without the heading abandons the ticket

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | If abandonment keys on the `wontfix` label instead of the unfenced `## Wontfix` heading, `auditClosedTickets` in `harness/board/src/commands/audit.ts` skips a `done` ticket carrying only the label, hiding its missing review section or its foreign, drifted or undiscussed cited gate record; `pnpm board audit` exits 0 on a ticket the heading rule still audits. |
| Impact       | 3 (Moderate): the preflight audit certifies a ticket clean while its closing state or cited gate record is unchecked; the output names nothing, and a predicate or label-check fix recovers.                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): the audit skip reads the heading today; a label-keyed skip is one added `labels.includes('wontfix')` condition.                                                                                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                                                  |
| Red if       | a `done` ticket carrying the `wontfix` label but no `## Wontfix` heading, with no review section or a foreign cited gate record, makes `pnpm board audit` exit 0 instead of non-zero.                                                                                                                                                                                   |
| Mutation     | Add `ticket.labels.includes('wontfix')` to the skip condition in `auditClosedTickets` (`harness/board/src/commands/audit.ts`) — skip a labelled ticket even without the heading.                                                                                                                                                                                        |
| Verified     | read, 2026-12-20; probed (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-audit.test.ts -t "still audits a done ticket carrying only the wontfix label"` with `ticket.labels.includes('wontfix')` added to the skip, red at `kanban-audit.test.ts:602`, expected 1 received 0), 2026-12-20                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit gate records > still
  audits a done ticket carrying only the wontfix label"

### RISK-harness-board-51 — `owner-review` admits a `## Wontfix` close only after both `status === 'done'` guards are dropped

| Field        | Value                                                                                                                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                               |
| Failure      | A `## Wontfix` close enters `owner-review` with no `## Dev lead review` once both `status === 'done'` guards are dropped — the outer guard in `hasClosingSection` and `isAbandonedWontfix`'s own guard — so the owner's admission column receives a ticket nobody reviewed; the two-owner delegation means no single edit admits it today.                   |
| Impact       | 3 (Moderate): a ticket enters the owner's column with no review recorded, so the owner decides on an unchecked change or sends it back; the body shows the Wontfix close, so the miss is visible and a review recovers it.                                                                                                                                   |
| Likelihood   | 1 (Remote): both `status === 'done'` guards in `harness/board/src/model/policy.ts` must be removed together; dropping either alone leaves the refusal in place.                                                                                                                                                                                              |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-harness-board-03`                                                                                                                                                                                                                                                                                                                                       |
| Red if       | `owner-review` admits a body whose only close is `## Wontfix` after both `status === 'done'` guards are removed — `hasClosingSection('owner-review', '## Wontfix — stamp')` is true only with `policy.ts:40` and `:29` dropped together.                                                                                                                     |
| Mutation     | Drop both `status === 'done'` guards: `hasClosingSection`'s guard at `harness/board/src/model/policy.ts:40` and `isAbandonedWontfix`'s guard at `:29`; neither guard alone admits the Wontfix close. No test guards the clause after the `owner-review` Wontfix assertion was deleted from `model.test.ts` (2026-12-21).                                     |
| Verified     | read, 2026-12-21 (the `owner-review` Wontfix assertion at `model.test.ts:168` was deleted by `board-narrow-the-clo-f0523b0b17`, done 2026-12-21, leaving this `low_risk` clause unguarded); probed 2026-12-20 (both `policy.ts:40` and `:29` guards dropped, red at the then-`:168` assertion, expected true to be false; either guard alone left it green). |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                                     |

**Tests**

### RISK-harness-board-52 — An unsigned `dep-review` ticket enters `to-plan`, merges or is not reported by the audit

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | `isUnsignedDependency` in `harness/board/src/model/policy.ts` stops flagging a ticket carrying `dep-review` without `dep-signoff`, so `move`/`new --status to-plan` admit it, `merge` retires it as member or umbrella, `merge-candidates` offers it, and `pnpm board audit` reports clean on one in `to-plan` or `todo`. Both doors to `to-plan`, the merge and the advisory report disagree with the dependency readiness rule, and an unsigned dependency ticket is worked before the dependency-auditor signs it off. |
| Impact       | 3 (Moderate): an unsigned dependency ticket is worked or merged before sign-off, and the audit that exists to catch a bypass certifies it clean; the ticket is still visible on the board and demoting it to `to-analyze` recovers.                                                                                                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): the label pair is read through one predicate shared by all four call sites and the audit; a regression takes one edit to `isUnsignedDependency`.                                                                                                                                                                                                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-harness-board-07`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | a `move` or `new --status to-plan` accepts a ticket carrying `dep-review` without `dep-signoff`, a merge of one exits 0, `merge-candidates` lists it, or `pnpm board audit` exits 0 for one in `to-plan` or `todo`.                                                                                                                                                                                                                                                                                                       |
| Mutation     | Return `false` from `isUnsignedDependency` in `harness/board/src/model/policy.ts`, so no guard recognizes an unsigned `dep-review` ticket.                                                                                                                                                                                                                                                                                                                                                                                |
| Verified     | probed 2026-12-30 (`pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-write.test.ts tests/unit/kanban-audit.test.ts -t "RISK-harness-board-52"`, red on the new guard cases, green after), 2026-12-30                                                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board dependency sign-off guards
  (RISK-harness-board-52) > refuses a move into to-plan with dep-review and no dep-signoff
  (RISK-harness-board-52)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board dependency sign-off guards
  (RISK-harness-board-52) > refuses new --status to-plan with dep-review and no dep-signoff, writing
  nothing (RISK-harness-board-52)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board dependency sign-off guards
  (RISK-harness-board-52) > refuses a merge with an unsigned dep-review member, leaving the board
  bytes unchanged (RISK-harness-board-52)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board dependency sign-off guards
  (RISK-harness-board-52) > refuses a merge with an unsigned dep-review umbrella, leaving the board
  bytes unchanged (RISK-harness-board-52)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board dependency sign-off guards
  (RISK-harness-board-52) > excludes an unsigned dep-review ticket from merge-candidates and
  includes the signed one (RISK-harness-board-52)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit dependency sign-off
  bypass (RISK-harness-board-52) > fails a to-plan ticket carrying dep-review without dep-signoff,
  naming the ticket (RISK-harness-board-52)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit dependency sign-off
  bypass (RISK-harness-board-52) > fails a todo ticket carrying dep-review without dep-signoff,
  naming the ticket (RISK-harness-board-52)"

### RISK-harness-board-53 — `--help` omits a registered command

| Field        | Value                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                   |
| Failure      | `--help` omits a registered command because a `commandSummaries()` line is dropped from `globalUsage`, so a shipped command is undiscoverable.   |
| Impact       | 3 (Moderate): a shipped command is unavailable to the caller, who cannot discover it and gets no cue but the missing row; a usage edit fixes it. |
| Likelihood   | 2 (Unlikely): the usage table is one expression over the registry; a dropped summary line reaches it.                                            |
| Tier         | medium                                                                                                                                           |
| Requirements | `REQ-harness-board-04`                                                                                                                           |
| Red if       | `--help` does not list a registered command — the output lacks `list`.                                                                           |
| Mutation     | Drop the `...commandSummaries()` line from `globalUsage` (`harness/board/src/cli.ts`); the `--help` case reds.                                   |
| Verified     | read, 2026-12-30                                                                                                                                 |
| Status       | tested                                                                                                                                           |

**Tests**

- unit — `harness/board/tests/unit/registry.test.ts` — "exits 0 for --help and lists the registered
  commands"

### RISK-harness-board-54 — A coverage-handoff write relocates a non-canonical origin ticket

| Field        | Value                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                        |
| Failure      | `open` or `resolve` writes a non-canonical ticket at its canonical path instead of refusing, moving archived history into `done/`.                           |
| Impact       | 3 (Moderate): history moves out of `archived/` on a hand-off write; a hand move back recovers.                                                               |
| Likelihood   | 2 (Unlikely): the canonical-origin guard is one check in each write path; a regression removes it.                                                           |
| Tier         | medium                                                                                                                                                       |
| Requirements | `REQ-harness-board-05`                                                                                                                                       |
| Red if       | `open` or `resolve` on an archived ticket exits 0 or writes its canonical path.                                                                              |
| Mutation     | Make `assertCanonicalOrigin` return before its check (`harness/board/src/commands/coverage-handoff.ts:160-172`), or drop its two calls at `:224` and `:305`. |
| Verified     | read, 2026-12-30                                                                                                                                             |
| Status       | tested                                                                                                                                                       |

**Tests**

- unit — `harness/board/tests/unit/kanban-coverage-handoff.test.ts` — "leaves the origin ticket path
  unchanged and refuses a non-canonical ticket without relocating it"

### RISK-harness-board-55 — A signed `dep-review` ticket is refused or excluded

| Field        | Value                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                       |
| Failure      | `isUnsignedDependency` treats a `dep-review` ticket with `dep-signoff` as unsigned, so `move`, `new`, `merge` and the advisory exclude a signed ticket.     |
| Impact       | 3 (Moderate): a signed dependency ticket cannot be planned or merged; removing the bad predicate and retrying recovers.                                     |
| Likelihood   | 2 (Unlikely): the label check is one predicate shared by all call sites; a regression edits it.                                                             |
| Tier         | medium                                                                                                                                                      |
| Requirements | `REQ-harness-board-07`                                                                                                                                      |
| Red if       | A `to-plan` move, `new`, or merge of a ticket carrying both `dep-review` and `dep-signoff` is refused or excluded.                                          |
| Mutation     | `isUnsignedDependency` returns `labels.includes('dep-review')` (ignores `dep-signoff`) in `harness/board/src/model/policy.ts`; the signed-ticket cases red. |
| Verified     | read, 2026-12-30                                                                                                                                            |
| Status       | tested                                                                                                                                                      |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board dependency sign-off guards
  (RISK-harness-board-52) > moves into to-plan when move --labels adds dep-signoff
  (RISK-harness-board-52)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board dependency sign-off guards
  (RISK-harness-board-52) > accepts new --status to-plan with both dep-review and dep-signoff
  (RISK-harness-board-52)"
- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board dependency sign-off guards
  (RISK-harness-board-52) > leaves a to-plan move carrying both dep-review and dep-signoff
  unaffected (RISK-harness-board-52)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit dependency sign-off
  bypass (RISK-harness-board-52) > passes a to-plan ticket carrying both dep-review and dep-signoff
  (RISK-harness-board-52)"

### RISK-harness-board-56 — An ordinary ticket is refused as unsigned

| Field        | Value                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                        |
| Failure      | `isUnsignedDependency` treats a ticket with neither dependency label as unsigned, so every ordinary `to-plan` move or new is refused and the audit flags it. |
| Impact       | 4 (Major): all ordinary planning moves are blocked; reverting the predicate recovers.                                                                        |
| Likelihood   | 2 (Unlikely): the label check is one predicate shared by all call sites; a regression edits it.                                                              |
| Tier         | high                                                                                                                                                         |
| Requirements | `REQ-harness-board-07`                                                                                                                                       |
| Red if       | A `to-plan` move of a ticket carrying neither `dep-review` nor `dep-signoff` is refused, or the audit fails it.                                              |
| Mutation     | `isUnsignedDependency` returns `!labels.includes('dep-signoff')` in `harness/board/src/model/policy.ts`; the plain-ticket cases red.                         |
| Verified     | read, 2026-12-30                                                                                                                                             |
| Status       | tested                                                                                                                                                       |

**Tests**

- unit — `harness/board/tests/unit/kanban-write.test.ts` — "pnpm board dependency sign-off guards
  (RISK-harness-board-52) > leaves a to-plan move with neither dependency label unaffected
  (RISK-harness-board-52)"
- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit dependency sign-off
  bypass (RISK-harness-board-52) > passes a to-plan ticket carrying neither dependency label
  (RISK-harness-board-52)"

### RISK-harness-board-57 — The audit flags a done ticket for unsigned dependency review

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                   |
| Failure      | The audit's unsigned-dependency check extends to `done/` tickets, so a delivered ticket carrying `dep-review` without `dep-signoff` is reported as a bypass.            |
| Impact       | 3 (Moderate): a closed ticket is reported as a live bypass; skipping the finding or re-delivering recovers.                                                             |
| Likelihood   | 2 (Unlikely): the audit scopes the check to live columns; an edit drops the scope.                                                                                      |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-harness-board-07`                                                                                                                                                  |
| Red if       | `pnpm board audit` fails a `done/` ticket carrying `dep-review` without `dep-signoff`.                                                                                  |
| Mutation     | Drop the `status === 'to-plan'` / `status === 'todo'` scoping in the audit's unsigned check (`harness/board/src/commands/audit.ts:138-146`); the done-ticket case reds. |
| Verified     | read, 2026-12-30                                                                                                                                                        |
| Status       | tested                                                                                                                                                                  |

**Tests**

- unit — `harness/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit dependency sign-off
  bypass (RISK-harness-board-52) > does not check a done ticket carrying dep-review without
  dep-signoff (RISK-harness-board-52)"
