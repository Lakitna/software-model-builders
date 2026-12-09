# Risks — tool-board (`@repo/tool-board`)

The source-run board CLI: the frontmatter model, the one order comparator, the closing-column policy
and the command registry. The behaviours are now pinned from this tool's own unit tier; the root
`RISK-49`, `RISK-05`/`RISK-22`/`RISK-53` and `RISK-62` keep ownership of those cases, while this
file covers the tool's model and registry.

Medium+ totals: 3 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                 | Tier   | Kind           | Status |
| -------------------- | ------ | -------------- | ------ |
| `RISK-tool-board-01` | high   | model          | tested |
| `RISK-tool-board-02` | high   | model          | tested |
| `RISK-tool-board-03` | medium | test-integrity | tested |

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
