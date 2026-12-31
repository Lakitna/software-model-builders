# Harness process rules

Index: `index.md`; rules: `process.md`. Harness process rules — the process harness's opinionated
conventions; product facts live in the topic `agent_memory/index.md` names for them.

## The memory is shared; the architecture map is not

**`agent_memory/` is a shared record, not the Architect's private notes.** Developer, Analyzer,
Reviewer and Architect all append verified durable facts to the matching topic file, in the change
that makes them true; the board-only Planner writes none. `ARCHITECTURE.md` is shared too: the
Architect owns deliberate redefinition, while the Code Reviewer corrects it mechanically after
implementation (`.opencode/agents/architect.md`, `.opencode/agents/code-reviewer.md`).

**The dependency-auditor owns dependency lifecycle and licence adherence and is read-only.** It
writes board tickets (new `to-analyze` tickets, the `## Dependency sign-off` section and
`dep-signoff` label on a ticket it signs, an owner park) and `agent_memory/dependencies.md` or
`agent_memory/licensing.md`; it edits no source, test, docs, manifest, catalog, lockfile or gate
file. Outdated, advisory and licence checks are not `pnpm verify` tasks, and the app's own licence
stays locked.

**Planning runs once at the round boundary, before the first Developer dispatch.** The Planner
(`.opencode/agents/planner.md`) merges compatible tickets in `to-plan` and `todo`, promotes sized
`to-plan` tickets and sets initial `todo` order; it reads the board, not the code, and runs no gate.
The Analyzer moves a finished, sized ticket from `to-analyze` to `to-plan` and never merges,
promotes or orders. **Re-analysis demotion is a board move, never a `questions` park:** a `todo` or
`to-plan` ticket whose spec needs re-analysis is demoted to `to-analyze`
(`pnpm board move <id> to-analyze`) by the Planner or the Orchestrator; the Analyzer rewrites its
spec and moves it to `to-plan`. **`backlog` is the owner's intent column:** the Planner never moves
a ticket out of it, and a `backlog` ticket enters `to-analyze` only when the owner moves it.
**`to-plan` is the analyzed queue:** the writer refuses `to-plan` without exactly one `size:*`, the
board lints `to-plan` checklists and includes `to-plan` and `todo` in merge candidates, and the
Planner alone moves `to-plan` to `todo`.

## What belongs to the harness and what belongs to the product

- **The workspace engine is an opinionated process harness.** Process method, process policy and
  harness conventions sit hardcoded in it with no config seam and no caller override: tier layout,
  board columns and closing headings, `.devtool/features/`, `tmp/gate/`, the verify plan and task
  names, the `REQ`/`RISK` grammar and chain, the coverage-handoff protocol, file-size budget, the
  `owner-review` limit, memory pruning, the role split, `agent_memory/`, `ARCHITECTURE.md`,
  `tests/REQUIREMENTS.md`/`RISKS.md`. A new project adopts all of it wholesale; it does not tune it.
  Tier and `pnpm` script names are harness conventions, not product knowledge.
- **Import direction follows the tiers.** Product members (apps, packages, tools) may import
  `@repo/harness-*` public entries; no harness member imports an app, package or tool; `packages/*`
  never imports a member of `tools/`. `pnpm boundaries` (`oxcruise.config.ts`) enforces the edges.
- **The tier inventory is closed.** `packages/` holds the six product runtime packages (`builder`,
  `fonts`, `styles`, `svg`, `theme`, `ui`); `tools/` holds the seven product-layer members
  (`builder-scaffold`, `web-build`, `site-build`, `css-audit`, `app-test-config`, `baseline-drift`,
  `e2e-support`); `harness/` holds the engine's generic members and no product content. CLI entries
  build to two shared output folders, `harness/dist/` and `tools/dist/`; the scaffolder's compiled
  entry is `tools/dist/builder-scaffold.js` and its template stays at
  `tools/builder-scaffold/template-builder/`.
