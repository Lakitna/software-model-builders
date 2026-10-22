# model-builders

One home for two WYSIWYG model builders — the **Test Pyramid Builder** and the **Shift-Left-Right
Builder** — served as one website from one pnpm monorepo. Each builder ships as exactly three files
(`index.html`, `styles.css`, `app.js`) plus its `fonts/` folder; shared code is bundled at build
time, never fetched at runtime.

The full implementation plan, constraints (C1–C7), decisions (D1–D15) and phase gates live in
[`PLAN.md`](./PLAN.md). Durable working facts for agents live in [`agent_memory/`](./agent_memory/)
— read the index first.

## Status

**Phase 3 (one website) — complete.** `pnpm build` now assembles a deployable site into `dist/`: the
landing page at `/` plus each builder at `/test-pyramid/` and `/shift-left-right/`; `pnpm serve`
serves it on one origin. Deep links (`#p=`) and the site-wide `model-builders:*` preferences (D8)
work across builders. The source repos `C:\code\test-pyramid-builder` and
`C:\code\shift-left-right-builder` remain the read-only reference until cutover (PLAN.md §0). Next:
Phase 4 (anti-drift guardrails + site-level tests).

## Quick start

```powershell
pnpm install          # Node >= 22.18, pnpm 12 (packageManager pinned)
pnpm build            # per-app bundles + assembles the deployable site into dist/
pnpm serve            # serves dist/ on http://localhost:8080 (zero-dependency script)
pnpm test             # vitest unit tier + Playwright e2e (chromium + firefox) per app
pnpm check-types      # strict typecheck everywhere
pnpm lint             # root scripts + the one strict flat config, per package
pnpm dev              # tsdown watch for both apps
```

`pnpm serve` exposes the landing page at `/` and the builders at `/test-pyramid/` and
`/shift-left-right/`. To view a single builder on its own port during e2e-style work, use its
`serve:web` script (`pnpm --filter @repo/app-test-pyramid serve:web` → `dist/web` on 8080); the
shared server (`scripts/serve.mjs [rootDir] [port]`) resolves `rootDir` relative to the CWD.

## Layout

- `apps/test-pyramid/`, `apps/shift-left-right/` — the two builders, migrated verbatim from the
  source repos (tests, visual baselines and all).
- `packages/typescript-config/` — shared tsconfig bases (`@repo/typescript-config`).
- `packages/eslint-config/` — the one strict flat-config factory (`@repo/eslint-config`, D12).
- `packages/build-config/` — shared tsdown factory (`@repo/build-config`, currently pass-through).
- `packages/theme/`, `packages/fonts/`, `packages/styles/`, `packages/ui/`, `packages/svg/` — the
  runtime shared packages (`@repo/theme` …, PLAN.md §6.2–6.6): chrome theme + D8 keys, the woff2
  pipeline, style primitives/registry/contrast/validation, DOM/dialog/settings/gesture utilities,
  and the domain-free SVG primitives. Style data, layout math and label rendering stay per app.
- `site/` — the landing page (`index.html`, self-contained).
- `scripts/` — `serve.mjs` (zero-dep static server: the site, or one app's `dist/web` for e2e) and
  `assemble-site.mjs` (copies both apps' `dist/web` + the landing page into `dist/`).
- `.baseline/` — pre-migration `dist/web` copies + hashes from the source repos (manual reference;
  the committed `apps/*/tests/e2e/__screenshots__` are the primary regression gate).

## TODO(owner)

- **OD3**: final repo URL / package scope / deploy target + base path — confirm before Phase 3/6.
- **OD4**: redirects from the two old live URLs, if they were ever public — needs owner input.
- **OD5**: `LICENSE` is MIT (pyramid's licence, per the plan's recommendation) — confirm.
- **OD2**: Turborepo intentionally skipped for now; root scripts use `pnpm -r`. Add `turbo.json` any
  time without restructuring.
