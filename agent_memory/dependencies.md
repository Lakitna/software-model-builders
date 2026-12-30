# Dependencies

Index: index.md; rules: process.md.

The durable dependency record: the settled dependency posture, accepted risk or weight (with reason
and owner date), and accepted duplicates where ranges genuinely conflict. Policy is
`.agents/skills/judging-dependencies/SKILL.md`; licence obligations and waivers are
`agent_memory/licensing.md`.

This file holds no dependency inventory: `package.json` manifests, the `pnpm-workspace.yaml` catalog
and `pnpm-lock.yaml` are the truth. It holds no open tickets or status and no run dates. A record
here is a durable decision, not a log entry.

## Accepted duplicates

- `commander` 2.20.3 / 10.0.1 / 12.1.0 (accepted 2026-12-30): each major is the range a different
  tool requires (`terser` 2.x, `html-minifier-terser` 10.x, `purgecss` 12.x); no override.
- `picomatch` 2.3.2 / 4.0.7 (accepted 2026-12-30): `micromatch`/`fast-glob` under `purgecss`
  requires 2.x while the shared tooling requires 4.x; major ranges conflict.
- `get-tsconfig` 4.14.3 / 5.0.0-beta.7 (accepted 2026-12-30): `knip` pins 4.14.3 and
  `rolldown-plugin-dts` pins the 5.0.0 beta; exact ranges conflict.