- **Product knowledge never enters the engine.** Product knowledge is what the product ships — its
  models, renderers, public identifiers and output shape — listed by the product side
  (`ARCHITECTURE.md` § 6 and § 7). It lives in the product layer and product runtime packages, never
  in an engine default or engine template.
- **Public knowledge is the compatibility surface.** The product's is the public contract in
  `ARCHITECTURE.md` § 6; changing it is owner-level. Harness conventions named in a portable skill
  (board commands, `.devtool/features/`, `agent_memory/index.md`) are the harness's contract, not
  product knowledge, so a portable skill may name them.
- **Portability means adoption, not configuration.** The engine travels whole; a project writes its
  product layer fresh. Parameterizing process policy for a hypothetical consumer is not the goal.

## Commits belong to the owner

**Never run `git commit` or any commit-producing command.** When a change is complete and verified,
report the state and ask the owner to commit.

The `git` block in `opencode.jsonc` is read-only, and deletion is not bounded there. No rule stops
`Remove-Item`, so a tracked deletion belongs in a ticket's diff, where the diff and `git status`
catch it.

## A defect is not fixed inline

**When you find a bug, report it and carry on; fix it in a separate, reviewed change.** Record it on
the board as a **new** ticket with `status: to-analyze` (owner rule): the queue is the status
`pnpm board list --stage` filters on, not a tag. **Every role that files a ticket uses that status,
the reviewer included.** A ticket filed in another column is invisible to the analyzer and never
fixed. No role files straight into `todo` except the Planner, and only its merge umbrella. What a
resolved issue taught us belongs in the matching `agent_memory/` file: the board is the log, the
memory is the record, so code comments point here, never at a ticket. A test that pins an
expected-red defect states the observed value and the `RISK` id it cites.

**A red full `test` gate from a pre-existing failure outside the ticket stalls every code ticket.**
The same applies to a pre-existing `format:check` red — committed or owner hand-edited drift outside
the ticket's files, caught at preflight before the first Developer dispatch. Land a small fix ticket
ahead of the blocked ticket (the Developer files it when it hits the red; at preflight, where no
Developer is dispatched, the orchestrator routes the red to the Analyzer, which files the ticket at
`to-analyze`; the Planner places it first, the fix lands), then re-dispatch the blocked ticket only
to re-gate; one Developer never edits another ticket's file to get green.

**Adjacent defects are a tail, not a queue to drain.** A review can file a low adjacent-defect
ticket on almost any change (a stale path, a stale title, a backtick tag), and fixing one can
surface another. The round reports the tail and carries the change forward instead of holding the
change or extending the round to zero. A chain needed to make the change under review safe is a
Should-fix in that ticket (`.opencode/agents/code-reviewer.md`).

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
genuine owner-only category: a product/visual intent the ticket does not state, a public identifier,
a package boundary, a product/policy trade-off, or a missing artefact. A board move, a role-boundary
mechanic or a trivial ticket-text correction is answerable from the code, definitions or board-move
rules, so decide and resume or route it to the Planner or Analyzer. A genuine collision between
sources is parkable only when it lands in an owner-only category.

**A same finding escalates only when it is substantive; a meta-wrapper ticket is never filed.** A
same finding on a second review escalates to the owner only for a substantive finding (code,
behaviour, scope or design). A purely ticket-body factual claim goes through the Developer's
in-place correction path (`.opencode/agents/developer.md` step 8), not `questions`, at any return.
No ticket whose Work is "edit another ticket's body" is filed: route the body change directly to the
Planner (board move) or the Analyzer (spec rewrite).

**Escalate at the bounce, not on a fourth review, and park only a policy disagreement.** A
recurrence or third return costs more than a split, a narrowed criterion, a trade-off handed to the
owner or a drop; park when the remaining disagreement is a policy question, not a defect.

## Dependency readiness and sign-off

**The labels record readiness.** `dep-review` marks a ticket whose spec needs a new direct
third-party package; the Analyzer or a filer sets it. `dep-signoff` is set only by the
`dependency-auditor`, on a ticket it signs and while the ticket stays `to-analyze`; the Analyzer may
remove a stale `dep-signoff` when the dependency target changes, and never adds one.

