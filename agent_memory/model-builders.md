# model-builders — agent memory

Standing rules, deliberate exceptions and durable facts for this repo: a family of WYSIWYG model
builders (test pyramid, shift-left-right graph, test automation mindsets, more added as data)
shipped as one static site from one pnpm workspace. Each builder is its own `apps/` package (model,
render, editor, styles) built from the shared packages; shared code is bundled at build time.

## Topic index

Each topic file beside this one opens with its own scope. The cue tells you which file is relevant;
load it only if the ticket's `## Read first` names it.

- `build.md` — load when a change touches `pnpm build`, `tsdown`, the site assembly or the build
  pipeline.
- `monorepo.md` — load when a change touches workspace layout, the catalog, dependency choices or
  ports.
- `chrome-ui.md` — load when a change touches header chrome, shell behaviour, the inline text editor
  or the colour picker.
- `styles.md` — load when a change touches `src/styles/`, the canvas vocabulary, the style validator
  or style tokens.
- `fonts.md` — load when a change touches `src/fonts.ts`, `fonts.generated.ts` or font loading and
  injection.
- `rendering.md` — load when a change touches the fill rule, gradients, hatches or opacity.
- `layout-and-export.md` — load when a change touches legend wrap, sheet layout or export
  dimensions.
- `model-and-shapes.md` — load when a change touches the model, `#p=`/`#s=` state, presets or
  shapes.
- `tests.md` — load when a change touches test tiers, suites or `tests/REQUIREMENTS.md`.
- `useful_tests.md` — load when judging, keeping or removing a test.
- `useful_risks.md` — load when judging, keeping, merging or retiring a risk entry.
- `shift-left-right.md` — load when a change touches the shift-left/right graph builder.
- `design-constraints.md` — load when a change touches visual design, the all-caps/accent rules or
  the owner's constraints.
- `licensing.md` — load when a change touches `LICENSE`, the footer or font redistribution.
- `test-automation-mindsets.md` — load when a change touches the Test Automation Mindsets builder.
- `skills.md` — load when a change touches `.agents/skills/`, `.opencode/agents/`, a `SKILL.md`,
  skill frontmatter, or how a skill or agent definition is written.

`PLAN*.md`, `TASKS.md` and `TARGET_ARCHITECTURE.md` are **scratch**: deletable or replaced at any
time, so nothing load-bearing (no test, script, build step, doc or code comment) may read them;
knowledge that must survive is written here or in `ARCHITECTURE.md`. A durable comment may point at
`ARCHITECTURE.md`, never at a scratch plan or target. `PLAN*.md`, `TASKS.md` and `ISSUES.md` are in
`.gitignore` (owner, 2026-10-31); `TARGET_ARCHITECTURE.md` is not, so delete a target doc rather
than commit it and never rely on an ignore entry. `useful_tests.md` and `useful_risks.md` were root
scratch; they are now durable procedures in this directory (owner, 2026-12-09), and the old root
paths carry no ignore entry or test guard anymore — do not recreate them at root. A new
hand-maintained root scratch `.md` needs an entry in both `.gitignore` and `.prettierignore`. A
plan's ID series is scratch too — a new plan picks its own letters, except `T`, which belongs to
`TASKS.md`. **A plan that closes is deleted in the same pass** (owner rule, 2026-11-08): move its
durable half here first, then remove the file — a closed plan left on disk is mistaken for live
work.

## The memory is shared; the architecture map is not

**`agent_memory/` is a shared record, not the Architect's private notes.** Developer, Analyzer,
Reviewer and Architect all append verified durable facts to the matching topic file, in the change
that makes them true; the board-only Planner writes none. What is Architect-only is
`ARCHITECTURE.md` and `TARGET_ARCHITECTURE.md`, and any deliberate redefinition of the map (owner,
2026-11-25).

**Planning runs once at the round boundary, before the first Developer dispatch (2026-12-06).** The
Planner (`.opencode/agents/planner.md`) merges compatible tickets in `to-plan` and `todo`, promotes
sized `to-plan` tickets and sets initial `todo` order; it reads the board, not the code, and runs no
gate. The Analyzer moves a finished, sized ticket from `to-analyze` to `to-plan`; it never merges,
promotes or orders. **`backlog` is the owner's intent column: the Planner never moves a ticket out
of it, and a ticket enters `to-analyze` only when the owner moves it.**
`tests/workspace/planner-policy.test.ts` reads `.opencode/agents/planner.md` and pins that rule.

