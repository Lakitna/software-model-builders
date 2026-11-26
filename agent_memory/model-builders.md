# model-builders — agent memory

Standing rules, deliberate exceptions and durable facts for this repo: a family of WYSIWYG model
builders (test pyramid, shift-left-right graph, test automation mindsets, more added as data)
shipped as one static site from one pnpm workspace. Each builder is its own `apps/` package (model,
render, editor, styles) built from the shared kits; shared code is bundled at build time. Topics:
`build.md`, `monorepo.md`, `chrome-ui.md`, `styles.md`, `fonts.md`, `rendering.md`,
`layout-and-export.md`, `model-and-shapes.md`, `tests.md`, `shift-left-right.md`,
`design-constraints.md`, `licensing.md`, plus `test-automation-mindsets.md`.

`PLAN*.md`, `TASKS.md` and `TARGET_ARCHITECTURE.md` are **scratch**: deletable or replaced at any
time, so nothing load-bearing (no test, script, build step, doc or code comment) may read them;
knowledge that must survive is written here or in `ARCHITECTURE.md`. A durable comment may point at
`ARCHITECTURE.md`, never at a scratch plan or target. Both are in `.gitignore` (owner, 2026-10-31).
A plan's ID series is scratch too — a new plan picks its own letters, except `T`, which belongs to
`TASKS.md`. **A plan that closes is deleted in the same pass** (owner rule, 2026-11-08): move its
durable half here first, then remove the file — a closed plan left on disk reads like live work.

## The memory is shared; the architecture map is not

**`agent_memory/` is a shared record, not the Architect's private surface.** Developer, Analyzer,
Reviewer and Architect all append verified durable facts to the matching topic file, in the change
that makes them true. What is Architect-only is `ARCHITECTURE.md` and `TARGET_ARCHITECTURE.md`, and
any deliberate redefinition of the map (owner, 2026-11-25).

## Commits belong to the owner

**Never run `git commit` (or any commit-producing command).** When a change is complete and
verified, report the state and ask the owner to commit.

## A defect is not fixed inline

**When you find a bug, report it and carry on; fix it in a separate, reviewed change.** Record it on
the board as a **new** ticket with `status: to-analyze` (owner, 2026-11-14; mechanism corrected
2026-11-16 — the queue is the status the query script filters on, not a tag): that is the analyzer's
queue, the analyzer triages it into `todo`, and the fix closes it. **Every role that files a ticket
uses that status, the reviewer included** — a ticket filed in any other column is invisible to the
analyzer, so it is never triaged and never fixed. No role files straight into `todo` except the
analyzer. What a resolved issue taught us belongs in the matching `agent_memory/` file — the board
is the log, the memory is the record, so code comments point here, never at a ticket. A test that
pins an expected-red defect states the observed value and its `REQ`.

## A ticket that needs the owner is parked, not left in the queue

**When the analyzer cannot settle a ticket from the code, it parks it (owner, 2026-11-14; mechanism
corrected 2026-11-16):** `status: questions`. `to-analyze` and `questions` are two states of one
ticket, never both: `to-analyze` means "the analyzer may work", `questions` means "waiting on the
owner", and every role skips anything in `questions`. The owner answers inline and moves it back —
`to-analyze` for the analyzer, `todo` for anything else. The parked shape is in the next section.

## A question is a board state, not a chat message (owner, 2026-11-26)

**An agent that cannot decide never asks the owner in chat and never waits for permission.** It
appends `## Options for owner` to the ticket: two or three concrete ways forward, each with its
one-line cost, then a recommendation, then the hand-back line
`answer inline, then move the ticket to to-analyze or todo`. It moves the ticket to `questions` with
`kanban-write.mjs` and stops work on that ticket only — the next ticket starts in the same round, so
a blocked ticket can never stall a batch. Developer, Analyzer and Reviewer use this one shape. The
Architect is exempt: it is owner-invoked and never holds a round, so its findings go in its report.

**`questions` is the owner's column:** no role dispatches it, moves it, re-opens, re-options or
re-raises a ticket already there — nor one in `backlog` labelled `open_questions` — and no agent
counts its age or names it as a risk. A ticket parked _this_ round is reported once with its
options; after that it is silent (owner, 2026-11-22).

**If the decision is answerable from the code, the ticket, `ARCHITECTURE.md` or a test, it is not a
question:** decide it and record the choice in the Result. Parking is for a genuine collision
between sources, an owner-only trade-off (a public identifier, a visual intent the ticket does not
state, a package boundary), or a missing artefact.

## Report only what the tooling can prove

**A claim about a file's bytes must come from a tool that reads those bytes correctly.** A
`Get-Content`/`Select-String` dump in Windows PowerShell 5.1 decodes UTF-8 as ANSI and prints `â€”`
for the em dash in a perfectly clean file; a mojibake or line-ending report built on that dump is a
false defect, and acting on one corrupts the file it accused (orchestrator, 2026-11-22: two rounds
reporting `FLAKY_TEST.md` as mojibake when it was clean UTF-8). **Both directions are solvable, so
use the tool rather than avoiding the topic:** `Get-Content -Encoding utf8` reads correctly;
`Out-File -Encoding utf8` writes UTF-8 on 5.1 (with a BOM — `.NET`'s
`[IO.File]::WriteAllText($path, $text, [Text.UTF8Encoding]::new($false))` is the BOM-less form), and
a bare `>` still writes UTF-16LE whatever the encoding.

