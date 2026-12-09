# Risks — tool-board (`@repo/tool-board`)

The source-run board CLI: the frontmatter model, the one order comparator, the closing-column policy
and the command registry. The behaviours are pinned from this tool's own unit tier; the former root
rows now live here as the tool's dated entries.

Medium+ totals: 8 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                 | Tier   | Kind           | Status |
| -------------------- | ------ | -------------- | ------ |
| `RISK-tool-board-01` | high   | model          | tested |
| `RISK-tool-board-02` | high   | model          | tested |
| `RISK-tool-board-03` | medium | test-integrity | tested |
| `RISK-tool-board-04` | high   | test-integrity | tested |
| `RISK-tool-board-05` | high   | model          | tested |
| `RISK-tool-board-06` | high   | model          | tested |
| `RISK-tool-board-07` | medium | model          | tested |
| `RISK-tool-board-08` | medium | test-integrity | tested |

### RISK-tool-board-01 — The frontmatter model or the order comparator drifts

| Field        | Value                                                                                                                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                              |
| Failure      | `readTicket`/`serialize` drops a field or revives a present-but-empty `order`, so a move rewrites a ticket's frontmatter or a ticket loses its queue position; or `compareOrder` reads a numeric or fixed-width key by `localeCompare`, so a `place`/`merge` renumber and the queue read disagree. |
| Impact       | 4 (Major): the board's queue or a ticket's stored fields are wrong and silent, and `.devtool/` is untracked so the lost value has no git recovery; a hand `place` or a re-file recovers.                                                                                                           |
| Likelihood   | 2 (Unlikely): the round-trip and the three comparator cases are small and pinned; a regression takes an edit to `readTicket`, `serialize` or `compareOrder`.                                                                                                                                       |
| Tier         | high                                                                                                                                                                                                                                                                                               |
| Requirements | `REQ-tool-board-01`, `REQ-tool-board-02`                                                                                                                                                                                                                                                           |
| Red if       | A quoted label list or bare `null` does not round-trip, a present-but-empty `order:` is kept, `compareOrder('2', '10')` is not less than 0, `compareOrder('a0A', 'a0a')` is not less than 0, or a missing key sorts before a present one.                                                          |
| Mutation     | Keep a present-but-empty `order` in `readTicket` (`tools/board/src/model/frontmatter.ts`), stop quoting the label list in `format`, or use `localeCompare` in `compareOrder` (`tools/board/src/model/order.ts`).                                                                                   |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `tools/board/tests/unit/model.test.ts` — "round-trips a quoted label list and bare null
  byte-for-byte"
- unit — `tools/board/tests/unit/model.test.ts` — "drops a present-but-empty order key"
- unit — `tools/board/tests/unit/model.test.ts` — "compares all-digit keys numerically"
- unit — `tools/board/tests/unit/model.test.ts` — "precedes a lower-case key with an upper-case one"
- unit — `tools/board/tests/unit/model.test.ts` — "sorts a missing key last"

### RISK-tool-board-02 — The closing policy admits or refuses the wrong close

| Field        | Value                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                               |
| Failure      | `closingRefusal`/`hasClosingSection` accepts a `done` move with no review section, accepts `## Wontfix`/`## Superseded` in `owner-review` where only a review section admits, or treats a heading inside a fenced block as a close. |
| Impact       | 4 (Major): an unreviewed ticket reaches a closing column or a legitimate close is refused; the audit that exists to catch the writer's blind spot certifies the wrong answer.                                                       |
| Likelihood   | 2 (Unlikely): one shared predicate, pinned by the four policy cases.                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                |
| Requirements | `REQ-tool-board-03`                                                                                                                                                                                                                 |
| Red if       | `closingRefusal` returns undefined for a `done` body with no review section, `hasClosingSection('owner-review', '## Wontfix — stamp')` is true, or a fenced `## Wontfix`/`## Superseded` is read as a close.                        |
| Mutation     | Ignore the fenced-block strip in `bodyHasHeading`, or drop the `status === 'done'` guard in `hasClosingSection` (`tools/board/src/model/policy.ts`).                                                                                |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                              |

**Tests**

- unit — `tools/board/tests/unit/model.test.ts` — "refuses a done move with no review section"
- unit — `tools/board/tests/unit/model.test.ts` — "admits a done move with a review heading"
- unit — `tools/board/tests/unit/model.test.ts` — "accepts Wontfix and Superseded for done only"
- unit — `tools/board/tests/unit/model.test.ts` — "does not read a heading inside a fenced block as
  a close"