## Commits belong to the owner

**Never run `git commit` (or any commit-producing command).** When a change is complete and
verified, report the state and ask the owner to commit.

**The `git` block in `opencode.jsonc` is read-only because its first rule is a `git *` deny with
narrow allows after it; deletion is not bounded there.** Every agent is prepended a base `*`/`*` →
`allow` policy, and only a later `deny` (or `ask`) restricts a command, so no rule in this file
bounds `Remove-Item`: the hand-over cleanup `Remove-Item ./tmp/gate/<id>/*.log` (§"Report only what
the tooling can prove") keeps working, and a `Remove-Item` of a tracked path is allowed too — a
tracked deletion belongs in a ticket's diff, where the diff and `git status` catch it. There is no
`git reflog*` grant: read a reflog with `git log -g --oneline -n <n>` (`git log*`,
`opencode.jsonc:7`). No allow matches a reflog subcommand but the exact `git reflog` and
`git reflog show*` (`:26-27`), so `git reflog expire` and `git reflog delete` fall to the `git *`
deny (`:5`) as the **last** matching rule — OpenCode applies the last match, which is why the
narrower allows at `:6-32` survive a broad deny above them. `git reflog -4` is denied.

## A defect is not fixed inline

**When you find a bug, report it and carry on; fix it in a separate, reviewed change.** Record it on
the board as a **new** ticket with `status: to-analyze` (owner, 2026-11-14): the queue is the status
`pnpm board list --stage` filters on, not a tag. That is the analyzer's queue: the analyzer analyses
it and moves it to `to-plan`, the Planner promotes it into `todo`, and the fix closes it. **Every
role that files a ticket uses that status, the reviewer included** — a ticket filed in any other
column is invisible to the analyzer, so it is never analysed and never fixed. No role files straight
into `todo` except the Planner, and only its merge umbrella. What a resolved issue taught us belongs
in the matching `agent_memory/` file — the board is the log, the memory is the record, so code
comments point here, never at a ticket. A test that pins an expected-red defect states the observed
value and the `RISK` id it cites.

**Adjacent defects are a tail, not a queue to drain (2026-12-09).** A review can file a low,
adjacent-defect ticket on almost any change — a stale path, a stale title, a backtick tag — and
fixing one can surface another. Those tickets are the analysis queue's work: the round reports the
tail and carries the change forward instead of holding the change or extending the round to zero. A
chain needed to make the change under review safe is the other case: it is a Should-fix in that
ticket, because it means the change shipped half a contract (`.opencode/agents/code-reviewer.md`).

## A ticket that needs the owner is parked, not left in the queue

**When the analyzer cannot settle a ticket from the code, it parks it (owner, 2026-11-14):**
`status: questions`. `to-analyze` and `questions` are two states of one ticket, never both:
`to-analyze` means "the analyzer may work", `questions` means "waiting on the owner", and every role
skips anything in `questions`. The parked shape is in the next section.

## A question is a board state, not a chat message (owner, 2026-11-26)

**An agent that cannot decide never asks the owner in chat and never waits for permission.** It
appends `## Options for owner` to the ticket: two or three concrete ways forward, each with its
one-line cost, then a recommendation, then the hand-back line
`answer inline, then move the ticket to to-analyze, to-plan or todo`. It moves the ticket to
`questions` with `pnpm board move` and stops work on that ticket only. **A Developer invocation
moves at most one ticket:** a park or a hand-over ends the Developer's run; the orchestrator
dispatches the next ticket — the round loop is the orchestrator's, so a blocked ticket is not worked
around by batching. Developer, Analyzer and Reviewer use this one shape. The Architect is exempt: it
is owner-invoked and never holds a round, so its findings go in its report.

**`questions` is the owner's column:** no role dispatches it, moves it, re-opens, re-options or
re-raises a ticket already there — nor one in `backlog` labelled `open_questions` — and no agent
counts its age or names it as a risk. A ticket parked _this_ round is reported once with its
options; after that it is silent (owner, 2026-11-22).

**If the decision is answerable from the code, the ticket, `ARCHITECTURE.md` or a test, it is not a
question:** decide it and record the choice in the Result. Parking is for a genuine collision
between sources, an owner-only trade-off (a public identifier, a visual intent the ticket does not
state, a package boundary), or a missing artefact.

## A board snapshot is not a ticket premise (2026-12-08)

**A count, a column, or "N tickets in `to-analyze`" is transient board state, never evidence in a
ticket's spec sections** (`## Goal` through `## Assumptions`). The ticket outlives the board it was
written against, so the claim goes stale the moment anything moves; the Code Reviewer cannot
re-derive it from the code, only notice it disagrees with the live board. Name the specific ticket
id or the policy instead, and put the snapshot in the run report (`Skipped: …`), which is where a
run's board state belongs. An Assumption is a decision with a one-line reason; "the seven
`to-analyze` refactors" is neither. `kanban-write-ticket` §Point, don't paste extends to the board:
point at it, never paste it.

## Report only what the tooling can prove

**A claim about a file's bytes must come from a tool that reads those bytes correctly.** A
`Get-Content`/`Select-String` dump in Windows PowerShell 5.1 decodes UTF-8 as ANSI and prints the
three characters `U+00E2 U+20AC U+201D` (the cp1252 mojibake of an em dash; this bullet writes the
code points rather than the literal sequence, because `verify:encoding` rejects that literal) for
the em dash in a perfectly clean file; a mojibake or line-ending report built on that dump is a
false defect, and acting on one corrupts the file it named (orchestrator, 2026-11-22: two rounds
reporting `FLAKY_TEST.md` as mojibake when it was clean UTF-8). **Both directions are solvable, so
use the tool rather than avoiding the topic:** `Get-Content -Encoding utf8` reads correctly;
`Out-File -Encoding utf8` writes UTF-8 on 5.1 (with a BOM — `.NET`'s
`[IO.File]::WriteAllText($path, $text, [Text.UTF8Encoding]::new($false))` is the BOM-less form), and
a bare `>` still writes UTF-16LE whatever the encoding.

**`rg` is absent on the shell PATH; the `grep` tool is unaffected.** `Get-Content` / `Select-String`
is the shell tool here.

**A console dump best-fit-maps what it cannot encode, so a heading read off the terminal is not the
file's bytes.** `Get-Content -Encoding utf8 packages/fonts/tests/RISKS.md` prints
`### RISK-pkg-fonts-01 - The manifest…` while the file holds an em dash (U+2014) at that position —
the console codepage substitutes `-`, and no mojibake appears to betray it (observed 2026-12-03). A
regex written from that output silently misses every entry; confirm a separator with the `grep`
tool, which reads the bytes.

**An argument with embedded double quotes is split before a native command sees it (Windows
PowerShell 5.1).** `git grep -n '"resource": "git reflog'` reached git as a pattern plus a `reflog`
revision and exited 128 (`fatal: ambiguous argument 'reflog'`); a pattern without inner quotes
(`git grep -n 'git reflog'`) or the `grep` tool avoids it, and a Result quotes the form it ran.

**`*>` in Windows PowerShell 5.1 writes native output wrapped at the host width, so a count read
back from that file can undercount.** Observed 2026-11-26: an `--audit` log written with `*>` held
no line longer than 119 characters and broke one `note:` mid-word (`…no c` / `oncrete record…`), so
a pattern the break splits matches on neither line; the native stderr also arrives inside
`RemoteException` scaffolding (`At line:1 char:1`). Count in the script that produced the output, or
re-write the run with `Out-File -Width 5000`, and quote the count.

**`Get-Date -Format '…Z'` appends a literal `Z` to _local_ time** — observed 2026-11-26 as `12:29Z`
against `[DateTime]::UtcNow` `11:29`, so a verdict was mis-stamped by an hour. Use
`[DateTime]::UtcNow` for the stamp, or omit the `Z`.

**A killed run is neither red nor green.** Windows PowerShell loses the exit code when a command is
interrupted, and `pnpm` is a `.cmd`, so an interrupt makes `cmd.exe` ask
`Terminate batch job (Y/N)?` — the shell then waits at that prompt and every later command is
swallowed (orchestrator, 2026-11-22). Answer `N` (or kill the terminal) rather than debugging the
"hang". Run a gate through `pnpm gate` with the ticket's id — it makes its own directory and writes
the record, so no redirection is needed: `pnpm gate verify --ticket <id>`. When you must redirect a
direct `pnpm verify` instead (the owner's `owner` runs only — an agent's evidence is its ticket's
record), create the directory first, because `*>` creates none, and echo the run's own code:
`New-Item -ItemType Directory -Force ./tmp/gate/owner | Out-Null; pnpm verify *> ./tmp/gate/owner/verify.log; echo "VERIFY_EXIT=$LASTEXITCODE"`.
`./tmp/` is gitignored, and **the log stays until hand-over** — read it back as often as needed,
then clear it once with `Remove-Item ./tmp/gate/<id>/*.log` and prove
`(Get-ChildItem ./tmp/gate/<id> -File).Count` is 0. A run with no `*_EXIT=` line was killed; re-run
it.

**`pnpm --filter <pkg> <script> -- <args>` drops the args** (observed 2026-11-20): the separator is
consumed before the script sees it, so Playwright runs the whole suite and a filtered run looks
green for the wrong reason. Use `pnpm --filter <pkg> exec <bin> <args>` — verified in this repo —
and treat any other form as unproven. The selector must be the workspace package's `name`
(`@repo/app-test-pyramid`), not its directory basename: a selector that matches nothing prints
`No projects matched the filters` and exits 0 — a no-op, not a red.

## A batched request that partly cannot be done leaves an ID

**When one request carries several tasks, analyse and file anything you cannot do right away in
`TASKS.md`** (`T1`, `T2`, … — in order, never reused) and name it in the reply. An entry records
what was asked, why it was deferred, the analysis and what would unblock it; when it ships the row
is **removed**, not marked done, and its durable half moves into the matching `agent_memory/` file.
A single-task request never creates an entry: it is done, or it is asked about.

## A workaround is not a fix

**Never present a workaround as a fix unless the owner says so.** Lowering a worker pool,
suppressing a lint rule, adding a retry or raising a timeout makes a symptom disappear while the
defect remains. When you cannot fix a defect properly: leave the configuration as it is, record it
as a `to-analyze` ticket with the evidence and the durable fix, and say plainly that it is unfixed.
Only the owner can accept a workaround; it then belongs under "Deliberate exceptions" — never
described as fixed.

## An `in-progress` ticket is not proof of an orphan (2026-12-04)

**A ticket at `in-progress` with no round of yours running may be owned by another orchestrator or
session; that is not proof of an orphan.** Before adopting or re-dispatching it, look for a live
sibling — the `tmp/gate/gate.lock`, a running `pnpm gate`/`pnpm verify`, or a fresh `tmp/gate/<id>/`
record — because two agents on one ticket corrupt its evidence; the lock serialises runs, not board
ownership.

## The board is one file per id, and `done/` is where a done ticket lives

**A `done` ticket belongs in `done/{id}.md`; `archived/` is history, not a storage home.** The
`kanban-markdown` skill defines `done/` as the home of a `done` feature and never mentions
`archived/`. `tools/board/src/board/read.ts` still reads every subfolder, so both
`warnDuplicateIds()` and `warnMisnamedTickets()` see a ticket anywhere on disk, but the **listing**
is the live board: `--stage done` is a folder match that reads `done/` alone — a root-level file
that merely carries `status: "done"` is not in the column — and `--include-archive` adds `archived/`
to it, while the unfiltered list skips `archived/` unless that switch is passed, exactly as
`pnpm board audit` already did. When the same id exists in both places, delete the `archived/` copy
and leave `done/` untouched: deleting the `done/` copy instead removes the ticket from the
extension's done column, and `warnDuplicateIds()` names the pair until one copy goes.

**`archived/` is history, and one switch scopes the reports (2026-12-05).** The listing,
`pnpm board audit` and `pnpm board cites` share `--include-archive`: absent it, all skip `archived/`
so the live board is not drowned in history; present, all read it.
`.agents/skills/kanban-markdown/references/data-model.md` §File Storage ("Completed features
(`done`): `{featuresDir}/done/{id}.md`") and `commit()`'s `done/` target still say where a done
ticket lives. The one exception is a close that cannot carry a heading: a `done` ticket closed
before the review-heading rule, with neither `## Dev lead review` nor `## Wontfix`, stays in
`archived/`, which the preflight skips, because inventing a verdict and claiming "won't fix" are
both false.

**Before filing a defect, search `to-analyze`, `to-plan`, `todo` and `done/` for the same symbol or
`file:line`; if a record exists, amend it instead of minting a second — one defect, one record.**

**`commit()`'s `existsSync` guard is a relocation guard, not a create guard (2026-11-26).** It fires
only when `isSameFile === false`; for `new`, the ticket's `filePath` is already the target, so the
guard is skipped and the write overwrites. `createTicket` in `tools/board/src/commands/write/new.ts`
therefore refuses a title whose `slug()` id already exists, before `assertReviewable`/`commit`:
`readAll(directory).find` sees a copy in `done/` or `archived/`, and an `existsSync` check on both
canonical paths (`{dir}/<id>.md`, `{dir}/done/<id>.md`) catches a file `readAll` filters out — no
frontmatter block, or frontmatter without an `id` field. The listing's read path is deliberately
wider: `tools/board`'s `loadTicket()` keeps a frontmatter document with no `id` as a row and prints
its path, so only the write path filters it. Never add a second guard inside `commit`. And `find()`
in that script `fail()`s when the id is absent, so it cannot answer "does this id exist?" — use
`readAll(directory).find(...)` for an existence probe.

**`epic` is the board's legacy nullable field and the writer keeps it unset.** It is not in the
skill's `FIELDS`, so `UNSET` in `tools/board/src/model/frontmatter.ts` carries it: `epic: null` and
a legacy `epic: "null"` both re-serialize as bare `null` on the next `move`/`place`, and a file
without the key never gains one (probed 2026-11-26). Every other unknown field still round-trips as
the string `null`, which is why the widening is one entry, not "any field".

**`move` keeps the ticket's old `order`, so a promoted ticket can land at the head of the column.**
The `order` key belongs to the ticket, not the column, and `pnpm board move <id> todo` does not
change it: a `to-analyze` ticket carrying `a00` sorts above a `todo` column that starts at `a02`.
Promotion is therefore two writes when the ticket blocks nothing — `move` to the column, then
`place <id> --bottom` — and `place <id> --before <blocked>` when it does; `place` is still the only
way to change position.

**A finished ticket moved to `to-plan` keeps its old `order` by design (owner, 2026-12-08):**
Analysis does not `place`, and only the Planner orders `todo`.

**`new` and `place` serialise their read-then-write through a per-board `.write.lock`
(2026-12-05).** Both read the column and then write it, so `tools/board/src/board/lock.ts`'s
`withBoardLock()` holds a lock inside the board directory (`<dir>/.write.lock`, so two `--dir`
fixtures never share one) across `createTicket()`'s same-title clash checks/`nextOrder()`/`commit()`
and `placeTicket()`'s `find()`/`readAll()`/renumber loop. The clash checks are inside the lock too,
so a `new` that waited sees the filing that committed while it waited instead of passing an
empty-board read and overwriting it. `place` takes the lock before `find()`, so a waited placement
re-reads the ticket instead of writing a pre-wait snapshot over a `move` that landed while it
waited. It is published like the gate lock and a blocked writer **waits** (polling, ~10 s) rather
than refusing, announcing `waiting for the board lock held by pid <pid>` on stderr; a dead-holder
lock is recovered. `move` and `normalize` allocate no `order` key and stay outside the lock.

**`move --labels` replaces the whole label set, so any move that changes labels — a promotion adding
`size:*`, a `wontfix` close adding `wontfix` — must pass every label the ticket already carries
(2026-12-01).** `moveTicket()` does `ticket.fields.set('labels', flags.labels)`, not a merge:
`move <id> todo --labels size:s` drops a `test-gap` ticket's `test-gap`, area and `risk:*` labels,
and the coverage reviewer's filing proof — a board search for the risk id — then reads it as
unfiled. Pass the full list beside the new label.

**`completedAt` records the completion, so `move` stamps it only on entry to `done` (2026-11-26).**
`moveTicket()` in `tools/board/src/commands/write/move.ts` reads the previous `status` (`wasDone`)
before overwriting it: a move into `done` from any other status stamps `completedAt`, a move that
leaves `done` clears it to bare `null`, and a relocation inside `done` (e.g. `archived/` → `done/`)
keeps the stamp. The old folder check (`ticket.folder === DONE`) missed a `done` ticket sitting in
`archived/` on the way out; `status` is the field that declares the answer.
`tools/board/tests/unit/kanban-write.test.ts` pins all four cases.

**A closing column needs the body heading that records who checked it.** `pnpm board move` (and
`new`) refuses `done` and `owner-review` unless the body carries a real `## Dev lead review`
heading; a `## Wontfix` heading is the Analyzer's exemption and a merged member's `## Superseded`
the Planner's (`merge` writes it), only for `done`. The owner's extension and a hand edit bypass the
writer, so `pnpm board audit` exits 1 naming a closed ticket with no review section; it skips
`archived/` unless `--include-archive` is passed, which also names a `done` ticket carrying a
recognized close — `## Dev lead review`, `## Wontfix` or `## Superseded` — stranded in `archived/`
as misplaced at `done/<id>.md`; a close with none of them is the documented archived exception and
stays silent. `pnpm board audit` is the orchestrator's preflight check, not part of `pnpm verify`.
It also checks a cited gate record (`recordCitationRefusals()` in
`tools/board/src/commands/audit.ts`), but only a concrete citation of the ticket's own record:
elided paths (`tmp/gate/…/…`) and probe directories are prose. A `done/` ticket's own record may be
pruned, so an absent own record is a `missing` finding only for an `owner-review` ticket, where
admission happens; a citation of another board id stays `foreign ticket` for any closing ticket, and
an existing record that names another ticket or whose non-zero exit is undiscussed stays a finding
too (owner, 2026-11-26). Wording lives in `SKILL.md`. Both halves are pinned:
`tools/board/tests/unit/kanban-write.test.ts` for the writer's `move` and `new --status` and
`tools/board/tests/unit/kanban-audit.test.ts` for `pnpm board audit`, and the negative cases fail
when `closingRefusal` returns `undefined`.

**`merge` retires members with `## Superseded`; `closingRefusal()` accepts it only for `done`
(2026-12-05).** `pnpm board merge <umbrella-id> <member-id> <member-id>...` (at least two members)
takes one `withBoardLock`: it places the existing `size:m` umbrella at the earliest member's order
and commits every `to-plan` or `todo` `size:xs`/`size:s` member to `done/` with a
`## Superseded — <stamp>` section and the `superseded` label, keeping its other labels; it refuses
before the first write when the umbrella, a member's status/size (any `in-progress` or `review`
member, or a size other than `size:xs`/`size:s`), a duplicate member, an umbrella-as-member, a
`## Preconditions` reference or a member's canonical `done/<id>.md` target exists and is not the
member's own file. A `todo` member that is the head of the column may merge: the Planner runs before
the Developer is dispatched, so the head is unclaimed, and the `in-progress`/`review` refusal is the
race guard. A member already at its own canonical `done/<id>.md` (a crash between `commit()`'s write
and rename) merges in place, the same `isSameFile` exception `commit()` uses; a stray file there is
invisible to `normalize`, so the refusal names removing or renaming it. A member's appended
`## Superseded` section is the only body write any board command makes.

**`to-plan` is the analyzed queue (owner, 2026-12-08).** `to-analyze` is intake; Analysis moves a
finished, sized ticket to `to-plan`, and the writer refuses `to-plan` without exactly one `size:*`.
The board lints `to-plan` checklists and includes `to-plan` + `todo` in merge candidates. The
Planner alone moves `to-plan` → `todo`.

**The process stats read the board and the records, never a second ledger (2026-12-07).**
`tools/board/src/commands/stats.ts` (`pnpm board stats`) counts delivered `done/` tickets by their
one `size:*` label, sums each ticket's `tmp/gate/<id>/*.exit.json` `durationMs` (a missing record is
a gap, not a zero), counts its `## Dev lead review` headings, groups `superseded` members under the
umbrella their `Merged into` line names, and counts `FLAKY_TEST.md` data rows; it writes nothing.

