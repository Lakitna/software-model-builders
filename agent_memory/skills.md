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

## A stale pointer is a lint, not a hand fix

`lint-references.mjs` beside the board scripts scans `.opencode/agents/<name>.md` and
`.agents/skills/<name>/SKILL.md` for a `path:line`, a `§` anchor and a `step N`. It is read-only and
exits 1 on a finding; an empty scan is a finding too, so a wrong root cannot report clean. A step is
checked only against a target that still numbers its steps, so a file that changed to bullets is
left alone; an anchor resolves a heading path (`§ Analysis › Write the spec`) or a bold lead-in
paragraph (`**Name.**`), which is how `agent_memory/` marks a section it does not give a `##`. An
unquoted anchor may drop trailing prose words from its final segment only, never an earlier `›`
segment. The script lives at `.agents/skills/kanban-markdown/scripts/lint-references.mjs`; run it
before trusting a pointer in an agent or skill definition.