**A killed run is neither red nor green.** Windows PowerShell loses the exit code when a command is
interrupted, and `pnpm` is a `.cmd`, so an interrupt makes `cmd.exe` ask
`Terminate batch job (Y/N)?` — the shell then sits on that prompt and every later command is
swallowed (orchestrator, 2026-11-22). Answer `N` (or kill the terminal) rather than debugging the
"hang". Run a gate through `scripts/gate.mjs` with the ticket's id — it makes its own directory and
writes the record, so no redirection is needed: `node scripts/gate.mjs verify --ticket <id>`. When
you must redirect a direct `pnpm verify` instead (the owner's `owner` runs only — an agent's
evidence is its ticket's record), create the directory first, because `*>` creates none, and echo
the run's own code:
`New-Item -ItemType Directory -Force ./tmp/gate/owner | Out-Null; pnpm verify *> ./tmp/gate/owner/verify.log; echo "VERIFY_EXIT=$LASTEXITCODE"`.
`./tmp/` is gitignored, and **the log stays until hand-over** — read it back as often as needed,
then clear it once with `Remove-Item ./tmp/gate/<id>/*.log` and prove
`(Get-ChildItem ./tmp/gate/<id> -File).Count` is 0. A run with no `*_EXIT=` line was killed; re-run
it.

**`pnpm --filter <pkg> <script> -- <args>` drops the args** (observed 2026-11-20): the separator is
consumed before the script sees it, so Playwright runs the whole suite and a filtered run looks
green for the wrong reason. Use `pnpm --filter <pkg> exec <bin> <args>` — verified in this repo —
and treat any other form as unproven.

## A batched request that partly cannot be done leaves an ID

**When one request carries several tasks, anything you cannot do right away is analysed and filed in
`TASKS.md`** (`T1`, `T2`, … — in order, never reused) and the reply names it. An entry records what
was asked, why it was deferred, the analysis and what would unblock it; when it ships the row is
**removed**, not marked done, and its durable half moves into the matching `agent_memory/` file. A
single-task request never creates an entry: it is done, or it is asked about.

## A workaround is not a fix

**Never present a workaround as a fix unless the owner says so.** Lowering a worker pool,
suppressing a lint rule, adding a retry or raising a timeout makes a symptom disappear while the
defect stands. When you cannot fix a defect properly: leave the configuration as it is, record it as
`backlog` + `to_analyze` with the evidence and the durable fix, and say plainly that it is unfixed.
Only the owner can accept a workaround; it then belongs under "Deliberate exceptions" — never
described as fixed.

## The board is one file per id, and `done/` is where a done ticket lives

**A `done` ticket belongs in `done/{id}.md`; `archived/` is not a folder the skill defines.** The
`kanban-markdown` skill defines `done/` as the home of a `done` feature and never mentions
`archived/`. The query still reads every subfolder of the features directory, so a ticket left in
`archived/` is a board ticket in the wrong place, not an invisible one, and `warnDuplicateIds()` in
`kanban-query.mjs` reports any id it finds twice on disk. When the same id exists in both places,
delete the `archived/` copy and leave `done/` untouched: deleting the `done/` copy instead removes
the ticket from the extension's done column (verified 2026-11-16 — the `done/` file's bytes are
unchanged and the query lists the id once, with no `warning:`). The files were identical modulo
Prettier wrapping, so nothing was lost.

**`move` keeps the ticket's old `order`, so a promoted ticket can land at the head of the column.**
The `order` key belongs to the ticket, not the column, and `kanban-write.mjs move <id> todo` does
not change it: a `to-analyze` ticket carrying `a00` sorts above a `todo` column that starts at
`a02`. Promotion is therefore two writes when the ticket blocks nothing — `move` to the column, then
`place <id> --bottom` — and `place <id> --before <blocked>` when it does; `place` is still the only
way to change position.

**A closing column needs the body heading that records who checked it.** `kanban-write.mjs move`
(and `new`) refuses `done` and `owner-review` unless the body carries a real `## Dev lead review`
heading; `## Wontfix` is the Analyzer's exemption, only for `done`. The owner's extension and a hand
edit bypass the writer, so `kanban-query.mjs --audit` exits 1 naming a closed ticket with no review
section; it skips `archived/` and is the orchestrator's preflight check, not part of `pnpm verify`.
Wording lives in `SKILL.md` (2026-11-25).

**A file whose name is not `<id>.md` is reported too, when it is that id's only file**
(`warnMisnamedTickets()` in `kanban-query.mjs`, stderr and stdout-neutral like the id check,
2026-11-16): the check compares the file stem against the frontmatter `id`, never a `-<n>.md`
pattern, because canonical ids end in a date (`missing-fonts-in-export-2026-11-14`). An id with
several files is left to `warnDuplicateIds()` so a numbered sibling gets one warning, not two. The
fix is a rename to `<id>.md`, not a deletion: the file may be the id's only record.