**The board's read-only reports are `tools/board` commands (2026-12-08).** `audit`, `stats`,
`cites`, `merge-candidates` and the three `lint-*` commands are separate modules under
`tools/board/src/commands/` registered in `src/registry.ts`; each keeps the old query's JSON shape
and exit code. The audit imports `treePathDrift` from `@repo/workspace-state`, never `tools/gate`.

**The board compares `order` with one rule (2026-12-06).** `compareOrder` in
`tools/board/src/model/order.ts` is the only comparator: `compareTicketOrder`, the `mergeTickets`
anchor filter, `nextOrder`, and `compareTickets`/`compareMergeMembers` all call it, so all-digit
keys compare numerically, a missing key sorts last, and `a0A` precedes `a0a`. A `place`/`merge`
renumber, a `new` allocation and `list --stage <column> --limit 1` therefore name the same ticket. A
present-but-empty `order:` (bare `:`, `null` or `~`) is dropped by `readTicket()`
(`tools/board/src/model/frontmatter.ts`), so it feeds `compareOrder` `undefined`; a quoted
`order: ""` stays the empty string.

**A file whose name is not `<id>.md` is reported too, when it is that id's only file**
(`warnMisnamedTickets()` in `tools/board/src/board/read.ts`, stderr and stdout-neutral like the id
check, 2026-11-16): the check compares the file stem against the frontmatter `id`, never a `-<n>.md`
pattern, because a canonical id may end in the hash or a legacy date
(`missing-fonts-in-export-2026-11-14` is a legacy id). An id with several files is left to
`warnDuplicateIds()` so a numbered sibling gets one warning, not two. The fix is a rename to
`<id>.md`, not a deletion: the file may be the id's only record.

