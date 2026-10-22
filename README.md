# model-builders

One home for two WYSIWYG model builders — the **Test Pyramid Builder** and the **Shift-Left-Right
Builder** — served as one website from one pnpm monorepo. Each builder ships as exactly three files
(`index.html`, `styles.css`, `app.js`) plus its `fonts/` folder; shared code is bundled at build
time, never fetched at runtime.

The full implementation plan, constraints (C1–C7), decisions (D1–D15) and phase gates live in
[`PLAN.md`](./PLAN.md). Durable working facts for agents live in [`agent_memory/`](./agent_memory/)
— read the index first.

## Status

**Phase 1 (monorepo scaffold) — both apps migrated verbatim, shared packages scaffolded but not yet
consumed.** The source repos `C:\code\test-pyramid-builder` and `C:\code\shift-left-right-builder`
remain the read-only reference until cutover (PLAN.md §0).

## Quick start

```powershell
pnpm install          # Node >= 22.18, pnpm 12 (packageManager pinned)
pnpm build            # tsc --noEmit + tsdown per app -> apps/*/dist/web/
pnpm test             # vitest unit tier + Playwright e2e (chromium + firefox) per app
pnpm check-types      # strict typecheck everywhere
pnpm lint             # the one strict flat config, per package
pnpm dev              # tsdown watch for both apps
```

To view a built app: `pnpm --filter @repo/app-test-pyramid serve:web` (or the same for
`@repo/app-shift-left-right`), then open `http://localhost:8080`. Note the server resolves
`dist/web` relative to the **CWD** — run it from the app's folder context as the script does.

## Layout

- `apps/test-pyramid/`, `apps/shift-left-right/` — the two builders, migrated verbatim from the
  source repos (tests, visual baselines and all).
- `packages/typescript-config/` — shared tsconfig bases (`@repo/typescript-config`).
- `packages/eslint-config/` — the one strict flat-config factory (`@repo/eslint-config`, D12).
- `packages/build-config/` — shared tsdown factory (`@repo/build-config`, currently pass-through).
- `site/`, `scripts/` — landing page + site assembly/serve/verify (Phase 3+).
- `.baseline/` — pre-migration `dist/web` copies + hashes from the source repos (manual reference;
  the committed `apps/*/tests/e2e/__screenshots__` are the primary regression gate).

## TODO(owner)

- **OD3**: final repo URL / package scope / deploy target + base path — confirm before Phase 3/6.
- **OD4**: redirects from the two old live URLs, if they were ever public — needs owner input.
- **OD5**: `LICENSE` is MIT (pyramid's licence, per the plan's recommendation) — confirm.
- **OD2**: Turborepo intentionally skipped for now; root scripts use `pnpm -r`. Add `turbo.json` any
  time without restructuring.
