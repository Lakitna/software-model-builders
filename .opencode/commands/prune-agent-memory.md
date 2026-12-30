---
description: 'Run a standalone Architect pass that prunes `agent_memory/` only'
agent: orchestrator
---

Dispatch the Architect in a standalone prune pass, editing `agent_memory/` only. Load the `unslop`
and `writing-for-agents` skills first. Use this method.

## The core question

Put every line to this test:

> "Will a future agent do something wrong, or spend a round rediscovering something, if this is
> missing?"

If the honest answer is no, it is not memory. Delete the line.

## 1. Measure before cutting

Count the file's lines and bytes and name the target. If the target cannot be met without deleting a
rule that changes an action, say so and stop. Do not cut a rule to hit a number. A rewrite that
keeps every rule and cuts the examples is the normal result.

## 2. Find the stale rules first

Check every path, symbol and command the text names against the tree. A moved or deleted path makes
its rule stale: fix the reference, or delete the rule if the behaviour is gone. A stale name is
worse than no rule because the next agent trusts it.

## 3. Separate the rule from its evidence

A bullet carries a rule and often an incident. The rule is the instruction that changes an action.
The incident is the date, case name, measured number or mutation log that produced it. Keep the
rule. Keep the incident only when the rule cannot be applied without it: the decisive number, the
exact path, or the trap that would cost a round to rediscover. Cut the rest.

## 4. Cut by category

Delete, in this order:

- **Stale:** the path, symbol or behaviour is gone.
- **Gate-enforced:** a gate reds if the rule is broken, so restating it is a no-op.
- **Environment-derivable:** a script, config, `--help` output or test inventory the agent can read
  cheaply. The environment is the source of truth, not a copy of it.
- **Duplicated:** the same meaning in two places. Merge to one home.
- **Motivational:** prose that does not change an action.
- **Incident log:** case names, mutation logs and measured numbers where the rule stands alone.

When a section repeats another, merge them. One meaning, one home.

## 5. Keep the decision logic

For a procedure (`.agents/skills/judging-tests/SKILL.md`, `.agents/skills/judging-risks/SKILL.md`,
`.agents/skills/judging-dependencies/SKILL.md`), every step, verdict and tie-breaker stays. Cut the
worked examples and merge the repeated sections. For a reference, keep the rule and cut the
anecdote. Never cut a rule that changes an action to hit a line target.

## 6. Unslop the prose

No em dashes, en dashes or hyphens used as dashes. Use a period, a comma or a colon. One name per
thing. Active voice. The plain word: use, not utilize. Whole sentences with articles and verbs. No
AI vocabulary (additionally, crucial, delve, enhance, foster, landscape, pivotal, showcase,
testament, underscore, vibrant). No "not just X, but Y". No forced triples. No praise or filler. A
literal title or quoted owner wording keeps its punctuation.

## 7. Verify

Run `pnpm exec oxfmt` on every file you touched, then `pnpm exec oxfmt --check`. Re-count the lines
and re-check every remaining path and symbol against the tree. Put every remaining line back to the
core question.

## Non-negotiables

- Owner wording wins, and a later decision supersedes an earlier one.
- Never delete an unresolved `questions` decision, or anything under a settled "do not reopen"
  section of the product memory.
- Verify every live path resolves, and no rule is stated twice inside `agent_memory/`.
- `pnpm format:check` and `pnpm board audit` are green. Report a board record the audit flags; do
  not fix it.
- When a cut is genuinely uncertain, keep the rule and flag it as a risky retention for the owner. A
  wrong cut destroys context silently; a wrong keep is cheap to prune later.
- Report lines before and after, what was cut by category, the stale references found, and the cuts
  that need the owner's eye.