**Cite the symbol or anchor _and_ the `file:line`; the anchor is what survives a shift.** The role
definitions use it — a defect ticket in `developer.md`, a `### Noticed, not done` item in the same
file, a review finding in `code-reviewer.md`, a ticket authored in `analyzer.md`, an Architectural
Drift in `architect.md` — so where a ticket cites a `file:line`, keep it and add the symbol or
anchor beside it: a bare `:39` is stale after the next change, while "`CARD_RULE` in
`columnWidthReader()`" cannot go stale.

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
is Blocking and keeps the card in `review`. The Analyzer (`analyzer.md` § Analysis › Write the spec)
and the Developer (`developer.md` step 8) author checklist items; the Code Reviewer admits the card
against this definition (2026-11-25).

**A third-party carrier is not a judgement surface** (owner, 2026-11-30). An item that asks the
owner to paste the link into a chat or mail client is not `subjective`: the in-repo claim is the
payload length a failing-capable test pins, and a carrier that truncates the link is a defect
against the chosen ceiling, not an owner decision. If the app-side claim has no test, the item is
that test ticket; if it has one, the checklist is empty and the ticket closes to `done`.

**An item whose subject is `agent_memory/` prose — a reading that two passages now agree, that a
memory sentence matches the code — is never an owner item** (owner, 2026-11-26): `agent_memory/` is
the agents' shared record. Its subject settles it, so the Code Reviewer's read makes it `verified`,
never `subjective`, and the ticket closes to `done`; a memory-only change must never produce an
`owner-review` card.

