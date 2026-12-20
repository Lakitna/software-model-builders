# model-builders: agent memory

Standing rules, deliberate exceptions and durable facts for this repo: a family of WYSIWYG model
builders (test pyramid, shift-left-right graph, test automation mindsets, more added as data)
shipped as one static site from one pnpm workspace. Each builder is its own `apps/` package (model,
render, editor, styles) built from the shared packages; shared code is bundled at build time.

## Topic index

Each topic file beside this one opens with its own scope. The cue tells you which file is relevant;
load it only if the ticket's `## Read first` names it.

- `build.md`: load when a change touches `pnpm build`, `tsdown`, the site assembly or the build
  pipeline.
- `monorepo.md`: load when a change touches workspace layout, the catalog, dependency choices or
  ports.
- `chrome-ui.md`: load when a change touches header chrome, shell behaviour, the inline text editor
  or the colour picker.
- `styles.md`: load when a change touches `src/styles/`, the canvas vocabulary, the style validator
  or style tokens.
- `fonts.md`: load when a change touches `src/fonts.ts`, `fonts.generated.ts` or font loading and
  injection.
- `rendering.md`: load when a change touches the fill rule, gradients, hatches or opacity.
- `layout-and-export.md`: load when a change touches legend wrap, sheet layout or export dimensions.
- `model-and-shapes.md`: load when a change touches the model, `#p=`/`#s=` state, presets or shapes.
- `tests.md`: load when a change touches test tiers, suites or `tests/REQUIREMENTS.md`.
- `useful_tests.md`: load when judging, keeping or removing a test.
- `useful_risks.md`: load when judging, keeping, merging or retiring a risk entry.
- `shift-left-right.md`: load when a change touches the shift-left/right graph builder.
- `design-constraints.md`: load when a change touches visual design, the all-caps/accent rules or
  the owner's constraints.
- `licensing.md`: load when a change touches `LICENSE`, the footer or font redistribution.
- `test-automation-mindsets.md`: load when a change touches the Test Automation Mindsets builder.
- `skills.md`: load when a change touches `.agents/skills/`, `.opencode/agents/`, a `SKILL.md`,
  skill frontmatter, or how a skill or agent definition is written.

`PLAN*.md`, `TASKS.md` and `TARGET_ARCHITECTURE.md` are **scratch**: nothing load-bearing (no test,
script, build step, doc or code comment) may read them. Knowledge that must survive goes here or in
`ARCHITECTURE.md`, and a durable comment may point at `ARCHITECTURE.md`, never at a scratch plan or
target. `PLAN*.md`, `TASKS.md` and `ISSUES.md` are in `.gitignore`; `TARGET_ARCHITECTURE.md` is not,
so delete a target doc rather than commit it. `useful_tests.md` and `useful_risks.md` are durable
procedures here; do not recreate them at root (owner rule). A new hand-maintained root scratch `.md`
needs an entry in both `.gitignore` and the formatter's ignore list (`.oxfmtrc.json`
`ignorePatterns`). A plan's ID series is scratch too, except `T`, which belongs to `TASKS.md`. **A
plan that closes is deleted in the same pass** (owner rule): move its durable half here first, then
remove the file, because a closed plan on disk is mistaken for live work.

## The memory is shared; the architecture map is not

**`agent_memory/` is a shared record, not the Architect's private notes.** Developer, Analyzer,
Reviewer and Architect all append verified durable facts to the matching topic file, in the change
that makes them true; the board-only Planner writes none. Only `ARCHITECTURE.md`,
`TARGET_ARCHITECTURE.md` and deliberate map redefinition are Architect-only (owner rule).

