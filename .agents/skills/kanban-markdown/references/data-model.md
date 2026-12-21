# Kanban-Markdown Data Model

## Feature File Format

Each feature is a markdown file with YAML frontmatter. Files live in a features directory (default
`.devtool/features/`), with completed features in a `done/` subfolder.

### Frontmatter Fields

| Field         | Type                        | Default                                            | Description                                                     |
| ------------- | --------------------------- | -------------------------------------------------- | --------------------------------------------------------------- |
| `id`          | `string` (quoted)           | Generated from title + hash (legacy: title + date) | Unique identifier, matches filename without `.md`               |
| `status`      | `string` (quoted)           | `"backlog"`                                        | Current column                                                  |
| `priority`    | `string` (quoted)           | `"medium"`                                         | Priority level                                                  |
| `assignee`    | `string` (quoted) or `null` | `null`                                             | Person assigned                                                 |
| `dueDate`     | `string` (quoted) or `null` | `null`                                             | Due date as `"YYYY-MM-DD"`                                      |
| `created`     | `string` (quoted)           | ISO 8601 timestamp                                 | Creation time                                                   |
| `modified`    | `string` (quoted)           | ISO 8601 timestamp                                 | Last modification time                                          |
| `completedAt` | `string` (quoted) or `null` | `null`                                             | Completion time (set when moved to done)                        |
| `labels`      | `array`                     | `[]`                                               | List of label strings                                           |
| `order`       | `string` (quoted)           | Fractional index (e.g. `"a0"`)                     | Lexicographic sort position within column (fractional indexing) |

### Enum Values

**status**: `backlog` | `questions` | `to-analyze` | `to-plan` | `todo` | `in-progress` | `review` |
`owner-review` | `done`

`pnpm board move` (and `new`) refuses to enter `done` or `owner-review` unless the body carries a
`## Dev lead review — <timestamp>` heading. The `## Wontfix — <timestamp>` heading (with its reason)
and a merged member's `## Superseded — <timestamp>` heading are the two exemptions, and only for
`done`: a close with nothing to review, or a retirement into its umbrella. `new` writes a title-only
body, so `new --status done` / `--status owner-review` is always refused. `pnpm board audit` exits 1
naming a ticket that slipped into either column without one. It also checks a closing ticket's cited
`tmp/gate/<id>/<gate>.exit.json` record, which must name that ticket and be discussed when it exited
non-zero; for an `owner-review` ticket only, the record must exist and its `treePaths`/`untracked`
maps must still match the checkout, since a `done/` ticket's record is history whether present or
pruned, while `foreign ticket` still applies to either closing column. Only a concrete citation of
the ticket's own record is checked, so elided and probe paths are prose. An abandoned `done` ticket
closed with the unfenced `## Wontfix` heading (the heading, not the `wontfix` label, is the record)
is skipped entirely by the audit in both scopes; `owner-review` and a fenced heading are not
abandoned.

**priority**: `critical` | `high` | `medium` | `low`

### Columns (display order)

| ID             | Display Name   |
| -------------- | -------------- |
| `backlog`      | Backlog        |
| `questions`    | Open questions |
| `to-analyze`   | To analyze     |
| `to-plan`      | To plan        |
| `todo`         | To Do          |
| `in-progress`  | In Progress    |
| `review`       | Agent Review   |
| `owner-review` | Owner review   |
| `done`         | Done           |

## ID Generation

The ID is generated from the feature title by `slug()` in `harness/board/src/commands/write/new.ts`,
which is the source of truth. The writer is the reference implementation, and the VS Code extension
is expected to follow it rather than define the scheme. The algorithm:

1. Take the title (from the first `# Heading` in content)
2. Lowercase
3. Remove all characters except `a-z`, `0-9`, spaces, hyphens
4. Replace spaces with hyphens
5. Collapse multiple hyphens to single
6. Trim leading/trailing hyphens
7. Truncate to 20 characters, then drop a trailing hyphen the cut may have left
8. Append a hyphen and the first 10 hex characters of `md5(title)`
9. If slug is empty, use `feature-<10-hex>`

Both halves are deliberate: the slug is capped so the id stays parseable inside a sentence, and the
hash keeps a fixed length, because ids appear in prose — Results, verdicts and commit messages. Two
tickets with the same title therefore resolve to the same id, so a follow-up needs a genuinely
different title.