## A re-review is incremental, not a second first review (2026-12-06)

**A review writes `tmp/review/<id>/verified.json` — `ticket`, `tree`, `treePaths`, `untracked`, the
verified paths and the verdict time — because `pnpm gate` clears the gate record on its next run.**
The next pass diffs that snapshot against the new tree: the differing `treePaths` keys **and** the
untracked non-ignored paths whose membership or digest differs are the delta, the Approach runs only
over the delta and the prior findings. `treePaths` alone cannot be the authority because the
developer's fix adds files still untracked (`treePaths` is built from `git ls-files`), so
`untracked` — `git ls-files --others --exclude-standard`, hashed like `treePaths` — is stored and
diffed beside it; `treeReport()` in `@repo/workspace-state` produces all three in one call and
`untrackedDrift()` names the paths that differ, so the snapshot, the gate record and
`board audit`/`check-result` share one definition of the tree; the coarse `tree` moves for the
untracked `icons/` churn too, so it prompts a look but is never the delta. The first review is
always full, and the full pass also returns when the delta touches a shared helper, a gate, a public
identifier or the code a `RISK-*` row cites, when the snapshot is missing or lacks either map, or
when `tree` differs while both maps match. The mode is in `code-reviewer.md` § Re-review.

**Review findings carry ticket-scoped stable ids — `B1`, `S1`, `N1` — written in `code-reviewer.md`
§ Output Format.** A finding keeps its id across every re-review and is never renumbered; a new
finding appends to its group's series and a resolved one is marked resolved by id. A fix Result
answers each prior id with a `| id | change | proof |` row (`developer.md` step 8), and a re-review
uses the unresolved ids as its agenda. A fix hand-over missing an id's row stops rather than returns
to review (`developer.md` § Stop conditions).