**The sign-off section is auditor-owned.** Its shape is a `## Dependency sign-off` heading over one
`### Dependency sign-off <ISO date> — approved` or `### Dependency sign-off <ISO date> — refused`
record. The Analyzer preserves the section verbatim; no other role rewrites it.

**Scope.** Sign-off covers a new direct third-party package only: a new package name in a
`package.json` dependency or devDependency, or a new package name entering via the
`pnpm-workspace.yaml` catalog. It covers no workspace package and no version or range bump; a range
change or version bump of an existing package is an upgrade, not sign-off. Moving an
already-declared direct package's existing range into the catalog under the same package name is not
a new direct third-party package and needs no `dep-review` or `dep-signoff`; a new package name in
the catalog does. Major or minor upgrades come from an Orchestrator-dispatched audit, not a ticket
sign-off.

**Readiness rule.** The Analyzer waits for an approved sign-off and alone moves
`to-analyze → to-plan`. The Planner checks the sign-off before merging or promoting a `dep-review`
ticket and demotes an unsigned one to `to-analyze`. A changed dependency target re-signs.

**Verdict semantics.** A recoverable refusal stays `to-analyze` for the Analyzer to rework the spec;
a different or new package choice, or an owner-level risk or licence trade-off, parks in
`questions`. Being offline is a gap with its unchecked scope, never a refusal and never a clean
pass.

**Sweep semantics.** A lifecycle or licence sweep is owner-invoked or Orchestrator-scoped,
standalone and never mid-round. On findings it writes `to-analyze` tickets and updates
`agent_memory/dependencies.md` or `agent_memory/licensing.md`; when clean it writes nothing.

Judging policy is `.agents/skills/judging-dependencies/SKILL.md`; the record, obligations and
catalog rules live in `agent_memory/dependencies.md`, `agent_memory/licensing.md` and
`agent_memory/monorepo.md`.

## Coverage handoffs

**A coverage handoff is a board record on its origin ticket, never a chat message, a second ledger
or a sidecar inbox.** The Code Reviewer settles mechanical, already-verified ledger edits itself on
a `done`-delivered ticket: a new `**Tests**` bullet for a spec or case checked against the row's
claim, a retitled or reworded `**Tests**` bullet whose title it verified, or a `Verified` date
refresh (`read, YYYY-MM-DD`) for evidence it re-verified, prose-only within the row, formatted with
`pnpm exec oxfmt <ledger>`, never changing its claim. On an `owner-review` delivery that edit waits
until the owner closes the ticket (or the reviewer opens a record), so no tracked `RISKS.md` write
lands inside the ticket's gate-record→close window. It emits a handoff with
`pnpm board coverage-handoff open` under the ticket's `## Coverage handoff` section
(`### Coverage handoff CH<n> — open`, `coverage-handoff` label) only for a ledger decision it cannot
settle: a new risk or failure mode, a `Status`/`Tier`/`Red if`/`Mutation` (or `Rating`/`Failure`)
change, a bundled row needing a split, a suspected gap, or a coverage-filed ticket. The record
stores the verified tree and review; the reviewer never makes a ledger decision, never dispatches
the `test-coverage-reviewer` or waits for a non-blocking handoff, and never decides the verdict. The
`test-coverage-reviewer` resolves the record as sole owner of every ledger decision and the
failing-capable judgement, returning the outcome, rows, tickets and evidence: `Failure`, `Red if`,
`Mutation`, `Status`, `Tier`, `Rating`/`Impact`/`Likelihood`/`Kind`, row
add/remove/merge/split/retire, gap acceptance, `untestable` acceptance, coverage-filed ticket
verdicts, whole-ledger audits, seeding and risk retirement. It never moves a card, writes a
`## Dev lead review`, alters the reviewer's evidence or decides the verdict; ledger rules stay in
`agent_memory/tests.md`.

