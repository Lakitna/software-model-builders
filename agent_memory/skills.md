# Skills

A repo skill lives at `.agents/skills/<name>/SKILL.md`. The reference for writing one is the
`writing-for-agents` skill: [`SKILL.md`](../../.agents/skills/writing-for-agents/SKILL.md) owns the
levers, and [`SKILL-MECHANICS.md`](../../.agents/skills/writing-for-agents/SKILL-MECHANICS.md) owns
frontmatter, model versus user invocation, and router skills. Point at them instead of restating
them.

## Agent frontmatter must parse as YAML

`.opencode/agents/<name>.md` frontmatter is YAML. A single-quoted `description` scalar cannot carry
an unescaped apostrophe: it closes the string early and opencode rejects the agent with
`Unknown agent: <name>`. Check that every agent definition loads with `opencode debug agents`, which
lists the agent ids it loaded.

## Write for any caller

A skill describes the task and addresses "you" or "the caller". It never names an agent role
(Developer, Reviewer, Analyzer, Architect, Planner, Orchestrator), because whoever performs the task
loads it, and a role name ties the instruction to one dispatch. Name the step or the actor's job
instead. A path to a role's definition file, such as `.opencode/agents/planner.md`, stays because
the path is the fact.

## A portable skill names harness conventions, never product knowledge

Board commands, `.devtool/features/`, `harness/dist`, `agent_memory/index.md` and the tier layout
are the opinionated harness's contract; a portable skill may name them. The product's name,
builders, style ids, output shape and brand rules belong only in product-side docs, never in a
portable skill (`process.md` § "What belongs to the harness and what belongs to the product").

## Agent definitions follow the same portability rule

`.opencode/agents/*.md` is harness-owned and portable, carrying role mechanics and harness
conventions only. A product identifier, product fact, product path or product example in a
definition is portability drift. Product facts load through `agent_memory/index.md`; process
conventions come from `agent_memory/process.md`.

## Agent commands follow the same portability rule

`.opencode/commands/*.md` is harness-owned and portable under the same condition as
`.opencode/agents/*.md`: a command carries role/dispatch mechanics and harness conventions only, and
never a product name, product fact, builder, style id, public identifier, bundle name, product path,
product-tool script or product memory section name. It may name the harness conventions a portable
skill may name plus `agent_memory/process.md`; product facts come through `agent_memory/index.md`.

`verify:workspace` enforces the portability rule with `tests/workspace/portable-definitions.test.ts`
(`RISK-111`, `RISK-117`): its `PRODUCT_TOKENS` list scans every file, recursively, under
`.opencode/agents/`, `.opencode/commands/` and `.agents/skills/` — entry and supporting files alike
— and fails naming the file and 1-based line of the first product token; an empty discovery set for
any of the three directories fails closed. A product memory topic filename `agent_memory/<topic>.md`
is a product token; only the three harness conventions `agent_memory/process.md`,
`agent_memory/index.md` and `agent_memory/skills.md` are allowed. A new product identifier, package,
app path, product file, display name or root script adds a token entry there in the same change.

## A stale pointer is a lint, not a hand fix

`pnpm verify:references` (`harness/gate/src/verify-references.ts`) scans
`.opencode/agents/<name>.md` and `.agents/skills/<name>/SKILL.md` for a `path:line`, a `§` anchor
and a `step N`, and exits 1 on a finding. An empty scan is a finding too, so a wrong root cannot
report clean. It checks a step only against a target that still numbers its steps, so a file that
changed to bullets is left alone. An anchor resolves a heading path (`§ Analysis › Write the spec`),
a bold lead-in paragraph (`**Name.**`), or a list item (`- **Name.**`, whose closing `**` may wrap
to a later line). That is how `agent_memory/` marks a section that has no `##`. An unquoted anchor
may drop trailing prose words from its final segment only, never from an earlier `›` segment. Run
the check before trusting a pointer in an agent or skill definition.

A `§` pointer inside a skill must keep its file qualifier on the same line. `verify:references`
resolves a qualifier-less `§` in the scanned file itself, and oxfmt's `proseWrap: always` will break
between `` `agent_memory/…md` `` and `§` on a long sentence. Write the pointer early enough in the
sentence, or on its own line, that the path and `§` share a line. A quoted anchor may wrap across
lines; its qualifier may not.