### RISK-tool-board-03 — The command registry cannot reach a registered command

| Field        | Value                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                      |
| Failure      | `runCli` exits 0 on an unknown command, `--help` omits a registered command, or a command module the registry names is not reachable through the dispatcher, so `pnpm board <command>` exits 0 while doing nothing. |
| Impact       | 3 (Moderate): an agent reads an empty or stale listing as the board's answer; the recovery is to notice the command never ran and re-run it.                                                                        |
| Likelihood   | 2 (Unlikely): the registry is a small table; the trigger is a missing entry or a removed refusal branch.                                                                                                            |
| Tier         | medium                                                                                                                                                                                                              |
| Requirements | `REQ-tool-board-04`                                                                                                                                                                                                 |
| Red if       | `pnpm board <unknown>` exits 0, `--help` does not list a registered command, or a registered command's name resolves to no module.                                                                                  |
| Mutation     | Return 0 from the unknown-command branch in `runCli` (`tools/board/src/cli.ts`), or remove `listCommand` from `COMMANDS` (`tools/board/src/registry.ts`).                                                           |
| Verified     | read, 2026-12-09                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                              |

**Tests**

- unit — `tools/board/tests/unit/registry.test.ts` — "exits 2 and names the command it cannot
  dispatch"
- unit — `tools/board/tests/unit/registry.test.ts` — "exits 0 for --help and lists the registered
  commands"
- unit — `tools/board/tests/unit/registry.test.ts` — "reaches the list command through the
  dispatcher"

### RISK-tool-board-04 — The closing-column review rule is unenforced by any test

| Field        | Value                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | `closingRefusal` (shared by `pnpm board move` and `pnpm board audit`) accepts a ticket body with no `## Dev lead review` heading (and, for `done`, neither `## Wontfix` nor `## Superseded`), so a ticket reaches `done/` or `owner-review` with nobody recorded as having checked it; the audit that exists to catch the writer's blind spot certifies the close. |
| Impact       | 4 (Major): an unreviewed change is admitted as done; the only repair is to reopen and review it by hand, and the board's evidence chain says it was checked.                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): the rule is correct today; the failure is a regression in `tools/board/src/model/policy.ts` or a closing column keyed on the wrong field.                                                                                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                               |
| Requirements | `REQ-tool-board-03`                                                                                                                                                                                                                                                                                                                                                |
| Red if       | `--audit` exits 0 for a `done/` or `owner-review` ticket whose body carries no `## Dev lead review` (and no `## Wontfix` or `## Superseded` for done), or `move`/`new --status done` accepts one.                                                                                                                                                                  |
| Mutation     | Make `closingRefusal` return `undefined` (or `bodyHasHeading` return `true`) regardless of the body.                                                                                                                                                                                                                                                               |
| Verified     | read, 2026-12-02                                                                                                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "fails a done ticket whose body has no
  review section, naming the ticket"
- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "fails an owner-review ticket whose body
  has no review section, naming the ticket"
- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "fails when the only review heading sits
  inside a fenced block"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "refuses a review ticket with no review
  section, leaving it in place"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "allows a Wontfix to move into done"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "refuses a Wontfix into owner-review, where
  only a review section admits"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "refuses a new ticket into done with no
  review section, writing nothing" (generated for done and owner-review)