**Planning runs once at the round boundary, before the first Developer dispatch.** The Planner
(`.opencode/agents/planner.md`) merges compatible tickets in `to-plan` and `todo`, promotes sized
`to-plan` tickets and sets initial `todo` order; it reads the board, not the code, and runs no gate.
The Analyzer moves a finished, sized ticket from `to-analyze` to `to-plan` and never merges,
promotes or orders. **`backlog` is the owner's intent column:** the Planner never moves a ticket out
of it, and a ticket enters `to-analyze` only when the owner moves it. **`to-plan` is the analyzed
queue:** the writer refuses `to-plan` without exactly one `size:*`, the board lints `to-plan`
checklists and includes `to-plan` and `todo` in merge candidates, and the Planner alone moves
`to-plan` to `todo`.

## Commits belong to the owner

**Never run `git commit` or any commit-producing command.** When a change is complete and verified,
report the state and ask the owner to commit.

The `git` block in `opencode.jsonc` is read-only, and deletion is not bounded there. No rule stops
`Remove-Item`, so a tracked deletion belongs in a ticket's diff, where the diff and `git status`
catch it. Read a reflog with `git log -g --oneline -n <n>`; only the exact `git reflog` and
`git reflog show*` are allowed, and other reflog forms fall to the deny.

## A defect is not fixed inline

**When you find a bug, report it and carry on; fix it in a separate, reviewed change.** Record it on
the board as a **new** ticket with `status: to-analyze` (owner rule): the queue is the status
`pnpm board list --stage` filters on, not a tag. **Every role that files a ticket uses that status,
the reviewer included.** A ticket filed in another column is invisible to the analyzer and never
fixed. No role files straight into `todo` except the Planner, and only its merge umbrella. What a
resolved issue taught us belongs in the matching `agent_memory/` file: the board is the log, the
memory is the record, so code comments point here, never at a ticket. A test that pins an
expected-red defect states the observed value and the `RISK` id it cites.

**Adjacent defects are a tail, not a queue to drain.** A review can file a low adjacent-defect
ticket on almost any change (a stale path, a stale title, a backtick tag), and fixing one can
surface another. The round reports the tail and carries the change forward instead of holding the
change or extending the round to zero. A chain needed to make the change under review safe is a
Should-fix in that ticket, because the change shipped half a contract
(`.opencode/agents/code-reviewer.md`).

## A question is a board state, not a chat message

**A ticket that needs the owner is parked in `status: questions`.** When the analyzer cannot settle
a ticket from the code, it parks it. `to-analyze` and `questions` are two states of one ticket,
never both; every role skips anything in `questions`.

**An agent that cannot decide never asks the owner in chat and never waits for permission.** It
appends `## Options for owner` to the ticket: two or three concrete ways forward, each with its
one-line cost, then a recommendation, then the hand-back line
`answer inline, then move the ticket to to-analyze, to-plan or todo`. It moves the ticket to
`questions` with `pnpm board move` and stops work on that ticket only. **A Developer invocation
moves at most one ticket:** a park or a hand-over ends the Developer's run, and the orchestrator
dispatches the next ticket. Developer, Analyzer and Reviewer use this one shape. The Architect is
exempt because it is owner-invoked and never holds a round; its findings go in its report.

**`questions` is the owner's column.** No role dispatches it, moves it, reopens, re-options or
re-raises a ticket already there, nor one in `backlog` labelled `open_questions`, and no agent
counts its age or names it as a risk. A ticket parked this round is reported once with its options;
after that it is silent (owner rule).

**If the decision is answerable from the code, the ticket, `ARCHITECTURE.md` or a test, it is not a
question:** decide it and record the choice in the Result. `## Options for owner` is only for a
genuine owner-only category — a product/visual intent the ticket does not state, a public
identifier, a package boundary, a product/policy trade-off, or a missing artefact. A board move, a
role-boundary mechanic or a trivial ticket-text correction is not one: it is answerable from the
code, definitions or board-move rules, so decide and resume or route it to the Planner or Analyzer.
A genuine collision between sources is parkable only when it lands in an owner-only category.

