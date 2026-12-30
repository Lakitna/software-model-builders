# Dependencies

Index: index.md; rules: process.md.

The durable dependency record: the settled dependency posture, accepted risks or weights (owner
accepted, with the owner's acceptance date and decision), and accepted duplicates where version
ranges genuinely conflict (auditor-recorded, with the audit date and reason). Policy is
`.agents/skills/judging-dependencies/SKILL.md`; licence obligations and waivers are
`agent_memory/licensing.md`.

This file holds no dependency inventory: `package.json` manifests, the `pnpm-workspace.yaml` catalog
and `pnpm-lock.yaml` are the truth. It holds no open tickets or status and no run dates. A record
here is a durable decision, not a log entry.

## Accepted duplicates

Entry shape:

```markdown
- `<package>` <versions> (accepted <YYYY-MM-DD>, reason: <conflicting ranges>): no override.
```

An accepted duplicate is auditor-recordable only when the version ranges genuinely conflict (no
override is possible without changing a manifest); the auditor never adds an override and never
edits manifests, the catalog or the lockfile.

- `commander` 2.20.3 / 10.0.1 / 12.1.0 (accepted 2026-12-30): each major is the range a different
  tool requires (`terser` 2.x, `html-minifier-terser` 10.x, `purgecss` 12.x); no override.
- `picomatch` 2.3.2 / 4.0.7 (accepted 2026-12-30): `micromatch`/`fast-glob` under `purgecss`
  requires 2.x while the shared tooling requires 4.x; major ranges conflict.
- `get-tsconfig` 4.14.3 / 5.0.0-beta.7 (accepted 2026-12-30): `knip` pins 4.14.3 and
  `rolldown-plugin-dts` pins the 5.0.0 beta; exact ranges conflict.

## Accepted risks and weights

Entry shape:

```markdown
- `<package>`@<version> (<risk|weight>; owner accepted <YYYY-MM-DD>): <what is accepted, why, and
  mitigation>.
```

A risk or weight acceptance is owner-level: it parks in `questions` and is recorded here only with
the owner's decision and acceptance date, never dated by the audit run.