### RISK-tool-board-05 — A merge places the umbrella and retires a member in two steps

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Failure      | `mergeTickets()` moves the umbrella or commits a member before every member, label, Preconditions and relocation-target check has passed, or runs the placement outside `withBoardLock`; a refused merge then leaves the umbrella moved or a member already in `done/`, and a half-merge dispatches both the umbrella and the retired copy next round with no rollback because `.devtool/` is untracked. A stray or duplicate `done/<member>.md` that `readAll()` hides makes `commit()` refuse after `renumberColumn()` has written when the target path is not checked first. |
| Impact       | 4 (Major): the board no longer reflects the merge the analyzer intended, and the duplicated work is hand-repaired; a member retired without the `## Superseded` heading would also fail the closing-column audit and keep the group split.                                                                                                                                                                                                                                                                                                                                      |
| Likelihood   | 2 (Unlikely): the validate-before-write order and the single lock are the only guards, and the command is explicit and new.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Requirements | `REQ-tool-board-03`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Red if       | A refused merge exits non-zero but changes a `.md` file (umbrella moved, or a member in `done/`), a successful merge leaves a member outside `done/` without the `## Superseded` heading and `superseded` label, or the umbrella's body or labels change; or `--audit` refuses a `done` ticket whose only close section is `## Superseded`.                                                                                                                                                                                                                                     |
| Mutation     | Return early from `assertMergeMember` (dropping the member status/size check) so a refused merge proceeds to its writes, or remove `bodyHasHeading(body, '## Superseded')` from the `done` branch of `hasClosingSection` in `tools/board/src/model/policy.ts`; the no-op refusal case or the Superseded audit case reds.                                                                                                                                                                                                                                                        |
| Verified     | probe (vitest kanban-write merge refusal and kanban-audit Superseded cases, mutation red then restored green, 2026-12-05)                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-tool-board-05) > merges a group into its umbrella, retiring every member"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-tool-board-05) > refuses a member sized m, writing nothing"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-tool-board-05) > refuses a missing umbrella, writing nothing"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-tool-board-05) > refuses an umbrella that is not size:m, writing nothing"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-tool-board-05) > refuses a member named in another ticket's Preconditions, writing
  nothing"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-tool-board-05) > refuses a duplicate member, writing nothing"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-tool-board-05) > refuses the umbrella listed as its own member, writing nothing"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-tool-board-05) > refuses a member whose done/ target already exists, writing
  nothing"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-tool-board-05) > merges when a member is named only inside a fenced Preconditions
  example"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board merge retires a group into its
  umbrella (RISK-tool-board-05) > waits for a held lock before merging"
- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit accepts a Superseded
  close (RISK-tool-board-05) > accepts a done ticket with a Superseded heading"
- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit accepts a Superseded
  close (RISK-tool-board-05) > still refuses a done ticket with no review section at all"

### RISK-tool-board-06 — A writer renumber and the queue read order keys by different rules

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Failure      | `tools/board/src/model/order.ts` sorts `order` with `localeCompare` in `compareTicketOrder`/`compareOrder`, the `mergeTickets` anchor filter in `tools/board/src/commands/write/merge.ts` and `nextOrder`, while `tools/board/src/board/read.ts` reads with the shared `compareOrder` rule (all-digit keys numerically, a missing key last, everything else by code unit). A numeric key the extension can write or the fixed-width `keyOf` output with both cases is then renumbered one way and read another, so `place`/`merge` put a ticket at a position `--stage <column> --limit 1` does not call next, and `new` allocates after the wrong maximum. A present-but-empty `order:` / `order: null` / `order: ~` is read as `''`, the string `"null"` or the string `"~"` by `tools/board/src/model/frontmatter.ts`'s `readTicket()` while `loadTicket()` in `tools/board/src/board/read.ts` drops the key, so the same key-vs-missing divergence moves the `place`/`merge` head and the `--stage <column> --limit 1` head apart. |
| Impact       | 4 (Major): the queue order decides which ticket is worked next, and the disagreement is silent because both halves succeed; recovery is a hand `place` pass.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Likelihood   | 2 (Unlikely): a live column rarely holds a lowercase or numeric key, but `keyOf` emits `a0A`/`a0a` at 37 tickets and the extension can write a numeric key; one comparator edit reaches every site.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Requirements | `REQ-tool-board-01`, `REQ-tool-board-02`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Red if       | A numeric pair (`2`, `10`) or a fixed-width pair (`a0A`, `a0a`) lands at a different position through a `place`/`merge` renumber or a `new` allocation than `compareOrder` says, or `--stage todo --limit 1` names the other ticket of the pair; or a present-but-empty `order:` / `order: null` / `order: ~` renumbers or moves to a different head than `--stage <column> --limit 1` names, or a `move` of such a ticket serialises `order: "~"` where the guarded read drops the line.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Mutation     | Restore `localeCompare` in `compareTicketOrder`/`compareOrder` (`tools/board/src/model/order.ts`; the numeric and fixed-width renumber cases red) or in `nextOrder`'s sort (the allocation cases red), or remove the `readTicket()` drop guard for a present-but-empty `order` (`tools/board/src/model/frontmatter.ts`; the present-but-empty cases red).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Verified     | probe (vitest kanban-write/listing comparator and present-but-empty cases, `readTicket()` guard and comparator mutations red then restored green, 2026-12-06)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-tool-board-06) > renumbers a placed column with order "2" before order "10"
  (RISK-tool-board-06)"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-tool-board-06) > renumbers a placed column with order "a0A" before order "a0a"
  (RISK-tool-board-06)"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-tool-board-06) > allocates the key after the numeric maximum (RISK-tool-board-06)"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-tool-board-06) > allocates the key after the fixed-width maximum (RISK-tool-board-06)"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-tool-board-06) > places a merged umbrella with order "2" before order "10"
  (RISK-tool-board-06)"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-tool-board-06) > places a merged umbrella with order "a0A" before order "a0a"
  (RISK-tool-board-06)"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-tool-board-06) > renumbers a present-but-empty order "" last, where --stage --limit 1
  names the head (RISK-tool-board-06)"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-tool-board-06) > renumbers a present-but-empty order "null" last, where --stage
  --limit 1 names the head (RISK-tool-board-06)"