**A same finding escalates only when it is substantive; a meta-wrapper ticket is never filed.** A
same finding on a second review escalates to the owner only for a substantive finding (code,
behaviour, scope or design). A purely ticket-body factual claim goes through the Developer's
in-place correction path (`.opencode/agents/developer.md` step 8), not `questions`, at any return.
No ticket whose Work is "edit another ticket's body" is filed — a meta-wrapper request routes the
body change directly to the Planner (board move) or the Analyzer (spec rewrite).

## Coverage handoffs

**A coverage handoff is a board record on its origin ticket, never a chat message, a second ledger
or a sidecar inbox.** The Code Reviewer has two paths. On a ticket it delivers to `done` it settles
mechanical, already-verified ledger edits itself — a new `**Tests**` bullet for a spec or case it
checked against the row's existing claim, a retitled or reworded `**Tests**` bullet whose test title
it verified, or a `Verified` date refresh (`read, YYYY-MM-DD`) for a row whose evidence it
re-verified — prose-only within the existing row, formatted with `pnpm exec oxfmt <ledger>`, never
changing a row's claim. On a ticket delivered to `owner-review`, that edit waits until the owner
closes the ticket (or the reviewer opens a record), so no tracked `RISKS.md` write lands inside the
ticket's gate-record→close window. It emits a coverage handoff with
`pnpm board coverage-handoff open` under the ticket's `## Coverage handoff` section
(`### Coverage handoff CH<n> — open`, `coverage-handoff` label) only for a ledger decision it cannot
settle: a new risk or failure mode, a `Status`/`Tier`/`Red if`/ `Mutation` (or `Rating`/`Failure`)
change, a bundled row needing a split, a suspected gap, or a coverage-filed ticket. The record
stores the verified tree and review, and stays bounded: the reviewer never makes a ledger decision,
never dispatches the `test-coverage-reviewer` or waits for a non-blocking handoff, and never decides
the verdict. The `test-coverage-reviewer` resolves the same record as the sole owner of every ledger
decision and of the failing-capable judgement — `Failure`, `Red if`, `Mutation`, `Status`, `Tier`,
`Rating`/`Impact`/`Likelihood`/`Kind`, row add/remove/merge/split/retire, gap acceptance,
`untestable` acceptance, coverage-filed ticket verdicts, whole-ledger audits, seeding and risk
retirement — and returns the outcome, rows, tickets and evidence there, and never moves a card,
writes a `## Dev lead review`, alters the reviewer's evidence or decides the verdict; the ledger
rules stay in `agent_memory/tests.md`. Dispatch belongs to the orchestrator or the owner: a blocking
`coverage-handoff` record drains individually at a safe boundary and keeps its ticket in `review`
until the coverage verdict returns, while carry-forward (`blocking: none`) records are queued as
visible debt after close and all accumulated open ones whose origin ticket is `done` (closed)
resolve in one batched `test-coverage-reviewer` dispatch at the round boundary, before the next
Planner cycle; a carry-forward record on an `owner-review` ticket waits until the owner closes it,
so its ledger write never lands inside the origin's gate-record→close window. The orchestrator may
also run a scoped carry-forward pass in parallel with a Code Reviewer review turn on an earlier
closed ticket's record(s): the pass may read and probe during the review turn, but its ledger write
and handoff resolution wait until the review turn has returned and the reviewed ticket's
gate-record→close window has shut — `done` (record history at audit), or the owner closing an
`owner-review` ticket — holding the write through `owner-review` and a `todo` bounce, or leaving the
record to the round-boundary batch, held if the pass finishes first; if the pass outlives the review
turn, the orchestrator holds the next Developer dispatch until the ledger write lands (or leaves the
record to the round-boundary batch). The ledger-window guard still forbids any ledger write inside
an active ticket's gate-record→close window, and no coverage dispatch runs during a gate run. The
review writes `ARCHITECTURE.md`, `agent_memory/`, tickets and, on a `done`-delivered ticket, its
mechanical `RISKS.md` ledger edit while the pass writes the scoped `RISKS.md` ledger and tickets;
the one-writer rule extends to every `RISKS.md`, so if both would write the same ledger the review's
mechanical edit proceeds in its review turn and the carry-forward record exits the overlap to the
round-boundary batch. Blocking records stay per-ticket in `review`. Whole-ledger audits, seeding,
risk retirement and `untestable` acceptance stay owner-invoked. A carry-forward (`blocking: none`)
record resolved after close may write `RISKS.md` with no re-gate or prune of the closed ticket,
because a `done` ticket's record is history; a blocking record still re-gates before close. A
mechanical edit is not a handoff and does not re-gate; it is made only on a ticket delivered to
`done`, whose record is history at audit, while on a ticket delivered to `owner-review` it waits
until the owner closes the ticket (or the reviewer opens a record). The role steps live in
`.opencode/agents/code-reviewer.md`, `.opencode/agents/test-coverage-reviewer.md` and
`.opencode/agents/orchestrator.md`.

