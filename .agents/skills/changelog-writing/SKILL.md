---
name: changelog-writing
description:
    'Write changelogs in Keep a Changelog format. Use when writing a changelog, release notes, or
    version history.'
---

# Write a changelog

A changelog is a curated, newest-first list of notable changes for each version. Write for users,
not machines. Use the `technical-writing` and `unslop` skills.

## Principles

- One entry per version, newest first, dated `YYYY-MM-DD`.
- Group like changes. Link versions and sections.
- Say whether the project follows Semantic Versioning.
- Add changes to `## [Unreleased]` as you make them, and rename it at release.
- Record notable changes, not commits.

## Sections

Use these headings, and drop any that is empty: `Added`, `Changed`, `Deprecated`, `Removed`,
`Fixed`, `Security`.

```markdown
## [Unreleased]

## [1.1.0] - 2024-09-27

### Added

- New `--json` flag on the export command.
```

Mark a pulled version `## [0.0.5] - 2014-12-13 [YANKED]`.

## Entries

- State the user-visible effect, not the file or function.
- One change per bullet. Name flags, files, and commands exactly.
- Summarize the difference across all the commits behind it.

## Bad practices

- Commit log diffs. They bury the change that matters.
- Skipped deprecations, removals, and breaking changes. Readers must see what will break.
- Regional dates. Use ISO 8601 so no one misreads month and day.
- Partial coverage. A changelog that records some changes is read as recording all of them.