**A coverage-handoff resolution reports the ledger delta.** The record's existing `rows` field
states, per ledger written, its live risk count before -> after and one justification per net-new
risk id (or `none`), flagging growth; no new record field or CLI flag is added. The justification
completes the keep sentence in `.agents/skills/judging-risks/SKILL.md` section "The only reason to
keep a risk".

Dispatch belongs to the orchestrator or the owner. A blocking record drains individually at a safe
boundary and keeps its ticket in `review` until the coverage verdict returns. Carry-forward
(`blocking: none`) records are queued as visible debt after close; all accumulated open ones whose
origin ticket is `done` resolve in one batched `test-coverage-reviewer` dispatch at the round
boundary, before the next Planner cycle. A carry-forward record on an `owner-review` ticket waits
until the owner closes it, so its ledger write never lands inside the origin's gate-record→close
window. For a scoped carry-forward pass in parallel with a Code Reviewer review turn on an earlier
closed ticket, the pass may read and probe during the review turn, but its ledger write and handoff
resolution wait until the review turn has returned and the reviewed ticket's gate-record→close
window has shut, holding the write through `owner-review` and a `todo` bounce, or leaving the record
to the round-boundary batch; if the pass finishes first, hold the write, and if it outlives the
review turn, hold the next Developer dispatch until the write lands (or leave the record to the
batch). The ledger-window guard forbids any ledger write inside an active ticket's gate-record→close
window, and no coverage dispatch runs during a gate run. The review writes `ARCHITECTURE.md`,
`agent_memory/`, tickets and, on a `done`-delivered ticket, its mechanical `RISKS.md` ledger edit;
the pass writes the scoped `RISKS.md` ledger and tickets. The one-writer rule extends to every
`RISKS.md`: if both would write the same ledger, the review's mechanical edit proceeds in its review
turn and the carry-forward record exits the overlap to the round-boundary batch. Whole-ledger
audits, seeding, risk retirement and `untestable` acceptance stay owner-invoked. A carry-forward
record resolved after close may write `RISKS.md` with no re-gate or prune of the closed ticket,
because a `done` ticket's record is history; a blocking record still re-gates before close. A
mechanical edit is not a handoff and does not re-gate; it is made only on a `done` delivery (history
at audit) and waits on `owner-review` until the owner closes the ticket (or the reviewer opens a
record). Role steps live in `.opencode/agents/code-reviewer.md`,
`.opencode/agents/test-coverage-reviewer.md` and `.opencode/agents/orchestrator.md`.

**`.devtool/**` is excluded from `oxfmt`.** `.oxfmtrc.json` `ignorePatterns` carries
`"/.devtool/**"`, so an explicit `oxfmt <ticket>` path cannot format a ticket body or wrap a
`## Coverage handoff` record: the record fields stay one `- <key>: <value>` line, and
`coverage-handoff list` / `resolve` parse them. Keep the record grammar single-owner and single-line
in `harness/board/src/commands/coverage-handoff-record.ts`; do not add line joining to the parser.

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
cp1252 mojibake of an em dash for the em dash in a clean file (do not write that literal sequence
here; `verify:encoding` rejects it). Use `Get-Content -Encoding utf8` to read;
`Out-File -Encoding utf8` writes a BOM on 5.1
(`[IO.File]::WriteAllText($path, $text, [Text.UTF8Encoding]::new($false))` is BOM-less). A bare `>`
still writes UTF-16LE.

**A wrong or unprovable count is dropped, not corrected or escalated (owner rule).** When a Result's
file count is not proved by the tooling, remove it instead of adjusting it or parking the ticket
over it; the count proves nothing the gate does not already prove. An incidental number or count is
omitted unless a gate record or command output requires it or a claim depends on it. The owner's
rule: "If a file count is a problem, remove the freaking count."

**A claim about the tree needs a `file:line` or a reproducible command's output.** Documents claim
proofs the tree lacks far more often than code does; a reviewer who cannot reproduce a Result
sentence sends the card back on the sentence, not the code.