## A board snapshot is not a ticket premise

**A count, a column, or "N tickets in `to-analyze`" is transient board state, never evidence in a
ticket's spec sections** (`## Goal` through `## Assumptions`). Name the specific ticket id or the
policy instead, and put the board snapshot in the run report. An Assumption is a decision with a
one-line reason. `kanban-write-ticket` §Point, don't paste extends to the board: point at it, never
paste it. **`pnpm board lint-premises`** guards the rule on the ticket body's spec sections and
exits 1 on a finding.

## Report only what the tooling can prove

**A claim about a file's bytes must come from a tool that reads those bytes correctly.** A
`Get-Content` or `Select-String` dump in Windows PowerShell 5.1 decodes UTF-8 as ANSI and prints the
cp1252 mojibake of an em dash for the em dash in a clean file (the code points are not written here
because `verify:encoding` rejects that literal sequence). A mojibake or line-ending report built on
that dump is a false defect, and acting on one corrupts the file it named. Use
`Get-Content -Encoding utf8` to read; `Out-File -Encoding utf8` writes UTF-8 on 5.1 with a BOM
(`[IO.File]::WriteAllText($path, $text, [Text.UTF8Encoding]::new($false))` is the BOM-less form). A
bare `>` still writes UTF-16LE whatever the encoding.

**A wrong or unprovable count is dropped, not corrected or escalated (owner rule).** When a Result's
file count is not proved by the tooling, remove the count from the sentence instead of adjusting it
or parking the ticket over it; the count proves nothing the gate does not already prove. An
incidental number or count is omitted from a Result unless a gate record or command output requires
it or a claim depends on it; if it is not load-bearing, omit it. The owner's answer to the
2026-12-19 `migrate-tools-tier-a-7ac2746fa1` S1 escalation: "If a file count is a problem, remove
the freaking count."

**A false or inaccurate Result sentence is corrected in place.** A review finding about a false or
inaccurate sentence in an earlier `## Result` is corrected by editing or removing that sentence in
place; a later Result never contradicts it or leaves it standing. Its review-fix table row cites the
corrected sentence and its ticket line, and quotes any "now says X" claim verbatim.

**`rg` is absent on the shell PATH; the `grep` tool is unaffected.** `Get-Content` and
`Select-String` are the shell tools here.

**A console dump best-fit-maps what it cannot encode, so a heading read off the terminal is not the
file's bytes.** It may print a hyphen where the file holds an em dash, with no mojibake to betray
it, so a regex written from that output misses every entry. Confirm a separator with the `grep`
tool.

**An argument with embedded double quotes is split before a native command sees it (Windows
PowerShell 5.1).** `git grep -n '"resource": "git reflog'` reaches git as a pattern plus a `reflog`
revision and exits 128. Drop the inner quotes or use the `grep` tool, and quote the form you ran.

**`*>` in Windows PowerShell 5.1 writes native output wrapped at the host width, so a count read
back from that file can undercount.** Count in the script that produced the output, or re-write the
run with `Out-File -Width 5000`, and quote the count.

