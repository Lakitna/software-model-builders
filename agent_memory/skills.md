# Skills

A repo skill lives at `.agents/skills/<name>/SKILL.md`. The reference for writing one is the
`writing-for-agents` skill: [`SKILL.md`](../../.agents/skills/writing-for-agents/SKILL.md) owns the
levers (brevity, progressive disclosure, co-location, leading words, pruning) and
[`SKILL-MECHANICS.md`](../../.agents/skills/writing-for-agents/SKILL-MECHANICS.md) owns frontmatter,
model- vs user-invocation and router skills. Do not restate those here; point at them.

## Write for any caller

A skill describes the task and addresses "you" or "the caller"; it never names an agent role
(Developer, Reviewer, Analyzer, Architect, Planner, Orchestrator). Whoever performs the task loads
it, so a role name ties the instruction to one dispatch. Name the step or the actor's job instead. A
path to a role's definition file (e.g. `.opencode/agents/planner.md`) stays, because the path is the
fact.
