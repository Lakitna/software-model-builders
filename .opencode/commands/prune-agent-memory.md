---
description: 'Run an Architect pass that prunes `agent_memory/` only'
agent: orchestrator
---

Dispatch an Architect pass limited to pruning `agent_memory/`. Give the Architect this brief:

- Read every `agent_memory/*.md`, `ARCHITECTURE.md`, and the board before cutting anything.
- One test per bullet: **would a future agent need this to act correctly?** Keep rules, decisions
  with their reason, a trap that costs a round, and boundaries. Cut anything that only records _who
  fixed what and when_ (`X was corrected 2026-11-26`), a copy restating a rule whose home is another
  file (leave a pointer), or a duplicate of a neighbouring bullet. **The dead identifier is what
  goes, not the trap:** when a bullet describes code that no longer exists, keep its trap and cut
  only the stale name. Cut a copy only when its home is unambiguous and survives; when unsure, keep
  it and list it among the riskiest cuts.
- Merge duplicates rather than picking a winner silently. The owner's own wording wins over an
  agent's paraphrase; when two owner decisions conflict, the later supersedes, and the earlier is
  kept only if the reversal itself teaches something.
- Never delete an unresolved `questions` decision or anything under the
  `Settled by the shared-package refactor — do not reopen without asking` heading.
- This is a prune, not a tidy: no prose polishing, no reordering for taste.
- Verify: every live code or file path mentioned in `agent_memory/` resolves (scratch names such as
  `TARGET_ARCHITECTURE.md`, `PLAN*.md` and `tmp/gate/<id>` are exempt); no rule is stated in two
  files within `agent_memory/`; `pnpm format:check` green; the board's
  `node .agents/skills/kanban-markdown/scripts/kanban-query.mjs --audit` is still green — report a
  board record it flags, do not fix it.
- Report kept / cut / merged counts and the three riskiest cuts for the owner to review.