**A finding or correction is reported only when omitting it would matter.** Before reporting a
review finding, a correction, a review-fix row demand or a filed ticket, ask "Does it ever matter if
this is omitted?" — if no, it is never reported. A finding whose omission affects behaviour,
correctness, scope, a gate or record claim, a rule violation or a future agent's decision still
reports. A false `untracked` vs `tracked` claim never matters and is never reported: do not send the
card back, file a ticket or add a Result correction for it.

**A false or inaccurate Result sentence is corrected in place, only when omitting the correction
would matter.** A review finding about a false or inaccurate sentence in an earlier `## Result` is
corrected by editing or removing that sentence in place; a later Result never contradicts it or
leaves it standing. Its review-fix table row cites the corrected sentence and its ticket line, and
quotes any "now says X" claim verbatim.

**Encoding damage is invisible to the usual check.** A PowerShell text round-trip can turn em dashes
into a three-character cp1252 sequence while `U+FFFD` is zero and `format:check`/`lint` see nothing
(neither reads a comment). `verify:encoding` scans every changed file for that sequence and
`U+FFFD`; read its task log, and prefer edit tools over shell string edits.

**A restore hash is computed after every formatter has run; a line count comes from the gate's
measure.** A restore hash quoted before `pnpm format` is a false claim; compute it after the last
formatter. A line count is `read(...).split('\n').length` (the gate's `lineCount()`), not the
editor's display count, and is re-measured after the edit that moves lines.

**A move or deletion leaves stale claims behind.** Grep the old name as well as the new one; a
docblock naming a removed symbol or path, or an "every/only/all" phrase, can become false after a
split or deletion.

**`rg` is absent on the shell PATH; the `grep` tool is unaffected.** `Get-Content` and
`Select-String` are the shell tools here.

**A console dump best-fit-maps what it cannot encode, so a heading read off the terminal is not the
file's bytes.** It may print a hyphen where the file holds an em dash, so a regex written from that
output misses every entry. Confirm a separator with the `grep` tool.

**An argument with embedded double quotes is split before a native command sees it (Windows
PowerShell 5.1).** `git grep -n '"resource": "git reflog'` reaches git as a pattern plus a `reflog`
revision and exits 128. Drop the inner quotes or use the `grep` tool.

**`*>` in Windows PowerShell 5.1 wraps native output at the host width, so a count read back from
that file can undercount.** Count in the script that produced the output, or re-write the run with
`Out-File -Width 5000`, and quote the count.

**`Get-Date -Format '…Z'` appends a literal `Z` to local time.** Use `[DateTime]::UtcNow`, or omit
the `Z`.

**A killed run is neither red nor green.** Windows PowerShell loses the exit code when a command is
interrupted, and `pnpm` is a `.cmd`, so an interrupt makes `cmd.exe` ask
`Terminate batch job (Y/N)?`; answer `N` or kill the terminal. Run a gate through
`pnpm gate verify --ticket <id>`; it makes its own directory and writes the record. To redirect a
direct `pnpm verify` (owner runs only), create the directory first because `*>` creates none, and
echo the run's own code:
`New-Item -ItemType Directory -Force ./tmp/gate/owner | Out-Null; pnpm verify *> ./tmp/gate/owner/verify.log; echo "VERIFY_EXIT=$LASTEXITCODE"`.
`./tmp/` is gitignored. Read the log back, clear it with `Remove-Item ./tmp/gate/<id>/*.log` and
prove `(Get-ChildItem ./tmp/gate/<id> -File).Count` is 0. A run with no `*_EXIT=` line was killed;
re-run it.

**`pnpm --filter <pkg> <script> -- <args>` drops the args.** The separator is consumed before the
script sees it, so Playwright runs the whole suite and a filtered run looks green for the wrong
reason. Use `pnpm --filter <pkg> exec <bin> <args>` and treat any other form as unproven. The
selector must be the workspace package's `name` (`@repo/<name>`), not its directory basename: a
selector that matches nothing prints `No projects matched the filters` and exits 0.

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
  preflight skips.
- **Before filing a defect, search `to-analyze`, `to-plan`, `todo` and `done/` for the same symbol
  or `file:line`; if a record exists, amend it instead of minting a second. One defect, one
  record.**

Writer facts for changing or running `pnpm board`:

- **`pnpm board` is compiled and its `--json` output starts with the build lines;** parse from the
  first `[`.
- **Count tickets by `status` from `pnpm board list --json` (or by `completedAt`), never by the
  `done/` folder:** a folder count silently changes meaning when records are archived or relocated.
- `new` refuses a title whose `slug()` id already exists in `readAll()` or at either canonical path
  (`<id>.md`, `done/<id>.md`), because `commit()`'s `existsSync` guard covers relocation only. Never
  add a second guard inside `commit`. Probe existence with `readAll(directory).find(...)`, because
  `find()` fails on an absent id.
- `labels` are JSON-quoted on write and read; the splitter handles commas outside quotes and the
  legacy unquoted form. The `--labels <a,b>` grammar cannot set a comma-bearing label. `epic` is the
  legacy nullable field and stays unset; every other unknown field round-trips as `null`.
- `move` keeps the ticket's old `order`, so a promoted ticket can land at the head of a column.
  Promote with `move` then `place <id> --bottom`, or `place <id> --before <blocked>`. `place` is the
  only way to change position. A finished ticket moved to `to-plan` keeps its old `order` by design
  (owner rule): Analysis does not `place`, and only the Planner orders `todo`.
- `new` and `place` serialise read-then-write through a per-board `.write.lock`; a blocked writer
  waits (about 10 s) and announces the holder on stderr, and a dead-holder lock is recovered. `move`
  stays outside the lock.
- `move --labels` replaces the whole label set, not a merge, so any labelled move must pass every
  label the ticket already carries. `move` stamps `completedAt` only on entry to `done`, clears it
  when leaving `done`, and keeps it on a relocation inside `done`; `status`, not the folder,
  declares the answer.
- A closing column needs the body heading that records who checked it. `move` and `new` refuse
  `done` and `owner-review` without a real `## Dev lead review`; `## Wontfix` (Analyzer) and a
  merged member's `## Superseded` (Planner) are `done`-only exemptions. `pnpm board audit` exits 1
  naming a hand-edited closed ticket with no review section; `--include-archive` also names a
  recognized close stranded in `archived/`. `audit` is the orchestrator's preflight, not part of
  `pnpm verify`. It reports a concrete citation of the ticket's own record whose tree drifted only
  for an `owner-review` ticket (a `done` ticket's record is history, present or pruned), a citation
  of another board id as `foreign ticket`, and an existing record that names another ticket or whose
  non-zero exit is undiscussed. An absent own record is `missing` only for `owner-review`. An
  abandoned `done` ticket, closed with the unfenced `## Wontfix` heading (the record is the heading,
  not the `wontfix` label), is skipped entirely by `audit` in both scopes; `owner-review` and a
  fenced heading are not abandoned. Record wording lives in `SKILL.md`.
- **`merge` retires members with `## Superseded`; it is allowed only for `done`.**
  `pnpm board merge <umbrella-id> <member-id> <member-id>...` (at least two members) takes one
  `withBoardLock`, places the existing `todo` `size:m` umbrella at the earliest member's order, and
  commits every `to-plan` or `todo` member with exactly one `size:xs` or `size:s` to `done/` with a
  `## Superseded` section and the `superseded` label, keeping its other labels. It refuses before
  writing when a precondition fails, including a repeated member, an umbrella listed as a member,
  another ticket's `## Preconditions` naming a member, or a stray canonical `done/<id>.md` target.
  The appended `## Superseded` section is the only body write any board command makes.
- A `backlog` exit has no CLI path (owner rule): `move` refuses every exit from `backlog`, so the
  owner promotes a backlog ticket with the VS Code extension or a hand edit, and `audit` cannot
  detect the exit.
- **`to-plan` and merge enforce dependency sign-off.** `assertPlanSignedOff(ticket)` in
  `harness/board/src/commands/write/move.ts` (beside `assertPlanSized`) refuses a resulting label
  set with `dep-review` and no `dep-signoff`, naming the ticket id, the missing `dep-signoff`, the
  `dependency-auditor` sign-off and the hand-back to `to-analyze`; `new --status to-plan` imports
  the same guard from `./move.ts`. `assertMergeMember` and `assertMergeUmbrella` in
  `harness/board/src/commands/write/merge.ts` refuse an unsigned `dep-review` member or umbrella
  before any write, `isMergeCandidate` in `harness/board/src/commands/merge-candidates.ts` excludes
  an unsigned `dep-review` ticket, and `pnpm board audit` reports a live `to-plan` or `todo` ticket
  carrying `dep-review` without `dep-signoff` as a bypass (stderr, exit 1). `isUnsignedDependency`
  in `harness/board/src/model/policy.ts` is the one predicate they share; leaving `to-plan` is
  unguarded, and a ticket with neither label or both is unaffected.
- `pnpm board stats` reads the board and gate records, never a second ledger; missing records are
  gaps, not zeros; it writes nothing.
- `compareOrder` in `harness/board/src/model/order.ts` is the only comparator; a `place` or `merge`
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

## Owner-review records stay current at hand-off

**An `owner-review` ticket's cited gate record must still match the tree it hands off on.** All
round-boundary coverage and ledger writes on closed/`done` origins land first: coverage-handoff
resolutions and mechanical or carry-forward `RISKS.md` edits whose origin ticket is `done` happen
before the `owner-review` hand-off. Then re-gate any `owner-review` ticket whose cited gate record
no longer matches the final tree (`verify`, and `test` where the ticket's type calls for it). Then
`pnpm board audit` must exit 0 before hand-off; it stays the authority, and a non-zero exit blocks
the hand-off. This ordering does not override the ledger-window guard (`## Coverage handoffs`): no
ledger write lands inside an active ticket's gate-record→close window; a mechanical edit or a
carry-forward record on an `owner-review` ticket still waits until the owner closes it (or the
reviewer opens a record, for a mechanical edit).

**Close-out compares the `owner-review` column to `OWNER_REVIEW.md`.** At close-out, compare the
`owner-review` list to the file and regenerate the file whenever the sets differ, including a ticket
the owner closed or moved outside the orchestrator's loop.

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
and moves the card to `todo`. The Analyzer (`analyzer.md` § Analysis › Write the spec) and the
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
from `git ls-files`). `treeReport()` in `@repo/harness-workspace-state` produces all three in one
call and `untrackedDrift()` names the differences. The coarse `tree` moves for untracked `icons/`
churn, so it is never the delta. The mode is in `code-reviewer.md` § Re-review.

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

## One owner per fact is tested on every adoption

**Adopting a shared kit duplicates the rule if the caller keeps its own copy:** a selector list
owned twice between a match predicate and its handler, or a parameter documented "committed" fed
from "active" across two reads. The review asks for one shared helper or predicate and a single
read; fix the source, not the comment.

## Scratch plans and target docs are not load-bearing

`PLAN*.md`, `TASKS.md` and a scratch target-architecture doc are **scratch**: nothing load-bearing
(no test, script, build step, doc or code comment) may read them. Knowledge that must survive goes
in the matching `agent_memory/` topic or in `ARCHITECTURE.md`; a durable comment may point at
`ARCHITECTURE.md`, never at a scratch plan or target. `PLAN*.md`, `TASKS.md` and `ISSUES.md` are in
`.gitignore`; a target-architecture doc is not, so delete a target doc rather than commit it.
`.agents/skills/judging-tests/SKILL.md`, `.agents/skills/judging-risks/SKILL.md` and
`.agents/skills/judging-dependencies/SKILL.md` are durable procedures; do not recreate them at root
(owner rule). A new hand-maintained root scratch `.md` needs an entry in both `.gitignore` and
`.oxfmtrc.json`'s `ignorePatterns`. A plan's ID series is scratch too, except `T`, which belongs to
`TASKS.md`. **A plan that closes is deleted in the same pass** (owner rule): move its durable half
into the matching `agent_memory/` topic first, then remove the file.
