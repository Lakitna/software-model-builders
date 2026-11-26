---
description: 'Run a standalone Architect pass that prunes `agent_memory/` only'
agent: orchestrator
---

Dispatch the Architect in a standalone prune pass, editing `agent_memory/` only. The brief is the
test below, plus the non-negotiables that follow it.

Put a candidate sentence to this question first: **"Will a future agent do something wrong — or
spend a round rediscovering something — if this is missing?"** If the honest answer is no, it is not
memory.

If the answer might be yes, it has to clear four gates. Failing any one of them sends it somewhere
else or removes it.

1. **Does it change an action?** A rule, a decision, a trap, a boundary — yes. A record of who fixed
   what, when, or which ticket it came from — no; that is board history. Memory is written in the
   imperative or as a constraint, not as a diary.
2. **Will it still be true next month?** Rules and consequences that hold regardless of the current
   branch, the current ticket, or who is at the keyboard — yes. "The gate is red right now," "this
   ticket is parked," "we are mid-refactor" — no; that is status, and status belongs on the board,
   never in memory.
3. **Could the next agent recover it cheaply from the tree?** If a short read of the code, config,
   test, or a single ticket would reveal it, do not store it — store the _reason_ or the _trap_ that
   the code cannot reveal. What earns a bullet is the thing that costs a round to learn.
4. **Does it already have a home?** If the same rule lives in one unambiguous file, **point at it,
   don't copy it** — a duplicate is a future contradiction. If its home is the board,
   `ARCHITECTURE.md`, or a ticket, it belongs there, not here. If two copies already exist, merge
   them into one home rather than choosing a winner silently.

Two more rules for the edge cases:

- **A fact is only memory once it is verified in this tree**, in the same change that makes it true.
  An unverified sentence is worse than an absent one, because the next agent treats it as ground
  truth.
- **Keep the trap, cut the stale name.** When the code moves, the lesson survives and the dead
  identifier does not.

And the tie-breaker, when it is genuinely unclear: **keep it, and flag it as a risky retention for
the owner** — a wrong cut destroys context silently, while a wrong keep is cheap to prune later.

Non-negotiables:

- Owner wording wins, and a later decision supersedes an earlier one.
- Never delete an unresolved `questions` decision, or anything under
  `Settled by the shared-package refactor — do not reopen without asking`.
- Verify every live path resolves, and no rule is stated twice inside `agent_memory/`.
- `pnpm format:check` and `node .agents/skills/kanban-markdown/scripts/kanban-query.mjs --audit` are
  green. Report a board record the audit flags; do not fix it.
- Report kept, cut and merged counts and the riskiest cuts.
