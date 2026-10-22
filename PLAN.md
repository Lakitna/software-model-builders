# model-builders — Implementation Plan

> **Status:** Proposed, not started. No code exists in `C:\code\model-builders` yet (empty dir).
> **Last updated:** 2026-10-22 — re-audit incorporated: both source repos now ship a strict
> type-aware ESLint config and a two-tier test suite with `tests/REQUIREMENTS.md`; the pyramid repo
> has an `agent_memory/` folder and TypeScript 6. All four patterns are adopted by this plan
> (D11–D15, updated section 4, new sections 6.8–6.9).
> **Audience:** an implementing agent (human or AI) taking this over cold.

---

## 0. How to use this document

- Read sections 1–6 before writing any code. Section 4 is the audit; if reality disagrees with
  section 4, **stop and re-audit** — the two source repos are the source of truth, this doc is a
  snapshot dated above.
- Execute section 7 **phase by phase**. Each phase ends in a "Verify" gate. Do not start the next
  phase until the current gate passes.
- Section 10 holds hard rules (accessibility, do-not-rename, style). Violating them is a bug.
- Section 3 lists **open decisions**. If an open decision blocks you, pick the recommended default,
  add a `TODO(owner)` note in the phase's output, and keep going; do not stall.
- Do **not** delete or modify `C:\code\shift-left-right-builder` or
  `C:\code\test-pyramid-builder`. They are the reference for the migration.

---

## 1. Mission

Serve two WYSIWYG model builders as one website from one monorepo:

| Builder                  | Source repo                        | Output JS name today | URL param               | Model                                            |
| ------------------------ | ---------------------------------- | -------------------- | ----------------------- | ------------------------------------------------ |
| Test Pyramid Builder     | `C:\code\test-pyramid-builder`     | `generator.js`       | `#p=` base64url JSON    | `PyramidModel` (layers + widths)                 |
| Shift-Left-Right Builder | `C:\code\shift-left-right-builder` | `app.js`             | `#p=` base64url DEFLATE | `GraphModel` (curves + points + phases + events) |

The two grew from a shared ancestor (the pyramid builder's infra + style system were copied into
the shift builder). They are now 60–70% duplicated by text, and **already drifted** (see 4.4). The
goal is one maintainable, scalable home that prevents further drift.

---

## 2. Non-negotiable constraints

**C1 — 3-file output per builder.** Each builder's deployable artifact is exactly three files:
`index.html`, `styles.css`, `app.js`. No extra JS chunks, no code-splitting, no source maps in the
artifact, no hashed asset filenames. Shared code must be **bundled/inlined at build time**.

**C2 — Fonts are the one exception.** Fonts ship as separate static files (or the builder renders
with fallback fonts). Fonts are an enhancement, never a hard dependency for correctness.

**C3 — Each builder stays self-contained at runtime.** A builder must not `fetch` shared JS/CSS
from another builder or from a shared runtime module. The only cross-builder sharing happens at
author time (source packages) and at build time (bundling).

**C4 — Preserve public API.** Style ids (`#s=`), URL hash params (`#p=`, `#s=`), and the URL wire
formats are public. **Never rename a shipped style id.** Wire-format changes require a version bump
and a documented fallback (both builders already degrade to a default model + warning banner on an
invalid hash — keep that behavior).

**C5 — Accessibility / owner constraints.** No all-caps anywhere. No acid/neon-yellow accents.
Klein-blue accent convention. Generous line height, no justified text. See section 10.

**C6 — Zero runtime npm dependencies.** The shipped bundle has no npm runtime deps today (fonts are
static files). Keep it that way unless the owner approves otherwise.

**C7 — Simplest direct implementation.** If a feature fits an existing extension point, add the
case; do not expand the architecture. (Explicit owner preference, recorded in the pyramid builder's
`agent_memory/builder-facts.md`.)

---

## 3. Decisions

### 3.1 Locked (from owner + this plan)

| #   | Decision                                                                                                                                                    | Rationale                                                                                                                                                                                                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | **Monorepo at `C:\code\model-builders`.**                                                                                                                   | One home, one build, shared packages.                                                                                                                                                                                                                                                                        |
| D2  | **pnpm workspaces.**                                                                                                                                        | De-facto standard for TS monorepos; `workspace:` protocol + catalogs; strict. (npm workspaces is the fallback — see 3.2 OD1.)                                                                                                                                                                                |
| D3  | **JIT ("internal") source packages.** `package.json` `exports` point at `./src/*.ts`; each builder's bundler compiles them.                                 | Matches C1 (bundle at build time) with the least config.                                                                                                                                                                                                                                                     |
| D4  | **Multi-page app (MPA) under one origin**, not an SPA. Landing `index.html` + `/<builder>/` paths.                                                          | C1/C3 forbid a shared runtime shell; MPA fits the URL-owns-the-document model.                                                                                                                                                                                                                               |
| D5  | **tsdown** (already used) with a shared config factory; keep the existing copy+minify pipeline.                                                             | Preserves current behavior; low risk.                                                                                                                                                                                                                                                                        |
| D6  | **Fonts copied into each builder's output** (`dist/<builder>/fonts/`), from one shared source package.                                                      | Keeps every font URL relative to the page (works at any base path); C2 allows it. Dedup to a shared `/fonts/` is a later optimization (OD6).                                                                                                                                                                 |
| D7  | **Shared chrome CSS inlined at build time** into each builder's single `styles.css`.                                                                        | Preserves C1 while de-duplicating source CSS.                                                                                                                                                                                                                                                                |
| D8  | **Unified chrome storage keys** across the site (`model-builders:theme`, `model-builders:style`, `model-builders:png-export`, `model-builders:svg-export`). | One site, one preference set; switching builders keeps the user's theme/style. (Changes behavior slightly — see OD5.)                                                                                                                                                                                        |
| D9  | **Fresh git history** in the new repo; leave old repos intact and archive them after cutover.                                                               | Cheapest, least error-prone.                                                                                                                                                                                                                                                                                 |
| D10 | **CI builds and verifies every builder** on every change.                                                                                                   | Anti-drift gate.                                                                                                                                                                                                                                                                                             |
| D11 | **TypeScript 6 (`^6.0.3`) everywhere**, one version via pnpm catalog.                                                                                       | Pyramid is already on 6.0.3 — deliberately the version VS Code bundles, keeping editor and CLI in agreement. `typescript-eslint` supports `>=4.8.4 <6.1.0`, so TS 7 is not an option. Shift is on 5.8.3: bump during migration and fix TS-6 fallout.                                                         |
| D12 | **One strict lint config** — `@repo/eslint-config`, factory built from the pyramid's `eslint.config.js`, used by every package and app.                     | js + unicorn + tseslint `strictTypeChecked`/`stylisticTypeChecked` **as published: no rule switched off**; code conforms, config does not bend. Pyramid variant is the template (it type-checks `src/`, `tests/`, and root `*.config.ts` via `tsconfig.node.json`; shift's configs are currently unchecked). |
| D13 | **Migrate both test suites verbatim** (vitest unit + Playwright e2e per app) and use them as the regression gate.                                           | They already encode the apps' contracts and visuals. Share the harness _shape_, not the domain tests — see 6.9.                                                                                                                                                                                              |
| D14 | **`agent_memory/` at the monorepo root** (index + topic files + standing rules).                                                                            | Owner-endorsed pattern from the pyramid repo; durable facts live where agents will find them.                                                                                                                                                                                                                |
| D15 | **`tests/REQUIREMENTS.md` traceability for every app suite** (REQ ids, tiers table, expected-red, traceability matrix, quarantine policy).                  | Owner-endorsed pattern now present in both repos.                                                                                                                                                                                                                                                            |