**`Get-Date -Format '…Z'` appends a literal `Z` to local time.** Use `[DateTime]::UtcNow`, or omit
the `Z`.

**A killed run is neither red nor green.** Windows PowerShell loses the exit code when a command is
interrupted, and `pnpm` is a `.cmd`, so an interrupt makes `cmd.exe` ask
`Terminate batch job (Y/N)?` and the shell waits at that prompt. Answer `N` or kill the terminal
rather than debugging the hang. Run a gate through `pnpm gate verify --ticket <id>`: it makes its
own directory and writes the record. To redirect a direct `pnpm verify` (owner runs only), create
the directory first because `*>` creates none, and echo the run's own code:
`New-Item -ItemType Directory -Force ./tmp/gate/owner | Out-Null; pnpm verify *> ./tmp/gate/owner/verify.log; echo "VERIFY_EXIT=$LASTEXITCODE"`.
`./tmp/` is gitignored. The log stays until hand-over; read it back, then clear it once with
`Remove-Item ./tmp/gate/<id>/*.log` and prove `(Get-ChildItem ./tmp/gate/<id> -File).Count` is 0. A
run with no `*_EXIT=` line was killed; re-run it.

**`pnpm --filter <pkg> <script> -- <args>` drops the args.** The separator is consumed before the
script sees it, so Playwright runs the whole suite and a filtered run looks green for the wrong
reason. Use `pnpm --filter <pkg> exec <bin> <args>` and treat any other form as unproven. The
selector must be the workspace package's `name` (`@repo/app-test-pyramid`), not its directory
basename: a selector that matches nothing prints `No projects matched the filters` and exits 0.

## A batched request that partly cannot be done leaves an ID

**When one request carries several tasks, analyse and file anything you cannot do right away in
`TASKS.md`** (`T1`, `T2`, … in that order, never reused) and name it in the reply. An entry records
what was asked, why it was deferred, the analysis and what would unblock it. When it ships, the row
is **removed**, not marked done, and its durable half moves into the matching `agent_memory/` file.
A single-task request never creates an entry.

## A workaround is not a fix

**Never present a workaround as a fix unless the owner says so.** Lowering a worker pool,
suppressing a lint rule, adding a retry or raising a timeout makes a symptom disappear while the
defect remains. When you cannot fix a defect properly, leave the configuration as it is, record it
as a `to-analyze` ticket with the evidence and the durable fix, and say plainly that it is unfixed.
Only the owner can accept a workaround; it then belongs under "Deliberate exceptions", never
described as fixed.

## An `in-progress` ticket is not proof of an orphan

**A ticket at `in-progress` with no round of yours running may be owned by another orchestrator or
session.** Before adopting or re-dispatching it, look for a live sibling: `tmp/gate/gate.lock`, a
running `pnpm gate` or `pnpm verify`, or a fresh `tmp/gate/<id>/` record. Two agents on one ticket
corrupt its evidence; the lock serialises runs, not board ownership.

## The board is one file per id, and `done/` is where a done ticket lives

- **A `done` ticket belongs in `done/{id}.md`; `archived/` is history, not storage.** `--stage done`
  reads `done/` alone; `--include-archive` adds `archived/`, and the unfiltered list skips
  `archived/` unless that switch is passed. When the same id exists in both places, delete the
  `archived/` copy and leave `done/` untouched; deleting `done/` removes the ticket from the
  extension's done column.
- **`archived/` is history, and one switch scopes the reports.** The listing, `pnpm board audit` and
  `pnpm board cites` share `--include-archive`. A `done` ticket closed before the review-heading
  rule, with neither `## Dev lead review` nor `## Wontfix`, stays in `archived/`, which the
  preflight skips, because inventing a verdict and claiming "won't fix" are both false.
