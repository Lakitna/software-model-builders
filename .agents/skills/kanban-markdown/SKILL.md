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
id: 'my-feature-2026-02-20'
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
in that order. `status`: `backlog` | `questions` | `to-analyze` | `todo` | `in-progress` | `review`
| `owner-review` | `done`. `priority`: `critical` | `high` | `medium` | `low`. Field specs:
[references/data-model.md](references/data-model.md).

## Query

`kanban-query.mjs` is the authority on what a column holds and in what order; never derive "next"
from a file read by hand.

```sh
node .agents/skills/kanban-markdown/scripts/kanban-query.mjs --stage todo --limit 1   # next ticket
node .agents/skills/kanban-markdown/scripts/kanban-query.mjs --stage to-analyze      # the queue
node .agents/skills/kanban-markdown/scripts/kanban-query.mjs --stage done --audit     # closed without a review
```

## Write

`kanban-write.mjs` owns every frontmatter field. The body, `# Title` first, is yours.

```sh
node .agents/skills/kanban-markdown/scripts/kanban-write.mjs move <id> <status> [--priority <p>] [--labels <a,b>]
node .agents/skills/kanban-markdown/scripts/kanban-write.mjs new --title "<title>" [--status <s>]
node .agents/skills/kanban-markdown/scripts/kanban-write.mjs place <id> --top | --bottom | --before <id> | --after <id>
node .agents/skills/kanban-markdown/scripts/kanban-write.mjs normalize [--apply]
```

- `move` stamps `modified`, maintains `completedAt`, relocates between `{dir}/` and `done/`, and
  takes the two fields anyone changes: `--priority`, `--labels`. **Closing a ticket requires a
  review or wontfix section in the body:** `move` to `done` or `owner-review` refuses unless the
  body carries a real `## Dev lead review — <timestamp>` or `## Wontfix — <timestamp>` heading (one
  inside a fenced block does not count). The Code Reviewer appends the review heading, then moves;
  closing without a change to review needs the wontfix heading with its reason.
- `new` derives the id, the `order` key and every timestamp, and **appends** to the column.
- `place` is the only way to change queue position; it renumbers that column.
- `normalize` repairs an id with several files on disk, and changes nothing without `--apply`.

## Order is the queue

`kanban-query` sorts by `order` and `--limit 1` is "the next ticket", so a ticket is worked when it
sorts first — **not** when its `priority` is high. `priority` records how urgent the work is, and is
what a human or the analyzer reads when deciding _whether_ to place a ticket.

So position changes only by `place`, or by the owner dragging a card (the extension writes the same
field), and the reason belongs in the report: an unexplained move is indistinguishable from a queue
jump. Nothing puts itself at the front — `new` appends.

## Columns

A finished ticket goes to `done` when every `## Manual checklist` item is empty, `verified`, or
waived by the owner and its `## Evidence` is green; otherwise `owner-review`, naming what the owner
still owes. No checklist section at all means `done`.
