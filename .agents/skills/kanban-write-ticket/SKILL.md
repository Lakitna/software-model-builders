---
name: kanban-write-ticket
description: 'Create or update the body of a kanban ticket'
---

# Write a ticket

A ticket is a **delta**: rules and durable facts live in `agent_memory/` and `ARCHITECTURE.md`, so a
ticket that copies them out creates a second copy that drifts. Board format and frontmatter belong
to `kanban-markdown`.

Use the `technical-writing` skill.

## Point, don't paste

If a sentence would still be true for another ticket, it is a rule or a durable fact: cite its home.
Only this change's own evidence (symptom, file, measurement) belongs in the body.

Board state is transient too: point at the project's board-snapshot rule (a board snapshot is not a
ticket premise) rather than pasting it — a count of tickets in a column is not this change's
evidence, so name the ticket id or the policy and put the snapshot in the run report.

```
Bad:  - **Never run `git commit`.**
Good: - Repo rules apply (`agent_memory/index.md`).
```

## Risk and test verdicts

When the ticket comes from a `tests/RISKS.md` audit (`.agents/skills/judging-risks/SKILL.md` and
`.agents/skills/judging-tests/SKILL.md`), map the verdict to the ticket instead of inventing a new
shape:

| Verdict                       | Ticket                                               |
| ----------------------------- | ---------------------------------------------------- |
| Risk Retire / Merge / Re-rate | none — the ledger change is the record               |
| Risk Gap / Partial / Suspect  | `test-gap` or `test-integrity` (`risk:<id>`)         |
| Test Delete / Narrow          | `test-removal`; the ticket is the only deletion path |
| Test Suspect                  | `test-integrity`                                     |
| Test Replace                  | `test-gap`                                           |

The audit never dispatches a developer: file the ticket and let the dispatch step route it.

## Supersede in place

Keep the history a ticket accumulates — a Result, a verdict — but mark what it overrides, so no
reader works out which section is current:

```
Supersedes the `## Goal` target: deletion cannot reach 50,000 bytes — see `## Assumptions`.
```

Same for a reversed verdict or a spec rewritten after an owner answer.

## Shape

`## Goal` · `## Read first` (paths and memory pointers) · `## Preconditions` · `## Hard constraints`
(ticket-specific only) · `## Work` (files, symbols, what must stay untouched) · `## Assumptions` ·
`## Manual checklist` (owner-facing) · `## Evidence` (this ticket's commands, not the whole matrix).
Never omit a section, even when empty.

### Merged umbrella

A merged umbrella keeps that shape unchanged. The policy and compatibility predicate live in
`.opencode/agents/planner.md` § Merge compatible sub-`m` tickets to `m`; `merge` retires each member
with a `## Superseded` close (the `kanban-markdown` skill's **Write** rule).

- `## Goal` carries `Merged from: <id>, <id>` — the members it retires.
- Each `## Work` item names its own file/symbol **and** its own proving test or red command, so each
  item red→greens independently.
- The label set is the union of the members': every `risk:*` and `test-gap` kept, with one `size:m`
  listed first.
- A member that cannot be proven on its own was not compatible and must not be merged.

Create the umbrella in `todo` with `new` (`--status todo`) carrying exactly one `size:m`, then run
`pnpm board merge <umbrella-id> <member-id> <member-id>...` to place it at the earliest member's
`order` and retire the members with `## Superseded` (the `kanban-markdown` skill's **Write** rule);
never assemble a merge by hand from `new` plus `move`.
