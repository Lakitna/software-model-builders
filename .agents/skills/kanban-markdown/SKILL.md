---
name: kanban-markdown
description:
    Create, read, update, move, and manage kanban board feature files backed by markdown with YAML
    frontmatter. Use when working with kanban boards, task/feature tracking, `.devtool/features/`
    directories, feature files with status/priority frontmatter, or any project management tasks
    involving markdown-based kanban workflows.
---

# Kanban Markdown

One `.md` file per feature in `.devtool/features/` (VS Code setting
`kanban-markdown.featuresDirectory`), `done` features in `done/`. The extension renders them as a
board.

```markdown
---
id: 'my-feature-436d9dfef7'
status: 'todo'
priority: 'medium'
assignee: null
dueDate: null
created: '2026-02-20T10:00:00.000Z'
modified: '2026-02-20T10:00:00.000Z'
completedAt: null
labels: ['bug']
order: 'a0'
---

# My Feature
```

Strings are double-quoted, nullable fields are bare `null`, labels are an inline array, fields stay
in that order. `status`: `backlog` | `questions` | `to-analyze` | `to-plan` | `todo` |
`in-progress` | `review` | `owner-review` | `done`. `priority`: `critical` | `high` | `medium` |
`low`. Field specs: [references/data-model.md](references/data-model.md).

## Query

`pnpm board list` is the authority on what a column holds and in what order; never derive "next"
from a file read by hand. The live board is `done/` and the stage files beside it; `archived/` is
history, so the listing skips it unless `--include-archive` is passed, and `audit` shares that
default. `list --stage done` reads `done/` alone, so a root-level file that merely carries
`status: "done"` is not in the column.

The commands run the compiled `harness/dist/cli.js` that the root `board` script builds from
`harness/board/src/cli.ts` with its scoped tsdown build; the registry is
`harness/board/src/registry.ts`.

```sh
pnpm board list --stage todo --limit 1        # next ticket
pnpm board list --stage to-analyze            # the queue
pnpm board list --stage to-plan               # the planning queue
pnpm board audit                              # closed without a review, or a foreign/undiscussed cited record
pnpm board stats                              # process stats over done/ and tmp/gate/
pnpm board cites <needle>...                  # tickets whose body names a file fragment or symbol
pnpm board merge-candidates                   # advisory to-plan/todo merge groups
pnpm board lint-checklist                     # a Manual checklist item that proves nothing
pnpm board lint-commands                      # a known shell trap in Work, Read first or Evidence
pnpm board lint-read-first                    # a Work path or symbol missing from Read first
pnpm board lint-premises                      # a board snapshot pasted as a ticket premise
pnpm board coverage-handoff list [--json] [--history] [--origin <id>]
```

## Write

`pnpm board` owns every frontmatter field. The body, `# Title` first, is yours.

```sh
pnpm board move <id> <status> [--priority <p>] [--labels <a,b>]
pnpm board new --title "<title>" [--status <s>]
pnpm board place <id> --top | --bottom | --before <id> | --after <id>
pnpm board merge <umbrella-id> <member-id> <member-id>...
pnpm board coverage-handoff open <ticket-id> --tree <ref> --review <ref> --subject <text> --spec <path> --case <title> --claim <text> --ask <text> --blocking <reason|none> --evidence <text>
pnpm board coverage-handoff resolve <ticket-id> <coverage-handoff-id> --outcome <text> --rows <text> --tickets <text> --evidence <text>
```

- `move` stamps `modified`, relocates between `{dir}/` and `done/`, and takes the two fields anyone
  changes: `--priority`, `--labels`. `completedAt` is stamped when the ticket **enters** `done` and
  cleared when it **leaves**; a relocation inside `done` keeps it. **Closing a ticket requires a
  review section in the body:** `move` (or `new`) into `done` or `owner-review` refuses unless the
  body carries a real `## Dev lead review — <timestamp>` heading (one inside a fenced block does not
  count). You append the verdict, then move the ticket. A `## Wontfix — <timestamp>` heading, with
  its reason, and a merged member's `## Superseded — <timestamp>` heading are the two exemptions,
  and only for `done`; `owner-review` is a live column, never a resting place. `new` writes a
  title-only body, so `new --status done` and `new --status owner-review` are always refused.