- unit — `tools/board/tests/unit/kanban-write.test.ts` — "pnpm board place orders keys like the
  queue (RISK-tool-board-06) > drops a present-but-empty order "~" on a move, where --stage --limit
  1 names the head (RISK-tool-board-06)"
- unit — `tools/board/tests/unit/kanban-listing.test.ts` — "pnpm board list --stage todo --limit 1
  orders keys like the queue (RISK-tool-board-06) > names order "2" before order "10" as the head
  (RISK-tool-board-06)"
- unit — `tools/board/tests/unit/kanban-listing.test.ts` - "pnpm board list --stage todo --limit 1
  orders keys like the queue (RISK-tool-board-06) > names order "a0A" before order "a0a" as the head
  (RISK-tool-board-06)"

### RISK-tool-board-07 — The archived-done audit mistakes a valid close for the pre-rule exception

| Field        | Value                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                 |
| Failure      | `misplacedArchivedDoneRefusal` in `tools/board/src/commands/audit.ts` and the shared `hasClosingSection` in `tools/board/src/model/policy.ts` miss a recognized close (`## Dev lead review`, `## Wontfix`, `## Superseded`), so `--audit --include-archive` stays silent on a stranded `done` ticket or flags the pre-rule exception. |
| Impact       | 3 (Moderate): a reviewed `done` ticket stays in `archived/` where the live board cannot see it, and the documented exception is reported as a defect.                                                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): one shared predicate and one archived branch.                                                                                                                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-tool-board-03`                                                                                                                                                                                                                                                                                                                   |
| Red if       | An archived `done` ticket with a review heading, `## Wontfix` or `## Superseded` does not name its expected `done/<id>.md`; the pre-rule exception is flagged; or the default audit reads `archived/`.                                                                                                                                |
| Mutation     | Drop `## Superseded` from `hasClosingSection` (the superseded archived case reds).                                                                                                                                                                                                                                                    |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-tool-board-07) > flags a reviewed done ticket in archived/ with its expected done/ path"
- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-tool-board-07) > flags an archived done ticket carrying a Wontfix close"
- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-tool-board-07) > flags an archived done ticket carrying a Superseded close"
- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-tool-board-07) > does not flag the pre-rule archived exception"
- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "pnpm board audit archived done tickets
  (RISK-tool-board-07) > keeps archived/ out of the default audit"

### RISK-tool-board-08 — The board command registry cannot reach a registered command

| Field        | Value                                                                                                                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                        |
| Failure      | `tools/board` dispatches commands through one registry table; a command module the table never lists, or a dispatcher that falls through to success on an unknown name, makes `pnpm board <command>` exit 0 while doing nothing — the caller cannot tell a real report from a command that never ran. |
| Impact       | 3 (Moderate): an agent or the owner reads an empty or stale listing as the board's answer; the recovery is to notice the command never ran and re-run it, and the CLI contract the target architecture publishes is broken.                                                                           |
| Likelihood   | 2 (Unlikely): the registry is a small table; the trigger is an edit that adds a command module without an entry or removes the refusal branch, not an ordinary invocation.                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-tool-board-04`                                                                                                                                                                                                                                                                                   |
| Red if       | `pnpm board <unknown>` exits 0, or a registered command's name resolves to no module and the suite is green.                                                                                                                                                                                          |
| Mutation     | Remove `listCommand` from `COMMANDS` in `tools/board/src/registry.ts`, or return 0 from the unknown-command branch in `runCli`, so a case reds.                                                                                                                                                       |
| Verified     | run, 2026-12-08                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                |
