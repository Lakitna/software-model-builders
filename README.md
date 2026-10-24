# model-builders

One home for two WYSIWYG model builders — the **Test Pyramid Builder** and the **Shift-Left-Right
Builder** — served as one website from one pnpm monorepo. Each builder ships as exactly three files
(`index.html`, `styles.css`, `app.js`) plus its `fonts/` folder; shared code is bundled at build
time, never fetched at runtime.

The full implementation plan, constraints (C1–C7), decisions (D1–D15) and phase gates live in
[`PLAN.md`](./PLAN.md). Durable working facts for agents live in [`agent_memory/`](./agent_memory/)
— read the index first.

## Status

**Phase 4 (anti-drift guardrails + site tests) — complete.** The gate now fails on structural drift,
not just behaviour: `pnpm boundaries` rejects app→app and package→app imports, deep imports into
package internals and cycles; `pnpm verify-dist` enforces the 3-files-plus-fonts output contract
(C1) and the no-all-caps rule (C5); `pnpm test` includes the new site-level e2e (landing links,
subpath deep links, cross-builder preference persistence); `.github/workflows/ci.yml` runs the whole
gate on Windows, headless. Each guardrail was proven red-then-green with a deliberate violation. The
source repos remain the read-only reference until cutover (PLAN.md §0). Next: Phases 5–6 (optional
unification; deploy + cutover).

## Quick start

```powershell
pnpm install          # Node >= 22.18, pnpm 12 (packageManager pinned)
pnpm build            # per-app bundles + assembles the deployable site into dist/
pnpm serve            # serves dist/ on http://localhost:8080 (zero-dependency script)
pnpm test             # unit + per-app e2e (chromium + firefox) + the site-level e2e
pnpm test:site        # just the site-level e2e (assembles dist/ first)
pnpm check-types      # strict typecheck everywhere, including the root tooling project
pnpm lint             # root scripts/configs + the one strict flat config, per package
pnpm boundaries       # module-boundary guardrails (dependency-cruiser)
pnpm verify-dist      # deployable-output contract check on dist/ (C1/C5)
pnpm verify           # check-types + lint + boundaries + build + verify-dist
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
- `scripts/` — `serve.mjs` (zero-dep static server: the site, or one app's `dist/web` for e2e),
  `assemble-site.mjs` (copies both apps' `dist/web` + the landing page into `dist/`) and
  `verify-build.mjs` (enforces the output contract; PLAN.md calls it `verify-dist`).
- `tests/site/` — the site-level Playwright suite (root config on port 8090).
- `.dependency-cruiser.cjs` — the module-boundary rules behind `pnpm boundaries`.
- `.github/workflows/ci.yml` — the full gate on Windows runners, headless.
- `.baseline/` — pre-migration `dist/web` copies + hashes from the source repos (manual reference;
  the committed `apps/*/tests/e2e/__screenshots__` are the primary regression gate).

## TODO(owner)

- **OD3**: final repo URL / package scope / deploy target + base path — confirm before Phase 3/6.
- **OD4**: redirects from the two old live URLs, if they were ever public — needs owner input.
- **OD5**: `LICENSE` is MIT (pyramid's licence, per the plan's recommendation) — confirm.
- **OD2**: Turborepo intentionally skipped for now; root scripts use `pnpm -r`. Add `turbo.json` any
  time without restructuring.