- **Before filing a defect, search `to-analyze`, `to-plan`, `todo` and `done/` for the same symbol
  or `file:line`; if a record exists, amend it instead of minting a second. One defect, one
  record.**

Writer facts for changing or running `pnpm board`:

- `new` refuses a title whose `slug()` id already exists in `readAll()` or at either canonical path
  (`<id>.md`, `done/<id>.md`), because `commit()`'s `existsSync` guard covers relocation only, never
  create. Never add a second guard inside `commit`. Probe existence with
  `readAll(directory).find(...)`, because `find()` fails on an absent id.
- `labels` are JSON-quoted on write and read; the splitter handles commas outside quotes and the
  legacy unquoted form. The `--labels <a,b>` grammar is unchanged, so a comma-bearing label survives
  a read and write but cannot be set through that flag.
- `epic` is the legacy nullable field and stays unset; every other unknown field round-trips as the
  string `null`.
- `move` keeps the ticket's old `order`, so a promoted ticket can land at the head of a column.
  Promote with `move` then `place <id> --bottom`, or `place <id> --before <blocked>`. `place` is the
  only way to change position. A finished ticket moved to `to-plan` keeps its old `order` by design
  (owner rule): Analysis does not `place`, and only the Planner orders `todo`.
- `new` and `place` serialise read-then-write through a per-board `.write.lock` in the board
  directory. A blocked writer waits (polling, about 10 s) and announces the holder on stderr; a
  dead-holder lock is recovered. `move` stays outside the lock.
- `move --labels` replaces the whole label set, not a merge, so any labelled move (a promotion
  adding `size:*`, a `wontfix` close, and so on) must pass every label the ticket already carries.
- `move` stamps `completedAt` only on entry to `done`, clears it when leaving `done`, and keeps it
  on a relocation inside `done`. `status`, not the folder, declares the answer.
- A closing column needs the body heading that records who checked it. `move` and `new` refuse
  `done` and `owner-review` without a real `## Dev lead review`; `## Wontfix` (Analyzer) and a
  merged member's `## Superseded` (Planner) are `done`-only exemptions. A hand edit bypasses the
  writer, so `pnpm board audit` exits 1 naming a closed ticket with no review section;
  `--include-archive` also names a recognized close stranded in `archived/`. `audit` is the
  orchestrator's preflight, not part of `pnpm verify`. It reports a concrete citation of the
  ticket's own record whose tree drifted only for an `owner-review` ticket (a `done` ticket's record
  is history, present or pruned), a citation of another board id as `foreign ticket`, and an
  existing record that names another ticket or whose non-zero exit is undiscussed. An absent own
  record is `missing` only for `owner-review`. An abandoned `done` ticket — closed with the unfenced
  `## Wontfix` heading (the record is the heading, not the `wontfix` label) — is skipped entirely by
  `audit` in both scopes, including its cited gate records and any archived-placement finding;
  `owner-review` and a fenced heading are not abandoned. Record wording lives in `SKILL.md`.
- **`merge` retires members with `## Superseded`; it is allowed only for `done`.**
  `pnpm board merge <umbrella-id> <member-id> <member-id>...` (at least two members) takes one
  `withBoardLock`, places the existing `todo` `size:m` umbrella at the earliest member's order, and
  commits every `to-plan` or `todo` member with exactly one `size:xs` or `size:s` to `done/` with a
  `## Superseded` section and the `superseded` label, keeping its other labels. It refuses before
  writing when any precondition fails, including a repeated member, an umbrella listed as a member,
  another ticket's `## Preconditions` naming a member, or a stray canonical `done/<id>.md` target.
  The appended `## Superseded` section is the only body write any board command makes.
- A `backlog` exit has no CLI path (owner rule): `move` refuses every exit from `backlog` with no
  flag or environment escape, so the owner promotes a backlog ticket with the VS Code extension or a
  hand edit, and `audit` cannot detect the exit.
- `pnpm board stats` reads the board and gate records, never a second ledger; missing records are
  gaps, not zeros; it writes nothing.