## A comment carries only what the code cannot (owner, 2026-11-27)

**A comment earns its place only by stating what the code cannot: why, an invariant, a trap, a unit
or coordinate space, an ordering or dependency, "called exactly once", or a public-id / URL
format.** A comment that restates the declaration beside it, or narrates the next statement, is
removed; a module header that is _why_ all the way down is verbose, not redundant, and shortening it
is a design act rather than a cleanup. A "what" the reader cannot infer stays — `in client px` and
`exactly once on release` are not derivable from `number` or a signature.

**A barrel (`src/index.ts`) carries no rationale of its own:** the fact is documented by the module
that owns it, so a re-export comment only disambiguates a name the export alone does not.

## Deliberate exceptions (not bugs — do not "fix")

- **Classic exports carry no embedded fonts** — it uses the OS stack (`typography.fonts: []`).
- **No legacy `localStorage` migration:** unknown keys and old payload versions fall back to the
  default style/model by design.
- **Upper-case text: the rule is `design-constraints.md`'s (`NO all-caps anywhere`).** A test
  asserts it; do not "improve" it.
- **`?validate-styles` writes only to the console** — a developer affordance, not a UI feature.
- **The footer says CC BY 4.0 while the code is MIT** — dual licensing, see `licensing.md`.

## Settled by the shared-package refactor — do not reopen without asking