### 3.2 Open decisions (pick the recommended default; flag with `TODO(owner)`)

| #   | Question                                                      | Recommended default                                                                                                                                        |
| --- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OD1 | pnpm vs npm workspaces?                                       | **pnpm** (D2). If pnpm is unavailable in the environment, npm workspaces works; catalogs and strictness are lost.                                          |
| OD2 | Add Turborepo?                                                | **Yes, but it is optional.** `turbo.json` is trivial; if skipped, replace `turbo run X` with `pnpm -r X`.                                                  |
| OD3 | Final repo URL / package name / deploy target?                | Assume GitHub repo `Lakitna/Model-Builders`, GitHub Pages or equivalent static host, served at a **subpath-safe** root. Confirm before touching URL bases. |
| OD4 | Old live URLs — redirect?                                     | If the two old builders were publicly shared, add redirects from their old URLs to the new paths before decommissioning. **Needs owner input.**            |
| OD5 | License?                                                      | Pyramid is MIT, shift is ISC. **Recommend MIT** for the monorepo; confirm.                                                                                 |
| OD6 | Shared root `/fonts/` instead of per-builder copies?          | Defer. Copy per builder first (D6); revisit if asset duplication matters.                                                                                  |
| OD7 | Restore git history from the two repos via `git filter-repo`? | No (D9). Only if the owner wants blame continuity.                                                                                                         |

---

## 4. Current-state audit

### 4.1 Source repos (verified 2026-10-17)

Both are zero-runtime-dependency vanilla TypeScript + SVG web apps, `type: module`, built with
`tsdown` (rolldown). `dist/web/` is gitignored and produced by `npm run build`.

**Re-audited 2026-10-22.** Both repos now also ship: a strict type-aware `eslint.config.js`
(`@eslint/js` + `eslint-plugin-unicorn` + tseslint `strictTypeChecked`/`stylisticTypeChecked`, used
as published — no rules disabled), a two-tier test suite (`tests/unit` vitest in `node` env,
`tests/e2e` Playwright on Chromium + Firefox with committed visual baselines), and a
`tests/REQUIREMENTS.md` traceability doc. They are no longer test-free; the plan treats the suites
as the primary regression gate (D13).

- `C:\code\test-pyramid-builder` — git repo, origin `github.com/Lakitna/Test-Pyramid-Builder`.
  Has `LICENSE` (MIT), `README.md`, and `agent_memory/` (index `builder-facts.md` + 10 topic files —
  high-value facts, mine them all). **TypeScript 6.0.3** (deliberately the version VS Code bundles;
  `agent_memory/build.md` records the typescript-eslint `<6.1.0` ceiling). Has `tsconfig.node.json`
  so the root `*.config.ts` are type-checked by lint and editor.
- `C:\code\shift-left-right-builder` — git repo, origin
  `github.com/Lakitna/Shift-Left-Right-builder`. `README.md` is a one-line stub; `PLAN.md` describes
  the build; no `LICENSE` file (`package.json` says ISC). **TypeScript 5.8.3 — drift: bump to 6
  during migration (D11).** No `tsconfig.node.json`; its root `*.config.ts` are linted but not
  type-checked.

**Line counts (src, bytes):**

| File                  | shift-left-right | test-pyramid |
| --------------------- | ---------------: | -----------: |
| `model.ts`            |           19 984 |       19 355 |
| `render.ts`           |           58 506 |       41 909 |
| `editor.ts`           |           52 003 |       39 270 |
| `index.ts`            |           15 531 |       23 074 |
| `styles.css`          |           13 627 |       12 777 |
| `index.html`          |            8 090 |        7 666 |
| `export.ts`           |            5 495 |        6 356 |
| `urlState.ts`         |            8 041 |        2 596 |
| `styles/*` (10 files) |        ~10 files |    ~10 files |

Shift-only modules: `dom.ts`, `gesture.ts`, `history.ts`, `settings.ts`, `ui.ts`,
`exportDialog.ts`, `presets.ts`. Pyramid-only: presets live inside `model.ts`.

### 4.2 Shared vs diverged (SHA-256 + normalized comparison)

`IDENTICAL` = byte-for-byte. `SAME(norm)` = identical after CRLF→LF normalization. `DIFFERS` =
real content difference (often only a `Graph`↔`Pyramid` type name, a storage key, or 2-vs-4-space
indentation; some are semantic).

