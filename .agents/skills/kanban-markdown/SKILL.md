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
in that order. `status`: `backlog` | `questions` | `to-analyze` | `to-plan` | `todo` | `in-progress`
| `review` | `owner-review` | `done`. `priority`: `critical` | `high` | `medium` | `low`. Field
specs: [references/data-model.md](references/data-model.md).

## Query

`kanban-query.mjs` is the authority on what a column holds and in what order; never derive "next"
from a file read by hand. The live board is `done/` and the stage files beside it; `archived/` is
history, so the listing skips it unless `--include-archive` is passed, and `--audit` shares that
default. `--stage done` reads `done/` alone, so a root-level file that merely carries
`status: "done"` is not in the column.

```sh
node .agents/skills/kanban-markdown/scripts/kanban-query.mjs --stage todo --limit 1   # next ticket
node .agents/skills/kanban-markdown/scripts/kanban-query.mjs --stage to-analyze      # the queue
node .agents/skills/kanban-markdown/scripts/kanban-query.mjs --stage to-plan         # the planning queue
node .agents/skills/kanban-markdown/scripts/kanban-query.mjs --audit                  # closed without a review, or a foreign/undiscussed cited record
```

## Write

`kanban-write.mjs` owns every frontmatter field. The body, `# Title` first, is yours.

```sh
node .agents/skills/kanban-markdown/scripts/kanban-write.mjs move <id> <status> [--priority <p>] [--labels <a,b>]
node .agents/skills/kanban-markdown/scripts/kanban-write.mjs new --title "<title>" [--status <s>]
node .agents/skills/kanban-markdown/scripts/kanban-write.mjs place <id> --top | --bottom | --before <id> | --after <id>
node .agents/skills/kanban-markdown/scripts/kanban-write.mjs merge <umbrella-id> <member-id>...
node .agents/skills/kanban-markdown/scripts/kanban-write.mjs normalize [--apply]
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
  `size:*`.
- `place` is the only way to change queue position; it renumbers that column.
- `merge <umbrella-id> <member-id>...` places the umbrella at the earliest member's position and
  retires each member with a `## Superseded — <timestamp>` close and a `superseded` label, keeping
  its other labels; that heading is the merge-retirement close, `done` only, beside `## Wontfix`. A
  member must be in `to-plan` or `todo` and `size:xs`/`size:s`.
- `normalize` repairs an id with several files on disk, and changes nothing without `--apply`.

## Order is the queue

`kanban-query` sorts by `order` and `--limit 1` is "the next ticket", so a ticket is worked when it
sorts first — **not** when its `priority` is high. `priority` records how urgent the work is, and is
what whoever places tickets reads when deciding _whether_ to place one.

So position changes only by `place`, or by the owner dragging a card (the extension writes the same
field), and the reason belongs in the report: an unexplained move is indistinguishable from a queue
jump. Nothing puts itself at the front — `new` appends.

## Columns

A finished ticket goes to `done` when every `## Manual checklist` item is empty, `verified`, or
waived by the owner and its `## Evidence` is green; otherwise `owner-review`, naming what the owner
still owes. No checklist section at all means `done`.

The writer enforces this column decision: `move` and `new` refuse either closing column without the
review section above, so a ticket that skipped `review` is a defect, not a shortcut. The owner's
extension and a hand edit bypass the script; `kanban-query.mjs --audit` names a close that slipped
through that way. It also checks a closing ticket's cited gate record -
`tmp/gate/<id>/<gate>.exit.json` — which must name that ticket, be discussed when it exited
non-zero, and match the checkout's tracked paths when the record carries a `treePaths` map (so a
record taken before a source edit refuses the close; the untracked `icons/` churn is not compared).
An absent own record is a finding only for an `owner-review` ticket, where admission happens,
because a `done/` ticket's pruned record is history, while `foreign ticket` still applies to either
closing column. The path rule is `agent_memory/build.md` ("A gate record is per ticket"). Only a
concrete citation of the ticket's own record is checked, so elided (`…`) and probe paths are prose.