## `owner-review` is a limit, not a target (owner, 2026-11-26)

**The owner wants as many tickets delivered as possible and the review load kept small:** three
tickets waiting in `owner-review` is a **hard limit and never a goal**, and the owner is happier
when the limit is never reached. A round therefore ends on delivered work, not on a filled column. A
ticket still enters the column only when one of its manual checks is genuinely `subjective` under
the definition below — never to fill it. The operational form belongs in
`.opencode/commands/sprint.md` and the round-end rule in `.opencode/agents/orchestrator.md`; this
section is the rule those files must say.

## A `subjective` item is a falsifiable claim, not an excuse

**`subjective` tags a `## Manual checklist` item that no instrument can settle, and the item must
prove that.** The tag requirement is in `code-reviewer.md` steps 10–11; under the **Columns** rule
in `.agents/skills/kanban-markdown/SKILL.md` an unverified item cannot close to `done`, so a tagged
item is one the owner will be asked to tick — and each carries three things:

1. **The instrument it defeats** — which baseline or test _would_ settle it, and why none can (a
   pixel no baseline pins; a gesture no spec drives; copy no assertion reads). If the honest answer
   is only "no test covers it", the item is a **test ticket**, not an owner item.
2. **An artifact of the current tree** the judgement is made against — a baseline pair, a preset
   name, a screenshot — never "the way it looked before". If it cannot be named, the card is not
   reviewable.
3. **One falsifier** — "what wrong looks like", in a sentence.

**The tag is the only key** (2026-11-25): an untagged `not verified — owner to run in owner review`
is Blocking and keeps the card in `review`. That supersedes the 2026-11-22 review of
`agent-definitions-every-manual-checklist-item-name-2026-11-22`, which let an explicit hand-off
stand in for the tag. The Analyzer (`analyzer.md` step 7) and the Developer (`developer.md` step 8)
author checklist items; the Code Reviewer admits the card against this definition (2026-11-25).

**An item whose subject is `agent_memory/` prose — a reading that two passages now agree, that a
memory sentence matches the code — is never an owner item** (owner, 2026-11-26): `agent_memory/` is
the agents' shared record, not an owner surface. Its subject settles it, so the Code Reviewer's read
makes it `verified`, never `subjective`, and the ticket closes to `done`; a memory-only change must
never produce an `owner-review` card.

## Deliberate exceptions (not bugs — do not "fix")

- **Classic exports carry no embedded fonts** — it uses the OS stack (`typography.fonts: []`).
- **No legacy `localStorage` migration:** unknown keys and old payload versions fall back to the
  default style/model by design.
- **User-visible text is never upper-cased** (`text-transform: none`, tracking ≤ 0.2px) — the owner
  has dyslexia. A test asserts it; do not "improve" it.
- **`?validate-styles` writes only to the console** — a developer affordance, not a UI feature.
- **The footer says CC BY 4.0 while the code is MIT** — dual licensing, see `licensing.md`.

## Settled by the shared-package refactor — do not reopen without asking

- **The two renderers, editors and models stay separate.** Pyramid geometry (trapezoids, one wobble
  per side) and graph geometry (Catmull-Rom, densify-then-jitter) share an idea, not a computation;
  only the _vocabulary_ (`@repo/styles`) and the shared controls (`@repo/ui`) are shared.
- **`PALETTE` is not shared** — the arrays are seeded differently on purpose.
- **Public identifiers never change:** style ids, `#s=`, `#p=`, `model-builders:*` storage keys,
  bundle names, `data-*` editor attributes.
- **The e2e worker count, timeouts, retries and `maxDiffPixels` are not refactoring levers**, and a
  **visual baseline is only reseeded for an intentional visual change**, in its own change — and
  **the developer does that reseed** when the ticket calls for it (owner, 2026-11-14: the owner
  reviews the pixels in Git, so leaving the suite red for a later hand-off is not deferred work).
- `packages/builder/src/payload.ts` (not `hash.ts`) is the `#p=` envelope; the FNV-1a seed hash in
  `@repo/svg` is the other one.
- **Payoff is one implementation, not fewer lines** — the expected shape of plumbing work.
- **The delivered shape (chunks 1–7, 2026-11-10; do not reopen):** one style pipeline per app
  (`vocabulary.ts` + `defineStyle` seeds + `defineStyleRegistry`), one manifest per app
  (`src/builder.ts` via `defineBuilderManifest`, booted by a four-line `index.ts`), one toolbar
  composer (`createToolbarComposer`), one key dispatcher (`defineKeymap`/`bindKeymap`), and
  `STYLE_MENU` as the only style-id list. The size budget — **400** lines per source file, app
  (`apps/*/src/**/*.ts`) or package (`packages/*/src/**/*.ts`), with no exceptions, and **120** for
  the `editor.ts` entry where an app ships one (a scaffold weighs only its 400s) — is a gate
  (`tests/workspace/file-size.test.ts`), not a guideline.
- The `_`-prefix for an unused parameter is enforced by `noUnusedParameters`; no audit is needed.