- `compareOrder` in `tools/board/src/model/order.ts` is the only comparator; a `place` or `merge`
  renumber, a `new` allocation and `list --stage <column> --limit 1` name the same ticket. A
  present-but-empty `order:` is dropped on read; a quoted `order: ""` stays the empty string.
- **Cite the symbol or anchor _and_ the `file:line`; the anchor is what survives a shift.** A bare
  `:39` is stale after the next change, while "`CARD_RULE` in `columnWidthReader()`" cannot go
  stale.

## `owner-review` is a limit, not a target (owner rule)

**The owner wants as many tickets delivered as possible and the review load kept small:** three
tickets waiting in `owner-review` is a **hard limit and never a goal**, and the owner is happier
when the limit is never reached. A round ends on delivered work, not on a filled column. A ticket
enters the column only when one of its manual checks is genuinely `subjective` under the definition
below, never to fill it. The operational form belongs in `.opencode/commands/sprint.md` and the
round-end rule in `.opencode/agents/orchestrator.md`; this section is the rule those files must say.

## A `subjective` item is a falsifiable claim, not an excuse

**`subjective` tags a `## Manual checklist` item that no instrument can settle, and the item must
prove that.** The tag requirement is in `code-reviewer.md` steps 10 and 11, and a tagged item is one
the owner will be asked to tick. Each carries three things:

1. **The instrument it defeats:** which baseline or test would settle it, and why none can. If the
   honest answer is only "no test covers it", the item is a **test ticket**, not an owner item.
2. **An artifact of the current tree** the judgement is made against: a baseline pair, a preset
   name, a screenshot; never "the way it looked before". If it cannot be named, the card is not
   reviewable.
3. **One falsifier:** "what wrong looks like", in a sentence.

**The tag is the only key:** an untagged `not verified — owner to run in owner review` is Blocking
and keeps the card in `review`. The Analyzer (`analyzer.md` § Analysis › Write the spec) and the
Developer (`developer.md` step 8) author checklist items; the Code Reviewer admits the card against
this definition.

**A third-party carrier is not a judgement surface (owner rule).** An item that asks the owner to
paste the link into a chat or mail client is not `subjective`: the in-repo claim is the payload
length a failing-capable test pins, and a carrier that truncates the link is a defect against the
chosen ceiling. If the app-side claim has no test, the item is that test ticket; if it has one, the
checklist is empty and the ticket closes to `done`.

**An item whose subject is `agent_memory/` prose, meaning a reading that two passages now agree or
that a memory sentence matches the code, is never an owner item (owner rule).** Its subject settles
it, so the Code Reviewer's read makes it `verified`, never `subjective`, and the ticket closes to
`done`; a memory-only change must never produce an `owner-review` card.

## A re-review is incremental, not a second first review

**One Code Reviewer session and one Developer session serve each ticket.** After a changes-requested
verdict the orchestrator re-dispatches the rework to the Developer session that implemented that
ticket and the re-review to the Code Reviewer session that issued the prior verdict on it, by
reusing that ticket's `sessionID`. A fresh session is used only when the prior one is unavailable or
interrupted, or the ticket was changed outside the review loop (owner/Architect/Analyzer scope
rewrite); then the ticket record and `tmp/review/<id>/verified.json` are the recovery path. A
session is never reused for a different ticket, and a fresh-session rework or re-review while the
prior ticket session is available is a process defect.

**A wide change makes the approving sweep slow.** Removing a whole tool or package makes the
downstream citation sweep over `to-plan` and `todo` tickets long (many minutes, with probe files
written under `tmp/review/<id>/`); do not mistake that for a stalled reviewer, do not start another
board writer meanwhile, and let the sweep finish or defer it to a follow-up pass on a held round.

