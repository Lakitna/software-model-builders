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

```
Bad:  - **Never run `git commit`.**
Good: - Repo rules apply (`agent_memory/model-builders.md`).
```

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