| File                                                                                                 | Verdict      | Nature of difference                                                                                                                           |
| ---------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/fonts.generated.ts`                                                                             | IDENTICAL    | —                                                                                                                                              |
| `src/fonts/*.woff2` (19 files)                                                                       | IDENTICAL    | —                                                                                                                                              |
| `.editorconfig`                                                                                      | IDENTICAL    | —                                                                                                                                              |
| `tsconfig.json`                                                                                      | IDENTICAL    | —                                                                                                                                              |
| `tsconfig.node.json`                                                                                 | pyramid only | shift's root `*.config.ts` are parsed but not type-checked                                                                                     |
| `eslint.config.js`                                                                                   | DIFFERS      | same three-layer philosophy; pyramid is a superset (type-checks `*.config.ts` via `tsconfig.node.json`; allows `vitest/config` `defineConfig`) |
| `vitest.config.ts`                                                                                   | DIFFERS      | same shape; pyramid adds `tests/unit/setup.ts` canvas stub                                                                                     |
| `playwright.config.ts`                                                                               | DIFFERS      | same shape; pyramid runs headed locally, shift headless; worker pools differ (CI 2 vs CI 2/4)                                                  |
| `tests/REQUIREMENTS.md`                                                                              | DIFFERS      | per-app requirement sets — by design, not drift                                                                                                |
| `tests/{unit,e2e}`                                                                                   | DIFFERS      | per-app domain tests — by design, not drift                                                                                                    |
| `scripts/build-font.mjs`                                                                             | SAME(norm)   | line endings only                                                                                                                              |
| `.prettierignore`                                                                                    | SAME(norm)   | line endings only                                                                                                                              |
| `.prettierrc`                                                                                        | DIFFERS      | indentation (2 vs 4 spaces)                                                                                                                    |
| `.gitignore`                                                                                         | DIFFERS      | cosmetic                                                                                                                                       |
| `.vscode/*`                                                                                          | DIFFERS      | cosmetic / line endings                                                                                                                        |
| `scripts/serve-web.mjs`                                                                              | DIFFERS      | minor (root dir / copy)                                                                                                                        |
| `src/fonts.ts`                                                                                       | DIFFERS      | only the imported style type name                                                                                                              |
| `src/theme.ts`                                                                                       | DIFFERS      | `localStorage` key only                                                                                                                        |
| `src/styleState.ts`                                                                                  | DIFFERS      | storage key + style type name                                                                                                                  |
| `src/styles/index.ts`                                                                                | DIFFERS      | style type name                                                                                                                                |
| `src/styles/validate.ts`                                                                             | DIFFERS      | domain nouns + field lists                                                                                                                     |
| `src/styles/{types,classic,draftsman,contrast,de-stijl,toon,unicorn,bartosz}.ts`                     | DIFFERS      | `GraphStyle` vs `PyramidStyle` contract + per-domain canvas/stroke/layout                                                                      |
| `src/urlState.ts`                                                                                    | DIFFERS      | pyramid = plain base64url JSON; shift = DEFLATE + compact wire + `[x,y]` tuples                                                                |
| `src/export.ts`                                                                                      | DIFFERS      | same shape, different render call + options                                                                                                    |
| `src/index.ts`, `src/editor.ts`, `src/render.ts`, `src/model.ts`, `src/index.html`, `src/styles.css` | DIFFERS      | genuinely domain-specific                                                                                                                      |

### 4.3 Build / runtime facts (do not re-derive — confirm against the repos)

**Test pyramid** (`agent_memory/build.md` + `agent_memory/tests.md` are authoritative for detail;
`builder-facts.md` is the index and carries the standing rules):

- `npm run build` = `tsc && tsdown`. `tsc` = typecheck only (`noEmit: true`).
- `tsdown.config.ts`: entry `{ generator: 'src/index.ts' }` → `dist/web/generator.js`; ESM,
  `platform: browser`, `target: esnext`, `minify: true`; `clean` default on; native `copy` of
  `index.html`, `styles.css`, `fonts/*.woff2` → `dist/web/fonts`; `hooks['build:done']` minifies
  HTML (html-minifier-terser) + CSS (clean-css).
- `npm run build:fonts` regenerates `src/fonts/` (content-hashed names, sha256[:10]) +
  `src/fonts.generated.ts` from `@fontsource` devDeps (19 faces, ~310 KB). **Commit both.**
- `npm run serve:web` = `node scripts/serve-web.mjs [port]` (default 8080). Serves `dist/web`
  **relative to CWD** — run from the repo root (PowerShell gotcha).
- Fonts are injected lazily per style (`ensureFontFaces`); Chrome eagerly fetches every `@font-face`
  rule in the document, so only the active style's faces are injected at boot.
- `tsdown` does **not** typecheck — hence `tsc &&` in build.
- Node warning: tsdown wants Node ≥ 22.18 (22.14 is deprecated).

**Shift-left-right** (`PLAN.md` is partially authoritative): same pipeline shape; entry
`{ app: 'src/index.ts' }` → `dist/web/app.js`; build is `tsc --noEmit && tsdown`. URL state is
compressed (`CompressionStream('deflate-raw')`) with a compact wire format. It is **async** where
the pyramid's URL state is sync.

**Test facts (both repos, suites added 2026-10-20/22):** `npm test` = `test:unit` (vitest, `node`
environment, files _and_ tests shuffled) then `test:e2e` (`playwright test --shuffle`). E2E builds
`dist/web` and serves it with the repo's own static server (no dev server). Visual baselines are
committed at `tests/e2e/__screenshots__/{chromium,firefox}/<spec>/` with `maxDiffPixels: 150`; DPR
is pinned to 1 in config — never remove. `reuseContext: true` with small worker pools (Firefox
teardown stalls and renderer crashes under contention on Windows). The unit tier is pure-logic only
(model, url-state, styles, validate, presets/history/settings/ui; pyramid adds render geometry via a
canvas stub whose `getContext` returns `null`). Also `typecheck:tests` (`tsc -p
tests/tsconfig.json`) and, pyramid only, `typecheck:config` (`tsc -p tsconfig.node.json`).

### 4.4 Divergences to reconcile (drift evidence)

- Same style, different values: e.g. `classic` chrome `--background` dark is `#1e232b` (pyramid)
  vs `#14171d` (shift); pyramid classic title is 20px, shift classic title is 22px.
- Naming drift: `GraphStyle`/`PyramidStyle`, `curves`/`layers`, `curveOutline`/`layerOutline` +
  `separatorWidth`, `phasePositions`/tag etc.
- Formatting drift: 2-space vs 4-space Prettier, mixed CRLF/LF across files.
- Toolchain drift: TypeScript 6.0.3 (pyramid) vs 5.8.3 (shift); pyramid's lint type-checks the root
  `*.config.ts`, shift's does not; pyramid runs e2e headed locally, shift headless.
- URL codec drift: sync/plain-base64 vs async/DEFLATE-compact.
- Generate later: the style _data_ may legitimately differ per builder (canvas keys differ by
  design). Unify the **contract and utilities**, not necessarily every literal value.

### 4.5 Baseline capture — DO THIS FIRST (before any code change)

From a machine that can run both source repos:

1. In each source repo: `npm ci`, `npm run build`, `npm start` (watch) or just build.
2. Save a copy of each `dist/web/` to `C:\code\model-builders\.baseline\<name>\`.
3. Record representative share URLs (one per preset per builder, plus a dark/light and one styled
   `#s=`) and save screenshots of each into `.baseline\screenshots\`.
4. Hash each built `app.js`/`generator.js` (`Get-FileHash`) and record it in
   `.baseline\hashes.txt`.

This baseline is the reference for "no visual/behavioral regression" during migration. The bundle
hash will change (minifier/inlining), so treat hashes as "before" snapshots, not equality gates;
the **screenshots** are the real regression gate.

**Update (2026-10-22):** the repos now carry their own committed visual baselines
(`tests/e2e/__screenshots__/`) and full e2e suites — those become the _primary_ gate from Phase 1
on. The `.baseline/` capture stays useful as a manual reference and for share-URL fixtures; also
copy each repo's `tests/REQUIREMENTS.md` into `.baseline/` so the requirement set is snapshotted.

---

## 5. Target architecture

### 5.1 Directory tree

```
model-builders/
├─ package.json                # private, packageManager pinned, scripts delegate to turbo/pnpm
├─ pnpm-workspace.yaml         # packages: ["apps/*", "packages/*"]
├─ pnpm-lock.yaml
├─ turbo.json                  # OPTIONAL (OD2)
├─ tsconfig.base.json
├─ .editorconfig .prettierrc .prettierignore .gitignore
├─ .vscode/                    # settings.json, extensions.json
├─ eslint.config.js            # root: @repo/eslint-config + site-wide boundary rules (D12)
├─ agent_memory/               # index + topic files + standing rules (D14) — keep updated
├─ README.md
├─ PLAN.md                     # this file
├─ site/
│  └─ index.html               # self-contained landing page (inline CSS) → dist/index.html
├─ scripts/
│  ├─ serve.mjs                # serves assembled dist/ on one port
│  ├─ assemble-site.mjs        # builds dist/ from apps/* and site/
│  └─ verify-dist.mjs          # enforces C1 (exactly 3 files per builder dir + fonts/)
├─ packages/
│  ├─ typescript-config/       # @repo/typescript-config  (tsconfig bases)
│  ├─ eslint-config/           # @repo/eslint-config      (strict flat-config factory, D12)
│  ├─ build-config/            # @repo/build-config       (tsdown factory + CSS assembly + verify helpers)
│  ├─ theme/                   # @repo/theme
│  ├─ fonts/                   # @repo/fonts             (fonts.ts + fonts.generated.ts + fonts/*.woff2 + build script)
│  ├─ styles/                  # @repo/styles            (style contract primitives + registry helpers + validate utils)
│  ├─ svg/                     # @repo/svg               (render primitives)
│  └─ ui/                      # @repo/ui                (dom/history/settings/gesture/export-dialog/chrome behavior)
└─ apps/
   ├─ test-pyramid/
   │  ├─ package.json
   │  ├─ tsconfig.json
   │  ├─ tsconfig.node.json    # type-checks this app's root *.config.ts (D12)
   │  ├─ tsdown.config.ts
   │  ├─ vitest.config.ts      # migrated verbatim (incl. tests/unit/setup.ts canvas stub)
   │  ├─ playwright.config.ts  # migrated verbatim (DPR pin, reuseContext, worker pools)
   │  ├─ eslint.config.js      # thin wrapper: @repo/eslint-config + minimal app overrides
   │  ├─ tests/                # REQUIREMENTS.md + tsconfig.json + unit/ + e2e/ (migrated verbatim)
   │  └─ src/                  # index.html, styles.css, index.ts, model.ts, render.ts, editor.ts, export.ts, presets.ts, urlState.ts
   └─ shift-left-right/
      └─ … same shape — add the tsconfig.node.json + config type-checking it lacks (pyramid is the template)
```

Naming note: `apps/` is the conventional Turborepo/Nx layout and is the most AI-legible choice.
Each app **is** a "model builder".

### 5.2 Output contract (C1)

Per builder, the built artifact directory contains **exactly**:

```
dist/<builder>/
├─ index.html
├─ styles.css
├─ app.js
└─ fonts/            # C2 exception — 0..n .woff2 files
```

Forbidden: extra `.js`, `.css`, `.js.map`, `.css.map`, `assets/`, hashed chunk names. Enforced by
`scripts/verify-dist.mjs` (Phase 6) and a CI gate.

The whole site assembles to:

```
dist/
├─ index.html                     # landing
├─ test-pyramid/{index.html,styles.css,app.js,fonts/}
└─ shift-left-right/{index.html,styles.css,app.js,fonts/}
```

### 5.3 Package dependency graph (allowed edges only)

```
apps/test-pyramid ─┐
apps/shift-left-right ─┼─> @repo/{svg, styles, fonts, ui, theme, build-config, typescript-config}
                       └─> (never) the other app
```

- Apps may import any `packages/*`.
- Packages may import other packages, but keep it a DAG (e.g. `svg` → `typescript-config` only).
- **No app imports another app. No `@repo/*` imports an app.** Enforced by boundary lint (Phase 6).

---

## 6. Shared package specifications

All packages are **JIT/internal**: `package.json` has an `exports` map pointing at `./src/*.ts`,
no `build` script, `"private": true` unless the owner publishes. Example:

```jsonc
// packages/svg/package.json
{
  "name": "@repo/svg",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts" },
  "scripts": { "check-types": "tsc --noEmit", "lint": "eslint ." },
  "devDependencies": { "@repo/typescript-config": "workspace:*" },
}
```

Consuming app:

```jsonc
{ "dependencies": { "@repo/svg": "workspace:*" } }
```

### 6.1 `@repo/typescript-config`

- `base.json` = the current `tsconfig.json` `compilerOptions` (identical in both repos) with
  `noEmit: true`. Apps `extends` it. Do not add a root `tsconfig.json` with `include` — only a
  solution-style file if needed, and it must not invalidate per-package caches.
- `browser-app.json` = `base.json` + `include: ["src"]`, `types: []`.

### 6.2 `@repo/theme`

- Moves `theme.ts`. Exports `type Theme`, `initTheme(storageKey?)`, `isDarkMode()`,
  `toggleTheme(storageKey?)`.
- Parameterize the storage key (default `model-builders:theme`, D8). Apps call
  `initTheme()` before first paint.

### 6.3 `@repo/fonts`

- Moves `fonts.ts`, `fonts.generated.ts`, and the `fonts/*.woff2` assets; moves the font-build
  script to `packages/fonts/scripts/build-font.mjs` (or root `scripts/` with a `--out` arg).
- Decouple from style types: `loadStyleFonts(faces: readonly (readonly [string, number])[])` and
  `ensureFontFaces(faces)` take the key list, not a `*Style` object. Apps pass
  `getActiveStyle().typography.fonts`.
- `FONT_FACES[].url` stays `fonts/<hashed>.woff2` (relative). The app's tsdown `copy` copies
  `@repo/fonts/src/fonts/*.woff2` into `dist/web/fonts` (or `dist/<builder>/fonts` after assemble).
- Keep OFL licensing; redistributed as files.

### 6.4 `@repo/styles`

Scope = **contract primitives + registry helpers + validation utilities**. Do **not** force one
generic style type across both builders in v1 (that is a later, riskier refactor — see Phase 5
optional).

- `core/types.ts`: move the domain-agnostic primitives both repos already share in shape:
  `TypographyRole`, `MultilineTypographyRole`, `PatternName`, `StyleGradient`, `PatternDef`,
  `StyleFills`, `StyleJitter`, `LabelMode`, `StyleLabelTreatment`, `FrameMode`, `ChromeTokens`,
  `StyleSparkles`/`StyleSparkles` shape.
- `core/registry.ts`: a generic registry helper (`createStyleRegistry<TStyle extends {id:string; name:string}>(styles)`),
  plus `isValidStyleId`, `getStyle` factories, and `DEFAULT_STYLE_ID = 'classic'`.
- `core/contrast.ts`: `channelLuminance`, `relativeLuminance`, `contrastRatio`, `StyleIssue` (pure).
- `core/validate.ts`: a parameterized checker
  `validateStyleAgainst(config, { strictText }): StyleIssue[]` where `config` supplies the
  fill-vs-ground checks and text pairs. Each builder's `styles/validate.ts` becomes a thin wrapper.
- **Style data (`classic.ts`, `toon.ts`, …) stays in each app** in v1, because canvas/stroke/layout
  are domain-specific. They import the primitives from `@repo/styles`. Extract a shared fragment
  (e.g. an identical `jitter` or `label` block) only when it is byte-identical and you can prove
  rendering is unchanged.

### 6.5 `@repo/svg`

Render **primitives** only; composition stays per app.

- Move from the two `render.ts` files everything that is not domain drawing: `svgEl`/`svgElNs`,
  `serializeSvg(svg, { embedFontCss })`, `textWidth`, `wrapText`/`wrapToWidth`, XML escaping,
  band-limited jitter (`sketchGeometry`'s noise core), pattern/hatch builders, and the label
  renderers (`chip`/`plate`/`bubble`/`plain-halo`).
- Each app's `render.ts` keeps its domain composition (axes/gridlines/curves vs stacked trapezoids)
  and imports primitives from `@repo/svg`.
- **This is the highest-risk extraction** (the render files are the largest). Extract
  incrementally: move one primitive at a time, build + screenshot-diff after each.

### 6.6 `@repo/ui`

Chrome/behavior utilities, not domain rendering.

- From `shift-left-right` (pyramid has some inlined or absent): `dom.ts` (`mustFind`, etc.),
  `ui.ts` (`flashButton`), `history.ts`, `settings.ts`, `gesture.ts`, and the generic parts of
  `exportDialog.ts` (`collectDialogElements`, `createExportDialog`, `createPreviewRefresher`).
- Generic export helpers: `triggerDownload`, `rasterizeSheet` (SVG string + raster size → PNG Blob).
  The model-specific `buildSvgString`/`buildPngSheet` (which call the app's renderer) stay per app
  and call the shared rasterizer.
- `settings.ts` stores use the unified keys (D8): `model-builders:png-export`,
  `model-builders:svg-export`.
- Style-menu / share-menu behavior can live here; the **markup** stays per app's `index.html`
  (C3). Optional build-time HTML partial inlining is a Phase 5 option, not a requirement.

### 6.7 `@repo/build-config`

- `defineWebBuild({ entry = 'src/index.ts', outName = 'app' })` returns a `tsdown` config with:
  ESM, browser platform, `target: esnext`, `minify: true`, `clean: true`,
  `copy` of `index.html` + `styles.css` + fonts, and a `build:done` hook that:
  1. assembles `dist/web/styles.css` = inlined shared CSS partials + app CSS (C1/D7), then minifies
     with clean-css;
  2. minifies `dist/web/index.html` with html-minifier-terser.
- HTML/CSS minify settings = exactly the current ones (`collapseWhitespace`, `conservativeCollapse`,
  `removeComments`, `removeOptionalTags`; clean-css `level: 1`).
- If tsdown cannot resolve a `workspace:` package from its config loader, fall back to a root
  `tools/tsdown.base.ts` imported by relative path. Test this early (Phase 1).

**CSS inlining approach (D7):** author each app's `src/styles.css` with a relative `@import` of the
shared partial(s), e.g. `@import '../../../packages/ui/src/chrome.css';`, and let clean-css inline
`@import`s during `build:done` (`new CleanCSS({ level: 1, inline: ['local'], relativeTo: ... })`).
Verify the emitted `dist/web/styles.css` has no `@import` left. If clean-css inlining proves flaky,
use a tiny concat step instead — same result, no new deps.

### 6.8 `@repo/eslint-config`

- Exports a factory (e.g. `strictConfig({ tsconfigNode?, sideEffectAllow? })`) producing the
  pyramid's three-layer flat config: `@eslint/js` recommended + `eslint-plugin-unicorn`
  recommended + tseslint `strictTypeChecked` + `stylisticTypeChecked`, **used as published — no
  rule from either preset is switched off**; code conforms to the config, not the other way round
  (owner-endorsed, D12).
- Every package's and app's `eslint.config.js` is a thin wrapper: call the factory, add the
  package's own ignores and any genuinely needed `unicorn/no-top-level-side-effects` allowlist
  entries (`defineConfig` from playwright/tsdown/vitest configs).
- Type-check coverage must include `src/`, `tests/`, **and** root `*.config.ts` (via an explicit
  `parserOptions.project` pointing at a `tsconfig.node.json` — `projectService` does not discover
  sibling `tsconfig.*.json` files). The pyramid's config is the template; shift's "configs parsed
  but not type-checked" gap is closed, not carried over.
- The Node build scripts keep the explicit three-globals block (`console`, `process`, `URL`) —
  no blanket `env: node`; if a script needs another global, `no-undef` says so and it gets added.
- Phase 4 boundary rules (`eslint-plugin-boundaries`) are added in the **root** config built by
  this factory, not by bending per-package configs.

### 6.9 Test harness — what is shared, what is not

Owner instruction: use the existing suites to the fullest, but be careful about generalisation.
Concretely:

- **Share as a copied shape, not an imported package:** the two-tier layout (`tests/unit` vitest in
  `node` env + `tests/e2e` Playwright chromium+firefox), the config idioms (shuffled files and
  tests, `globals: false`, `restoreMocks`, DPR pin to 1, `reuseContext: true`,
  `snapshotPathTemplate`, `maxDiffPixels: 150`, small worker pools), the `tests/tsconfig.json` +
  `tsconfig.node.json` split, the script names (`test`, `test:unit`, `test:e2e`,
  `test:e2e:update`, `typecheck:tests`, `typecheck:config`), and the `REQUIREMENTS.md` structure
  (sources, tiers table, expected-red convention, stable REQ ids, traceability matrix, quarantine
  policy).
- **Do NOT share (stays per app):** model/geometry/url-state unit tests (layers/widths vs
  curves/points/phases/events), fixtures, e2e specs and helpers (`gotoApp`, seed-`localStorage`
  after boot then reload, `spyOn*`-via-WeakSet, real `page.mouse` only), visual baselines, and REQ
  ids. A cross-app "generic builder" e2e suite is explicitly rejected (C7): the two apps' behaviours
  diverge enough that a shared suite would encode the lowest common denominator and hide real
  regressions.
- The pyramid's `tests/unit/setup.ts` canvas stub exists because its `render.ts` grabs a context at
  module load; shift's unit tier is pure-logic and needs no stub. Do not push the stub into a
  shared config — it would mask a future accidental DOM dependency in shift.
- Shared `packages/*` get colocated vitest tests for their own contracts (registry, contrast maths,
  primitives). They do **not** get a `REQUIREMENTS.md` — user-facing requirements belong to apps;
  package tests cite the app `REQ-xx` they back where applicable.

### 6.10 `@repo/shell` (optional, Phase 5)

Only if header/nav duplication becomes painful. Would export chrome behavior + a `mountChrome()`
helper. Keep it out of v1 to preserve simplicity (C7).

---

## 7. Phases

Conventions for every phase: work on a branch, run the phase's Verify gate, commit. Use
`pnpm` (or the OD1 fallback). Commands shown are cross-platform; on PowerShell chain with `;`.

### Phase 0 — Baseline capture (no code)

Steps: section 4.5. Nothing in `model-builders` except `.baseline/`.

**Deliverable:** `.baseline/{test-pyramid,shift-left-right}/`, `.baseline/screenshots/`,
`.baseline/hashes.txt`.
**Verify:** both source repos build **and their full suites pass** (`npm test` — unit + e2e);
baseline screenshots open and show the known-good renders. A red suite in a source repo is a
finding to record in `ISSUES.md` per the agent-memory rule, not a blocker to migrate around.

### Phase 1 — Scaffold the monorepo

Steps:

1. `pnpm init` at the root; make it `private: true`; add `packageManager`; add scripts
   (`build`, `check-types`, `lint`, `dev`, `verify`) delegating to turbo/pnpm.
2. Create `pnpm-workspace.yaml` (`apps/*`, `packages/*`).
3. Copy root dotfiles (`.editorconfig` identical; reconcile `.prettierrc` to the pyramid's
   4-space/100-col config; `.gitignore`/`.prettierignore`; `.vscode/*`).
4. Add `tsconfig.base.json`, `packages/typescript-config`, and `packages/eslint-config` (D12 —
   factory extracted from the pyramid's `eslint.config.js`). Add a pnpm **catalog** pinning the
   single `typescript: ^6.0.3` (D11) plus shared toolchain versions (eslint 10, typescript-eslint
   8.71, eslint-plugin-unicorn 78, vitest 5, @playwright/test 1.64, tsdown 0.21).
5. Add `packages/build-config` with a **pass-through** `defineWebBuild` (no shared CSS yet) and a
   smoke test that tsdown can load it.
6. Copy each repo into `apps/<name>/` **verbatim** — `src/`, `tests/` (incl. `REQUIREMENTS.md`,
   `tsconfig.json`, and the `__screenshots__/` visual baselines), `tsdown.config.ts`,
   `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js`, `tsconfig.node.json` (pyramid;
   create the missing one for shift), `scripts/` until superseded — minus `node_modules/`, `dist/`,
   `test-results/`, `package-lock.json`, `.git/`. Rename the package to
   `@repo/app-test-pyramid` / `@repo/app-shift-left-right`. Bump shift's `typescript` to the catalog
   `^6.0.3` and fix any TS-6 fallout (e.g. the `HTMLElement.hidden` widening → `Boolean(el.hidden)`
   at menu toggles, already handled in pyramid).
7. Seed `agent_memory/` at the root (D14): copy the pyramid's topic files, split shared facts from
   pyramid-only ones, fold the shift `PLAN.md` design decisions in, and carry over the index's two
   standing rules verbatim — **defects are recorded in `ISSUES.md` and fixed in a separate reviewed
   change, never inline** — and the **deliberate-exceptions list** (Classic exports carry no fonts;
   no legacy-key migration; no all-caps; `?validate-styles` is console-only; code MIT vs content
   CC BY 4.0).
8. Wire each app's `eslint.config.js` to the `@repo/eslint-config` factory; keep per-app overrides
   minimal (ignores + side-effect allowlist).
9. Point each app's build script at `tsc --noEmit && tsdown`; keep output names for now
   (`generator.js` / `app.js`); keep `test`, `test:unit`, `test:unit:watch`, `test:e2e`,
   `test:e2e:update`, `typecheck:tests`, `typecheck:config`, `lint`, `lint:fix` scripts as-is.
10. `pnpm install`.
11. Optionally add `turbo.json` (OD2) with `build` `dependsOn: ["^build"]`, `outputs: ["dist/**"]`.

**Deliverable:** monorepo that builds both apps independently, typechecks, lints clean, and passes
both migrated test suites — **before any shared code is touched**. The suites are the gate from
here on; do not start Phase 2 with a red test.
**Verify:** from the root, `pnpm -r build` produces `apps/*/dist/web/{index.html,styles.css,*.js,fonts/}`
for each; `pnpm -r check-types` and `pnpm -r lint` are clean; `pnpm -r test` is green (unit + e2e
against the migrated baselines — each app's Playwright `webServer` still builds and serves its own
`dist/web`). Open each app's `dist/web/index.html` via the (near-term) static server and compare
against the baseline screenshots — **byte/visual parity**.

### Phase 2 — Extract shared packages

Order matters (low risk → high risk). After **each** extraction: `pnpm -r check-types && pnpm -r lint
&& pnpm -r build && pnpm -r test` — the migrated e2e suites (incl. committed visual baselines) are
the parity gate, not eyeballs. **Never re-seed baselines during extraction** (`test:e2e:update` is
for deliberate, reviewed changes only); a red visual test here is a regression, full stop.

1. `@repo/theme` → replace both `theme.ts`. Unify the storage key (D8).
2. `@repo/fonts` → replace `fonts.ts` + `fonts.generated.ts` + `fonts/`; update `tsdown` `copy`
   to source from the package; update `loadStyleFonts` call sites to pass the key list.
3. `@repo/styles` → move primitive types + registry helper + contrast/validate utilities. Update
   each app's `styles/index.ts` and `styles/validate.ts` to consume them. Leave style **data** files
   in place.
4. `@repo/ui` → move `dom`, `ui`, `history`, `settings`, `gesture`, and the generic parts of
   `exportDialog.ts`; unify settings keys (D8). Pyramid has no `exportDialog.ts`/`history.ts`/
   `settings.ts` of the same name — reconcile by adopting the shift implementation where it is
   strictly more general, otherwise extract the true common subset.
5. `@repo/svg` → extract primitives one at a time from the two `render.ts` files (6.5).

As each package lands, give it the same treatment as the apps: `@repo/eslint-config` wrapper,
tsconfig coverage for every file it owns, and colocated vitest tests for its contracts (6.9). Move
the unit tests that covered the _extracted_ logic out of the apps' `tests/unit/` into the package,
and update the app's `REQUIREMENTS.md` traceability rows in the same commit — REQ ids themselves
never change.

**Deliverable:** near-zero duplicated source for theme/fonts/style-contract/render-primitives/chrome
utilities, with every package linted under the same strict config and covered by its own tests.
**Verify:** no `apps/*/src` file imports a path that still exists only as a copy; a repo-wide grep
for each moved symbol shows it is defined once. `pnpm -r test` green; visual baselines unchanged
(not re-seeded).

### Phase 3 — Unify serving (one website)

1. Add `site/index.html` (self-contained landing; links `/test-pyramid/` and `/shift-left-right/`).
2. Add `scripts/assemble-site.mjs`: copy each app's `dist/web/` → `dist/<name>/`, copy
   `site/index.html` → `dist/index.html`.
3. Add `scripts/serve.mjs`: serve `dist/` on one port (adapt the existing `serve-web.mjs`
   content-types + immutable `fonts/` caching). Update each app's `playwright.config.ts`
   `webServer.command` to build the app and serve it through the new script — e2e must keep passing
   through every later phase.
4. Add header navigation to each app's `index.html` linking to the sibling and the landing page
   (mirrors the shift builder's existing GitHub link pattern).
5. Standardize output JS name to `app.js` in both apps; update `index.html` `<script src>`.
6. Rename the internal route/dir names if needed (`shift-left-right`, `test-pyramid`).

**Deliverable:** `pnpm build && pnpm serve` → one origin with a landing page and two builders at
stable paths; deep links (`#p=`/`#s=`) work in both.
**Verify:** from the landing page you can reach both builders; each builder's share links open
correctly; theme/style selection persists across navigation (D8); fonts load (and fall back if
blocked); old baseline share URLs still render.

### Phase 4 — Anti-drift guardrails + tests

Tests already exist — this phase hardens the harness around them, it does not re-derive them.

1. **Boundary lint**: add `eslint-plugin-boundaries` (or `dependency-cruiser`) to the root config
   built by `@repo/eslint-config` (D12), forbidding app→app and app→shared-runtime imports. C5
   accessibility rules as lint where feasible (no `text-transform: uppercase`).
2. **Keep the migrated suites as the contract**: the apps' `tests/unit` already cover model ops, URL
   encode/decode round-trips, style-registry id stability (`keeps the seven public style ids in a
stable order`), `validate` output, and geometry; `tests/e2e` already covers boot/theme/style/
   toolbar/inline-editing/export/accessibility/visual on Chromium + Firefox. Do not rewrite these
   into a generic shared suite (6.9).
3. **Style-id snapshot**: already enforced per app (step 2). Confirm renaming an id still fails CI
   (C4).
4. **Site-level e2e** (new, small): landing page links resolve; deep links (`#p=`/`#s=`) open the
   right builder from the assembled `dist/`; theme/style persist across the two builders (D8).
   Reuse the per-app Playwright config idioms (DPR pin, `reuseContext`, shuffled order).
5. **D8 storage-key change**: the keys are asserted in app code, in e2e `localStorage` seeding, and
   named in `tests/REQUIREMENTS.md` (e.g. `test-pyramid-theme`). Update all three in one commit per
   app; the REQUIREMENTS text and traceability rows move with the code.
6. `scripts/verify-dist.mjs`: enforce C1 (5.2).
7. **CI** (GitHub Actions): `pnpm install --frozen-lockfile`, `pnpm -r check-types`, `pnpm -r lint`,
   `pnpm -r test` (unit + e2e — run Playwright **headless** in CI; the pyramid config is headed
   locally by choice, not requirement), `pnpm build`, `node scripts/verify-dist.mjs`. Install
   browsers (`playwright install --with-deps`). Prefer `windows-latest` for e2e parity with the
   owner's machine (the Firefox prefs in the configs are Windows-tuned); `ubuntu-latest` is
   acceptable if runners must be cheaper.
8. **Version hygiene**: pnpm catalog for third-party deps (created in Phase 1); identical versions
   across packages. **Single TypeScript version: `^6.0.3` (D11)** — do not bump to TS 7 while
   `typescript-eslint` advertises `>=4.8.4 <6.1.0`, and keep the version aligned with the editor's
   bundled TS.

**Deliverable:** a red build if either builder drifts structurally, renames a style id, grows extra
output files, or breaks any REQ encoded in its migrated suite.
**Verify:** deliberately introduce a violation (e.g. add a chunk, rename an id, add an app→app
import) and confirm CI fails; revert.

### Phase 5 — Optional: unify the style contract, add a builder adapter, Turborepo/Changesets

Only if it reduces real duplication without changing rendering:

- Introduce a generic `BaseStyle<TCanvas, TStroke, TLayout, TRoles, TShapes>` in `@repo/styles`
  and specialize per builder. Prove parity with screenshot diffs.
- Extract per-style factories parameterized by canvas/layout (e.g. `makeToonStyle({ canvas, layout })`)
  where the two versions are semantically the same style.
- Add a `Builder<TModel>` adapter interface (id, model, render, editor, presets, urlCodec, export)
  and a `pnpm create builder` scaffold so a third builder is a fill-in-the-blanks exercise. The
  scaffold ships the full pattern from day one (D14/D15): `tests/{unit,e2e}` harness, a
  `tests/REQUIREMENTS.md` written **before** the tests (expected-red tests are fine), the
  `@repo/eslint-config` wrapper, and an `agent_memory/` topic file.
- Add Changesets for versioning; consider an `.github/CODEOWNERS` if more than one person works here.

**Verify:** a new throwaway builder scaffolded from the template builds to 3 files and passes
`verify-dist`.

### Phase 6 — Cutover

1. Decide deploy target + base path (OD3/OD4); verify relative asset URLs work at that base.
2. Deploy `dist/` to the host.
3. If old URLs were public, add redirects (OD4).
4. Archive (do not delete) the two source repos; point their READMEs at the monorepo.
5. Update the new repo's `README.md` (quick start, structure, constraints) and keep this `PLAN.md`
   as a historical record (mark it done).

**Verify:** production smoke test of landing + both builders + share links + exports (PNG/SVG,
light/dark, transparent).

### Phase 7 - Cleanup

- Remove all comments that reference the migration.
- Remove all comments that reference the old setup.
- Delete the `PLAN.md` file after confirming all steps are complete.

---

## 8. Verification summary

| Gate              | Command (pnpm)                                                          | Pass condition                                                                                                |
| ----------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Typecheck         | `pnpm -r check-types` (+ `typecheck:tests`, `typecheck:config` per app) | exit 0                                                                                                        |
| Lint + boundaries | `pnpm -r lint`                                                          | exit 0 — strict type-aware config; presets as published; no `eslint-disable` without a reviewed justification |
| Tests             | `pnpm -r test`                                                          | unit (vitest) + e2e (Playwright chromium+firefox) all pass; visual baselines unmodified                       |
| Build             | `pnpm build`                                                            | `dist/` assembled                                                                                             |
| Output contract   | `node scripts/verify-dist.mjs`                                          | exactly 3 files + `fonts/` per builder                                                                        |
| Visual parity     | `pnpm -r test` (`visual.spec.ts` vs committed `__screenshots__`)        | within `maxDiffPixels: 150`; `.baseline/screenshots` as secondary reference                                   |
| Runtime smoke     | `pnpm serve`, open both builders                                        | render, edit, share, export all work                                                                          |

---

## 9. Risks & gotchas

1. **`render.ts` extraction is the hard part.** It mixes primitives and domain drawing. Extract
   primitives one at a time with screenshot diffs; abandon an extraction if parity breaks.
2. **`@repo/svg` import from a tsdown config / JIT resolution.** Validate early (Phase 1) that
   tsdown can load a workspace package; else use a relative `tools/tsdown.base.ts`.
3. **Chrome font-fetch semantics.** Only inject the active style's `@font-face` rules at boot;
   injecting all faces makes Chrome download all 19.
4. **CSS `@import` inlining** must leave `dist/web/styles.css` free of `@import`. Verify.
5. **URL codec asymmetry.** Pyramid is sync, shift is async (DEFLATE). Do not "unify" the codec;
   share only base64url/stream primitives. Keep each app's `#p=` format and version handling.
6. **PowerShell `serve` CWD.** `serve-web.mjs` resolves the served dir relative to CWD; the new
   `serve.mjs` should resolve `dist/` relative to the script (`import.meta.dirname`), not CWD.
7. **Line-ending / indentation drift** across the two repos (CRLF vs LF, 2 vs 4 spaces). Add a
   `.gitattributes` (`* text=auto eol=lf`) and pick one Prettier config; run a one-shot format
   commit in Phase 1 so later diffs are meaningful.
8. **Storage-key change loses users' saved theme/style** (D8). Acceptable for a personal site, but
   document it; or add a one-time migration read from the old keys.
9. **Node version.** tsdown wants Node ≥ 22.18. Pin via `engines` + CI setup.
10. **Visibility.** Contrast style and barTosz intentionally violate the 3:1 fill rule in places —
    see `agent_memory/builder-facts.md`. Do **not** "fix" those; the validation warnings are known.
11. **Deploy base path.** Relative font/asset URLs must survive subpath hosting; don't hardcode `/`.
12. **Playwright on Windows is flaky by physics.** The migrated configs encode the mitigations:
    small worker pools (Firefox crashes its renderer under contention), `reuseContext: true`
    (context teardown stalls), DPR pinned to 1 (a 125 %/150 % monitor shifts every diff), Firefox
    cannot grant `clipboard-read` (spy it instead). Preserve them verbatim; headless in CI.
13. **`projectService` silently skips files outside every tsconfig.** In the monorepo each package
    must have a tsconfig that includes its own `src/` (and a `tsconfig.node.json` equivalent for
    its `*.config.ts`), or strict type-checked lint quietly stops checking it. Spot-check per
    package: add a deliberate type error in a scratch file, confirm `pnpm -r lint` flags it, revert.
14. **TS version drift breaks lint/editor parity.** Keep one TS (`^6.0.3`, catalog). After any
    dependency or config change, run `ESLint: Restart ESLint Server` — typescript-eslint caches the
    TS program inside the long-running extension server and a file touch does not clear it. No TS 7
    while `typescript-eslint` caps at `<6.1.0`.
15. **Test generalisation is the trap the owner warned about.** Do not build a cross-app e2e suite,
    shared fixtures, or a shared `helpers.ts` package (6.9). Share the shape, keep the content
    per-app. The pyramid's canvas stub in particular must not leak into shift's unit config — it
    would mask a future accidental DOM dependency there.
16. **D8 key rename touches tests and REQUIREMENTS text, not just code** (Phase 4.5). A missed key
    shows up as a red `theme-style.spec.ts` — that is the correct outcome; fix the code, not the
    assertion.

---

## 10. Coding conventions & guardrails for the implementing agent

- **Never rename a shipped style id.** They live in URLs + localStorage (C4).
- **No all-caps; no `text-transform: uppercase`; tracking ≤ 0.01em; no justified text; no
  acid/neon-yellow accents; Klein-blue accent** (`#002fa7` light / `#6c8cff` dark). Owner is
  dyslexic; these are requirements, not preferences.
- **Keep the candid "written with AI" header comment** style used in `index.ts` files.
- **Simplest direct implementation.** Prefer adding a case to an existing extension point over new
  architecture (C7). The shift `PLAN.md` and the pyramid `agent_memory/builder-facts.md` both
  document cases where over-engineering was rejected — read them.
- **Zero runtime npm deps** in shipped bundles (C6).
- **TypeScript 6 (`^6.0.3`) only** (D11) — one catalog version, kept aligned with the editor's
  bundled TS; no TS 7 until `typescript-eslint` supports it.
- **Lint philosophy (D12):** strict presets as published. Conform the code; do not disable or
  configure around a rule. `eslint-disable` requires a reviewed comment justifying it.
- **`agent_memory/` is living documentation (D14):** when you learn a durable fact, add it to the
  right topic file and list new files in the index. Found defects go to `ISSUES.md` and are
  **fixed in a separate reviewed change, never inline**; delete `ISSUES.md` when its last entry is
  gone. The deliberate-exceptions list in the index is binding — do not "fix" those.
- **`tests/REQUIREMENTS.md` discipline (D15):** REQ ids are stable forever; retiring one deletes
  its entry and its tests in the same commit; the traceability matrix is updated in the same commit
  as any test rename; expected-red tests state the current actual value and the owning REQ.
- Follow the target repo's Prettier style (4 spaces, single quotes, `printWidth: 100`,
  `trailingComma: es5`, `proseWrap: always`); keep `.editorconfig` semantics (LF, final newline).
- TypeScript baseline: `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`,
  `noUnusedLocals/Parameters`, `moduleResolution: bundler`, `lib: [ESNext, DOM, DOM.Iterable]`,
  `types: []`, `noEmit: true`. Browser code must not use Node APIs.
- When unsure about a domain behavior, **read the source repo**, not this doc. Cite file paths.


---

## 11. Appendix A — file → target mapping

| Source file(s)                                                                                                                                             | Destination                                                              | Notes                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `src/theme.ts` (both)                                                                                                                                      | `packages/theme/src/theme.ts`                                            | parameterize storage key                                              |
| `src/fonts.ts`, `src/fonts.generated.ts`, `src/fonts/*.woff2` (both)                                                                                       | `packages/fonts/src/…`                                                   | decouple from style types; move build script                          |
| `src/styles/types.ts` (both)                                                                                                                               | `packages/styles/src/core/types.ts`                                      | keep only shared primitives                                           |
| `src/styles/{classic,draftsman,contrast,de-stijl,toon,unicorn,bartosz}.ts`                                                                                 | stays in each app                                                        | domain data; import primitives                                        |
| `src/styles/index.ts` (both)                                                                                                                               | `packages/styles/src/core/registry.ts` + thin per-app wrapper            | generic registry helper                                               |
| `src/styles/validate.ts` (both)                                                                                                                            | `packages/styles/src/core/{contrast,validate}.ts` + thin per-app wrapper | parameterized checks                                                  |
| `src/dom.ts`, `ui.ts`, `history.ts`, `settings.ts`, `gesture.ts`, `exportDialog.ts` (shift)                                                                | `packages/ui/src/…`                                                      | reconcile with pyramid equivalents                                    |
| `render.ts` primitives (`svgEl`, `serializeSvg`, `textWidth`, `wrapText`, jitter, patterns, labels)                                                        | `packages/svg/src/…`                                                     | domain composition stays per app                                      |
| `tsdown.config.ts` (both)                                                                                                                                  | `packages/build-config/src/tsdown.ts` factory                            | CSS inline + HTML/CSS minify                                          |
| `scripts/build-font.mjs`                                                                                                                                   | `packages/fonts/scripts/build-font.mjs`                                  | identical(`norm`) today                                               |
| `scripts/serve-web.mjs`                                                                                                                                    | `scripts/serve.mjs`                                                      | serve assembled `dist/`                                               |
| `src/index.html`, `src/styles.css`, `src/index.ts`, `src/model.ts`, `src/render.ts`, `src/editor.ts`, `src/export.ts`, `src/presets.ts`, `src/urlState.ts` | stays in each app                                                        | domain-specific                                                       |
| `tsconfig.json` (both)                                                                                                                                     | `tsconfig.base.json` + `packages/typescript-config`                      | identical today                                                       |
| `tsconfig.node.json` (pyramid)                                                                                                                             | per app + per package owning `*.config.ts`                               | closes shift's un-type-checked-config gap (D12)                       |
| `eslint.config.js` (both)                                                                                                                                  | `packages/eslint-config` factory + thin per-package wrappers             | pyramid variant is the template (D12)                                 |
| `vitest.config.ts`, `playwright.config.ts` (both)                                                                                                          | stay per app                                                             | copied shape, per-app content (6.9)                                   |
| `tests/**` incl. `REQUIREMENTS.md` + `__screenshots__/` (both)                                                                                             | stay per app                                                             | migrated verbatim; only D8 keys + paths updated (D13/D15)             |
| `agent_memory/*` (pyramid)                                                                                                                                 | root `agent_memory/`                                                     | split shared vs pyramid-only; fold shift `PLAN.md` decisions in (D14) |

## 12. Appendix B — glossary

- **Builder / model** — one self-contained editor app (test pyramid or shift-left-right graph).
- **3-file rule (C1)** — the per-builder output is exactly `index.html`, `styles.css`, `app.js`
  (fonts excepted).
- **JIT / internal package** — a workspace package whose `exports` point at `./src/*.ts`; the
  consuming app's bundler compiles it (no build step, no cache).
- **Chrome** — app UI (header, buttons, dialogs, CSS variables); not model data, not drawn into
  exports.
- **Style** — a visual language (classic, toon, …); chrome, not data; ids are public API.
- **Wire format** — the compact JSON shape encoded into the URL hash (`#p=`); versioned.
- **Baseline** — `.baseline/` captures from the source repos (manual reference), and since
  2026-10-22 the committed `tests/e2e/__screenshots__/` visual baselines, which are the primary gate.
- **REQ id** — a stable requirement number in a suite's `tests/REQUIREMENTS.md`; never renumbered,
  never reused.
- **Two tiers** — component tests (vitest, `node` env) for internal contracts; GUI tests
  (Playwright) for user-facing requirements. Never test the same behaviour in both tiers.
- **`agent_memory/`** — the repo's durable-facts folder: an index carrying the standing rules plus
  topic files; the first thing an agent reads and the last thing it updates.