- **The three renderers, editors and models stay separate.** Pyramid geometry (trapezoids, one
  wobble per side), graph geometry (Catmull-Rom, densify-then-jitter) and the mindsets' plane/region
  renderer share an idea, not a computation; only the _vocabulary_ (`@repo/styles`) and the shared
  controls (`@repo/ui`) are shared.
- **`PALETTE` is not shared** — the arrays are seeded differently on purpose.
- **Public identifiers never change:** style ids, `#s=`, `#p=`, `model-builders:*` storage keys,
  bundle names, `data-*` editor attributes and class names a test selects.
- **The e2e worker count, timeouts, retries and `maxDiffPixels` are not refactoring levers**, and a
  **visual baseline is only reseeded for an intentional visual change**, in its own change — and
  **the developer does that reseed** when the ticket calls for it (owner, 2026-11-14: the owner
  reviews the pixels in Git, so leaving the suite red for a later hand-off is not deferred work).
- `packages/builder/src/payload.ts` (not `hash.ts`) is the `#p=` envelope; the FNV-1a seed hash in
  `@repo/svg` is the other one.
- **The payoff of plumbing work is one implementation, not fewer lines.**
- **The delivered shape (chunks 1–7, 2026-11-10; do not reopen):** one style pipeline per app
  (`vocabulary.ts` + `defineStyle` seeds + `defineStyleRegistry`), one manifest per app
  (`src/builder.ts` via `defineBuilderManifest`, booted by a four-line `index.ts`), one toolbar
  composer (`createToolbarComposer`), one key dispatcher (`defineKeymap`/`bindKeymap`), and
  `STYLE_MENU` as the only style-id list. The size budget — **400** lines per source file, app
  (`apps/*/src/**/*.ts`), package (`packages/*/src/**/*.ts`) or tool (`tools/*/src/**/*.ts`), with
  no exceptions, and **120** for the `editor.ts` entry where an app ships one (a scaffold weighs
  only its 400s) — is a gate (`tests/workspace/file-size.test.ts`), not a guideline.
- The `_`-prefix for an unused parameter is enforced by `noUnusedParameters`; no audit is needed.