**A review writes `tmp/review/<id>/verified.json`** holding `ticket`, `tree`, `treePaths`,
`untracked`, the verified paths and the verdict time, because `pnpm gate` clears the gate record on
its next run. The next pass diffs that snapshot against the new tree: differing `treePaths` keys and
differing `untracked` membership or digests are the delta, and the Approach runs only over the delta
and prior findings. Both maps are needed because a fix adds untracked files (`treePaths` is built
from `git ls-files`). `treeReport()` in `@repo/workspace-state` produces all three in one call and
`untrackedDrift()` names the differences. The coarse `tree` moves for untracked `icons/` churn, so
it is never the delta. The mode is in `code-reviewer.md` § Re-review.

**Review findings carry ticket-scoped stable ids (`B1`, `S1`, `N1`).** A finding keeps its id across
re-reviews and is never renumbered; a new finding appends to its group's series, and a resolved one
is marked resolved by id. A fix Result answers each prior id with a `| id | change | proof |` row
(`developer.md` step 8); re-review uses unresolved ids as its agenda; a fix hand-over missing a row
stops (`developer.md` § Stop conditions).

## A comment carries only what the code cannot (owner rule)

**A comment earns its place only by stating what the code cannot: why, an invariant, a trap, a unit
or coordinate space, an ordering or dependency, "called exactly once", or a public-id / URL
format.** A comment that restates the declaration beside it, or narrates the next statement, is
removed; a module header that is _why_ all the way down is verbose, not redundant, and shortening it
is a design act rather than a cleanup. A "what" the reader cannot infer stays. **A barrel
(`src/index.ts`) carries no rationale of its own:** the fact is documented by the module that owns
it, so a re-export comment only disambiguates a name the export alone does not.

## Deliberate exceptions (not bugs; do not "fix")

- **Classic exports carry no embedded fonts.** It uses the OS stack (`typography.fonts: []`).
- **No legacy `localStorage` migration:** unknown keys and old payload versions fall back to the
  default style/model by design.
- **Upper-case text: the rule is `design-constraints.md`'s (`NO all-caps anywhere`).** A test
  asserts it; do not "improve" it.
- **`?validate-styles` writes only to the console:** a developer affordance, not a UI feature.
- **The footer says CC BY 4.0 while the code is MIT:** dual licensing, see `licensing.md`.

## Settled by the shared-package refactor — do not reopen without asking

- **The three renderers, editors and models stay separate.** Pyramid geometry (trapezoids, one
  wobble per side), graph geometry (Catmull-Rom, densify-then-jitter) and the mindsets' plane/region
  renderer share an idea, not a computation; only the _vocabulary_ (`@repo/styles`) and the shared
  controls (`@repo/ui`) are shared.
- **The shell editor contract lives once in `@repo/ui`.** Each app's editor interface extends
  `EditableApp` (`apps/<app>/src/editor/host.ts`) and its editor modules type the host as
  `EditorHandlers<Model>`; no app declares a local `EditorHost`.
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
- **The delivered shape (chunks 1-7, 2026-11-10; do not reopen):** one style pipeline per app
  (`vocabulary.ts` + `defineStyle` seeds + `defineStyleRegistry`), one manifest per app
  (`src/builder.ts` via `defineBuilderManifest`, booted by a four-line `index.ts`), one toolbar
  composer (`createToolbarComposer`), one key dispatcher (`defineKeymap`/`bindKeymap`), and
  `STYLE_MENU` as the only style-id list. The size budget — **400** lines per source file, app
  (`apps/*/src/**/*.ts`), package (`packages/*/src/**/*.ts`) or tool (`tools/*/src/**/*.ts`), with
  no exceptions, and **120** for the `editor.ts` entry where an app ships one (a scaffold weighs
  only its 400s) — is a gate (`tests/workspace/file-size.test.ts`), not a guideline. Its
  `lineCount()` is `read().split('\n').length`, so a file at the `<=400` budget holds 399 content
  lines plus the trailing newline and has no headroom.
- The `_`-prefix for an unused parameter is enforced by `noUnusedParameters`; no audit is needed.