Ids minted with the date suffix end in `-YYYY-MM-DD`; both forms stay valid on the board, and
nothing renumbers them.

The ID is also the filename (without `.md`).

## Exact Serialization Format

The frontmatter MUST be serialized in this exact format (matching `_serializeFeature`):

```
---
id: "my-feature-2026-02-20"
status: "backlog"
priority: "medium"
assignee: null
dueDate: null
created: "2026-02-20T10:00:00.000Z"
modified: "2026-02-20T10:00:00.000Z"
completedAt: null
labels: []
order: "a0"
---
```

Rules:

- String values: always double-quoted (`"value"`)
- Nullable strings: `null` (bare, no quotes) when unset, `"value"` when set
- Labels: inline array syntax `["label1", "label2"]` or `[]` when empty
- Order: double-quoted string — fractional index for lexicographic sorting (e.g. `"a0"`, `"a1"`,
  `"a0V"`)
- Field order must match the order above exactly
- One blank line between closing `---` and content

### Fractional Index Ordering

The `order` field uses fractional indexing (via the `fractional-indexing` npm package). Keys are
lexicographically sortable strings that allow insertion between any two items without reindexing
other items.

- First key in an empty column: `"a0"`
- Appending after `"a0"`: `"a1"`, after `"a1"`: `"a2"`, etc.
- Character sequence: `0-9`, `A-Z`, `a-z` (base-62, ASCII order)
- The extension auto-migrates legacy bare integer orders to fractional indices on load

## File Storage

- **Active features** (every status except `done`): `{featuresDir}/{id}.md`
- **Completed features** (`done`): `{featuresDir}/done/{id}.md`
- Default features directory: `.devtool/features/` relative to workspace root
- Configurable via VS Code setting `kanban-markdown.featuresDirectory`

A `.md` file in the features directory that does not open with a `---` frontmatter block is not a
ticket. Both the listing's `loadTicket()` (over `readTicket()` in
`harness/board/src/model/frontmatter.ts`) and the writer's `readAll()`
(`harness/board/src/board/write.ts`) skip it, so it neither appears on the board nor blocks a write;
the writer's `new` still refuses a title whose canonical path that file occupies.

## Status Transitions

When a feature moves **to `done`**:

- Set `completedAt` to current ISO timestamp
- Move file from `{featuresDir}/{id}.md` to `{featuresDir}/done/{id}.md`
- Update `modified`

When a feature moves **from `done`** to another status:

- Set `completedAt` to `null`
- Move file from `{featuresDir}/done/{id}.md` to `{featuresDir}/{id}.md`
- Update `modified`

When moving within non-done columns through `pnpm board move`:

- File stays in same location
- Update `status`, `modified`, and any `--priority`/`--labels` given
- `order` is unchanged; only `place` changes queue position, renumbering that column

A drag in the VS Code extension writes a fractional `order` key between the new neighbors itself;
`pnpm board move` never rewrites `order`.

A move **into `to-plan`** keeps the ticket's `order` (no `place`) and requires exactly one `size:*`
label; no file relocation happens.

## Content Format

After the frontmatter, content starts with `# Title` heading followed by description, acceptance
criteria, checklists, etc.

```markdown
# Feature Title

Description of the feature.

## Acceptance Criteria

- [ ] Criterion 1
- [ ] Criterion 2
```

## VS Code Settings

| Setting                              | Type      | Default             | Description                       |
| ------------------------------------ | --------- | ------------------- | --------------------------------- |
| `kanban-markdown.featuresDirectory`  | `string`  | `.devtool/features` | Path to features directory        |
| `kanban-markdown.defaultPriority`    | `string`  | `"medium"`          | Default priority for new features |
| `kanban-markdown.defaultStatus`      | `string`  | `"backlog"`         | Default status for new features   |
| `kanban-markdown.showPriorityBadges` | `boolean` | `true`              | Show priority badges on cards     |
| `kanban-markdown.showAssignee`       | `boolean` | `true`              | Show assignee on cards            |
| `kanban-markdown.showDueDate`        | `boolean` | `true`              | Show due date on cards            |
| `kanban-markdown.showLabels`         | `boolean` | `true`              | Show labels on cards              |
| `kanban-markdown.compactMode`        | `boolean` | `false`             | Compact card display              |
| `kanban-markdown.markdownEditorMode` | `boolean` | `false`             | Open features in native editor    |