- `new` derives the id, the `order` key and every timestamp, and **appends** to the column.
- A `move` or `new` into `to-plan` refuses unless the ticket carries exactly one of the five
  `size:*` labels. The guard judges the resulting set, so a `move --labels` must leave exactly one
  `size:*`. It also refuses a `dep-review` ticket lacking `dep-signoff`; the guard judges the
  resulting set, so a `move --labels` must leave `dep-signoff` on the ticket. `dep-review` marks a
  spec that needs a new direct third-party package; `dep-signoff` is set only with an approved
  `## Dependency sign-off` section on the ticket. A ticket with neither label, or with both, is
  unaffected, and leaving `to-plan` is unguarded. `merge` refuses an unsigned `dep-review` member or
  umbrella, and `pnpm board merge-candidates` omits an unsigned `dep-review` ticket.
- `place` is the only way to change queue position; it renumbers that column.
- `merge <umbrella-id> <member-id> <member-id>...` places the umbrella at the earliest member's
  position and retires each member with a `## Superseded — <timestamp>` close and a `superseded`
  label, keeping its other labels; that heading is the merge-retirement close, `done` only, beside
  `## Wontfix`. The umbrella must already exist in `todo` with exactly one `size:m` label and takes
  at least two members; a member must be in `to-plan` or `todo` and `size:xs`/`size:s`.
- `coverage-handoff` records a coverage handoff from the code review to the risk-coverage audit on
  its origin ticket under a board-managed `## Coverage handoff` section: `open` adds a
  `### Coverage handoff <id> — open` record (`CH1`, `CH2`, ... the smallest unused id on that
  ticket) with `- <key>: <value>` lines for the required fields `origin`, `created`, `tree`,
  `review`, `subject`, `spec`, `case`, `claim`, `ask`, `blocking` (a reason or `none`) and
  `evidence`, and adds the `coverage-handoff` label once. `resolve` changes the heading to
  `resolved`, appends `outcome`, `rows`, `tickets`, `resolution evidence` and `resolved`, and
  removes the label while keeping the record as history. A resolution's `rows` value carries, per
  ledger written, its risk counts before -> after and one justification per net-new risk id (or
  `none`), flagging growth, per `agent_memory/process.md` section Coverage handoffs; change no flag
  or record key. At most one handoff is open per origin ticket; a missing or unknown ticket, a
  non-canonical origin ticket (such as an `archived/` one, so no write relocates or closes a
  ticket), a missing field, a second open and a missing, malformed, already-resolved or unknown
  resolution are refused and leave the ticket unchanged. A heading or field inside a fenced block is
  an example, not a record. `coverage-handoff list` prints open records
  (`<id>  <origin>  <status>  <subject>`), adding resolved history with `--history`, filtering to
  one ticket with `--origin`, and emitting JSON rows for `--json`; it never writes.

## Order is the queue

`pnpm board list` sorts by `order` and `--limit 1` is "the next ticket", so a ticket is worked when
it sorts first — **not** when its `priority` is high. `priority` records how urgent the work is, and
is what whoever places tickets reads when deciding _whether_ to place one.

So position changes only by `place`, or by the owner dragging a card (the extension writes the same
field), and the reason belongs in the report: an unexplained move is indistinguishable from a queue
jump. Nothing puts itself at the front — `new` appends.

## Columns

A finished ticket goes to `done` when every `## Manual checklist` item is empty, `verified`, or
waived by the owner and its `## Evidence` is green; otherwise `owner-review`, naming what the owner
still owes. No checklist section at all means `done`.

The board CLI enforces this column decision: `move` and `new` refuse either closing column without
the review section above, so a ticket that skipped `review` is a defect, not a shortcut. The owner's
extension and a hand edit bypass the CLI; `pnpm board audit` names a close that slipped through that
way. It also checks a closing ticket's cited gate record - `tmp/gate/<id>/<gate>.exit.json` — which
must name that ticket, be discussed when it exited non-zero, and, for an `owner-review` ticket only,
match the checkout's tracked paths when the record carries a `treePaths` map (and its `untracked`
map when carried), so a record taken before a source edit refuses admission; the untracked `icons/`
churn is not compared. An absent own record is a finding only for an `owner-review` ticket, where
admission happens, because a `done/` ticket's record is history whether present or pruned, while
`foreign ticket` still applies to either closing column. The path rule is the gate-record section
("A gate record is per ticket") in the product memory topic named in `agent_memory/index.md`. Only a
concrete citation of the ticket's own record is checked, so elided (`…`) and probe paths are prose.
An abandoned `done` ticket closed with the unfenced `## Wontfix` heading — the heading is the
record, not the `wontfix` label — is skipped entirely in both scopes, with no review, citation, note
or archived-placement finding; `owner-review` and a fenced heading are not abandoned.
