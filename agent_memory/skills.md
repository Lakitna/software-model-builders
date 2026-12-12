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

`pnpm verify:references` — the `verify:references` gate task implemented in
`tools/gate/src/verify-references.ts` — scans `.opencode/agents/<name>.md` and
`.agents/skills/<name>/SKILL.md` for a `path:line`, a `§` anchor and a `step N`. It is read-only and
exits 1 on a finding; an empty scan is a finding too, so a wrong root cannot report clean. A step is
checked only against a target that still numbers its steps, so a file that changed to bullets is
left alone; an anchor resolves a heading path (`§ Analysis › Write the spec`) or a bold lead-in
paragraph or list item (`**Name.**`, `- **Name.**`, the closing `**` may wrap to a later line),
which is how `agent_memory/` marks a section it does not give a `##`. An unquoted anchor may drop
trailing prose words from its final segment only, never an earlier `›` segment. Run the check before
trusting a pointer in an agent or skill definition.

A `§` pointer inside a skill must keep its file qualifier on the same line: `verify:references`
resolves a qualifier-less `§` in the scanned file itself, and Prettier's `proseWrap: always` will
happily break between `` `agent_memory/…md` `` and `§` on a long sentence. Write the pointer early
enough in the sentence, or on its own line, that the path and `§` share a line; a quoted anchor may
wrap across lines, its qualifier may not.
