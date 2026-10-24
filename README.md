# model-builders

One home for two WYSIWYG model builders — the **Test Pyramid Builder** and the **Shift-Left-Right
Builder** — served as one website from one pnpm monorepo. Each builder ships as exactly three files
(`index.html`, `styles.css`, `app.js`) plus its `fonts/` folder; shared code is bundled at build
time, never fetched at runtime.

The full implementation plan, constraints (C1–C7), decisions (D1–D15) and phase gates live in
[`PLAN.md`](./PLAN.md). Durable working facts for agents live in [`agent_memory/`](./agent_memory/)
— read the index first.

## Status

**Phase 6 (cutover) — prepared; the deploy itself is a manual owner step.** The deployable site is
`dist/` (landing page, `404.html`, both builders) and is served at the domain root of
`https://tools.lakitna.nl`. Both builders' "View source" links point at this monorepo. Phase 7
(cleanup, deleting `PLAN.md`) waits until the deploy is confirmed live.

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
pnpm create builder <name>  # scaffold a new builder from scripts/template-builder
pnpm dev              # tsdown watch for both apps
```

`pnpm serve` exposes the landing page at `/` and the builders at `/test-pyramid/` and
`/shift-left-right/`. To view a single builder on its own port during e2e-style work, use its
`serve:web` script (`pnpm --filter @repo/app-test-pyramid serve:web` → `dist/web` on 8080); the
shared server (`scripts/serve.mjs [rootDir] [port]`) resolves `rootDir` relative to the CWD.

## Deploying

The artifact is `dist/` — publish its **contents** (never the repository) at the web root of
`https://tools.lakitna.nl`. `pnpm verify` gates it; copy it however you like (`rsync`, SFTP, a
panel).

Two things the host must get right:

1. **Trailing slash.** The pages load their assets relatively, so `/test-pyramid` must redirect to
   `/test-pyramid/` — at the slashless URL every asset resolves one level too high. Hosts do this
   automatically for real directories; verify it once.
2. **Cache split.** `fonts/*.woff2` names embed a content hash →
   `Cache-Control: public, max-age= 31536000, immutable`. Bundle/stylesheet/HTML names are stable
   across deploys → they must revalidate, or a redeploy is invisible to returning visitors.

`/404.html` ships for hosts that can be pointed at an error page; ignoring it is harmless. The old
builders' URLs are handled in those repositories (a static host cannot redirect them).

## Layout

- `apps/test-pyramid/`, `apps/shift-left-right/` — the two builders, migrated verbatim from the
  source repos (tests, visual baselines and all).
- `packages/typescript-config/` — shared tsconfig bases (`@repo/typescript-config`).
- `packages/eslint-config/` — the one strict flat-config factory (`@repo/eslint-config`, D12).
- `packages/build-config/` — shared tsdown factory (`@repo/build-config`, currently pass-through).
- `packages/theme/`, `packages/fonts/`, `packages/styles/`, `packages/ui/`, `packages/svg/`,
  `packages/builder/` — the runtime shared packages (`@repo/theme` …, PLAN.md §6.2–6.6): chrome
  theme
  - D8 keys, the woff2 pipeline, style primitives/registry/contrast/validation + the shared style
    contract and recipe table, DOM/dialog/settings/gesture utilities, the domain-free SVG
    primitives, and the `Builder<TModel>` adapter contract. Style data, layout math and label
    rendering stay per app.
- `scripts/template-builder/` — the `pnpm create builder` template (`.tmpl` files with
  placeholders).
- `.changeset/` — versioning config (private packages; changelog is the record).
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

- **Remaining on cutover**: deploy `dist/` to `https://tools.lakitna.nl`, then archive the two
  source repos (keep their Pages serving a redirect, added from those repos) and confirm the site by
  hand. Phase 7 (delete `PLAN.md`, strip migration comments) follows the live deploy.
- **OD3**: confirm the final repository URL — the builders' "View source" links assume
  `github.com/Lakitna/Model-Builders`.
- **OD5**: `LICENSE` is MIT (pyramid's licence, per the plan's recommendation) — confirm.
- **OD2**: Turborepo intentionally skipped for now; root scripts use `pnpm -r`. Add `turbo.json` any
  time without restructuring.
