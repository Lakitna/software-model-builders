# model-builders — agent memory

This is the monorepo index (D14), seeded at Phase 1 (2026-10-22) from the test-pyramid repo's
`builder-facts.md` index. It carries the two standing rules and the deliberate-exceptions list
**verbatim** — they bind the whole site now, both apps and every package. Details live in the topic
files next to it.

Current state: **Phase 1 complete** — `apps/test-pyramid` and `apps/shift-left-right` are verbatim
migrations of `C:\code\test-pyramid-builder` (master `e44511d`) and
`C:\code\shift-left-right-builder` (main `4bccceb`); shared packages exist but hold no shared code
yet. `PLAN.md` at the repo root is the implementation plan; sections 4 (audit) and 7 (phases) stay
authoritative for what comes next.

## Topic files

| File                    | Covers                                                                    | Scope                                |
| ----------------------- | ------------------------------------------------------------------------- | ------------------------------------ |
| `monorepo.md`           | workspace layout, pnpm catalog, root scripts, package wiring              | site-wide                            |
| `build.md`              | npm scripts, tsdown, tsconfig/TS version, lint, serve, font build         | site-wide pipeline (pyramid wording) |
| `tests.md`              | unit/e2e tiers, helpers, Playwright config, gotchas                       | site-wide shape, pyramid detail      |
| `licensing.md`          | dual licence (code MIT, content CC BY 4.0), fonts                         | site-wide                            |
| `design-constraints.md` | owner preferences (dyslexia, accents, simplest impl)                      | site-wide                            |
| `fonts.md`              | hashed woff2 pipeline, lazy injection, export data URIs                   | both apps (identical copies today)   |
| `styles.md`             | the 7 style ids and their palettes                                        | **pyramid-only**                     |
| `model-and-shapes.md`   | `layers`/`widths`, URL state, presets, shapes                             | **pyramid-only**                     |
| `rendering.md`          | fills/patterns/gradients, two-pass paths, jitter, text                    | **pyramid-only**                     |
| `layout-and-export.md`  | layout rules, export dialogs, PNG/SVG pipeline                            | **pyramid-only**                     |
| `chrome-ui.md`          | chrome CSS vars, canvas sizing, drag performance                          | **pyramid-only**                     |
| `shift-left-right.md`   | graph model, snap-to-phase editing, DEFLATE wire format, presets, history | **shift-only**                       |

## Working rule: commits belong to the owner

**Never run `git commit` (or any commit-producing command) in this repository.** When a phase or
change is complete and verified, report the state and **ask the owner to commit**; the owner commits
(and pushes). This overrides PLAN.md's "each phase ends in a Verify gate, commit" convention.

## Working rule: defects are not fixed inline

**When you find a bug, report it and carry on with the task at hand; fix it in a separate, reviewed
change.** Always record the defect in `ISSUES.md` at the repo root — append to it when it exists,
create it when it does not. When asked to fix a defect, remove its entry as part of that fix; when
the last entry is gone, delete the file. That file is temporary and will be deleted later, so
nothing may depend on it (no test, script, build step or doc reads it; losing it must break
nothing). A test that pins an expected-red defect states the observed value and the owning `REQ` so
the fix can flip it green.

## Deliberate exceptions (not bugs — do not "fix")

- **Classic exports carry no embedded fonts.** Classic uses the OS stack (`typography.fonts: []`),
  so its SVG legitimately has no `@font-face` block.
- **No legacy URL or `localStorage` migration.** Unknown keys and old payload versions fall back to
  the default style/pyramid by design.
- **User-visible text is never upper-cased** (`text-transform: none`, tracking ≤ 0.2px) — the owner
  has dyslexia. A test asserts it; do not "improve" it with letter-spacing.
- **`?validate-styles` writes only to the console.** It is a developer affordance, not a UI feature.
- **The footer states CC BY 4.0 while the code is MIT.** Dual licensing: code MIT, pyramid content
  CC BY 4.0. See `licensing.md`; do not rewrite the footer or drop the CC marks.

## Phase 6 notes (cutover prep, 2026-10-24)

- Target `https://tools.lakitna.nl`, served at the **domain root**. The artifact has no
  root-absolute URLs (checked in `dist/`), so any base works; `pnpm verify-dist` keeps it that way.
- **Deploy is manual and owner-run.** Notes live in `README.md` → "Deploying". The only host
  requirements are (a) builders must be served with the trailing slash — the pages use relative
  asset URLs, and the slashless form 404s on the dev server too — and (b) `fonts/*.woff2`
  immutable, everything else revalidated (bundle names are stable across deploys). No nginx config
  and no deploy directory ship with the repo: both were removed at the owner's request (KISS).
- **Old URLs are handled in the old repositories, not here.** Static hosting cannot redirect
  server-side, so each old repo has to keep serving its own forwarding page (and keep Pages
  enabled). Nothing about that belongs in this repo.
- Both builders' "View source" links now point at `github.com/Lakitna/Model-Builders` (they pointed
  at the repos being archived). No test pins the href — only the accessible name.
- `site/404.html` joined the artifact (`dist/404.html`); `serve.mjs` serves it for unknown paths so
  the dev server matches production, `verify-build.mjs` requires it, and two site tests cover it
  plus same-origin/subpath asset loading.
- Detail worth keeping: the builder footers **hotlink** the CC licence icons from
  `mirrors.creativecommons.org` (self-hosting would break the 3-file contract unless inlined as
  `data:` URIs). That is a third-party request per page view and a CSP consideration.
- Phase 7 (delete `PLAN.md`, strip migration comments) waits until the deploy is confirmed live.

## Phase 5 notes (optional unification, 2026-10-24)

- **Shared style contract:** `BaseStyle<TCanvas, TStroke, TLayout, TRoles>` in `@repo/styles` (with
  `BaseTypography<TRoles>`). Each app's `PyramidStyle`/`GraphStyle` is
  `BaseStyle<…> & {domain extras}` — `layers`/`curves`, `legendRule`/`legendLeaders`,
  `curveStrokeWidth`/`pointRadius`. `sparkles` moved into the base. The plan's 5th type parameter
  (`TShapes`) was dropped deliberately: the shape-source field is domain vocabulary (`layers` vs
  `curves`) and renaming it would churn every style file for no shared meaning.
- **Recipes:** `RECIPES`/`StyleRecipe` in `@repo/styles` holds the fills/jitter/label/frame half of
  six styles (everything except `classic`, whose label treatment genuinely diverged: boxed chip vs
  plain halo). 12 style files now spread `...RECIPES.<id>`; net −230 lines. Parity proven the hard
  way — both visual suites passed against **untouched** baselines (28/28 pyramid, 60/60 shift).
- **Font helpers simplified:** `fontSpec(role, fallback)` / `fontStack(role, fallback)` instead of a
  whole typography object. Reason: generic inference through `Record<R, FontRole>` fails for
  interface-declared role maps (no implicit index signature), and switching the maps to type aliases
  collided with `consistent-type-definitions`.
- **`@repo/builder`:** the `Builder<TModel>` adapter contract (id, title, model ops, url codec,
  render) + pass-through `defineBuilder`. The scaffolded app boots from its descriptor; the two
  shipped builders can adopt it later without touching their boot paths (documented follow-up).
- **Scaffold:** `pnpm create builder <name>` → `scripts/create-builder.mjs` + `.tmpl` templates
  (templates stay `.tmpl` so no tooling half-lints them). Generates a complete app (19 files),
  inserts a landing card at the `<!-- builders:end -->` marker, writes `agent_memory/<name>.md`, and
  auto-picks a free e2e port. `assemble-site.mjs` + `verify-build.mjs` discover apps under `apps/`
  and `dist/` instead of hardcoding them.
- **Proven:** a throwaway `demo-check` builder passed `check-types`, `lint`, `typecheck:tests`,
  `typecheck:config`, 8 unit + 4 e2e tests, and `verify-dist` with three builders installed. It was
  then removed; `git status` has no residue (no landing card, no lockfile entry).
- **Changesets:** `@changesets/cli` (catalog) + `.changeset/config.json` (`privatePackages.version`,
  no tagging) + `pnpm changeset` / `pnpm version-packages`. CODEOWNERS skipped — single maintainer.
- Not done, deliberately: per-style _factories_ parameterized by canvas/layout. The canvases and
  role maps are wholly different per builder; only the recipe half is genuinely shared, and that is
  now extracted.

## Phase 4 notes (anti-drift guardrails + site tests, 2026-10-22)

- Boundary guardrail: dependency-cruiser (catalog `^18.7.0`, root devDep) +
  `.dependency-cruiser.cjs`, run as `pnpm boundaries` inside `pnpm verify` and CI. Rules: no
  app→app, no package→app, no deep imports into packages (one entry = `exports["."]`), no cycles, no
  path into node_modules. Deliberately proven red: a resolvable sibling import fails with
  `no-app-to-app`.
- Output-contract guardrail: `scripts/verify-build.mjs` (the plan's `verify-dist`; renamed because
  `unicorn/name-replacements` rejects `dist` in identifiers) checks the landing page, the exact
  3-files-plus-fonts-per-builder shape, equal font counts, self-contained bundles (no `@repo/`
  specifier), relative asset URLs, and the C5 no-`text-transform: uppercase` rule. C5's “where
  feasible as lint” is therefore enforced at the build level (no CSS linter in the stack).
- Site e2e: root `playwright.config.ts` + `tests/site/` on port 8090; its `webServer` runs
  `pnpm build` (assembling `dist/`) first. `pnpm test` now ends with `pnpm test:site`.
- Root tooling project: root `tsconfig.json` (node-tooling) covers `playwright.config.ts` +
  `tests/site`; root devDeps gained `@playwright/test`, `@repo/typescript-config`, `@types/node`,
  `typescript`. `pnpm check-types` = `pnpm -r check-types && tsc -p tsconfig.json`.
- Style-id drift stays covered by the apps' existing suites (proven red by renaming `toon`'s id:
  three registry tests fail). No new snapshot tooling was needed (plan step 3 = confirm only).
- CI: `.github/workflows/ci.yml`, `windows-latest` (matches the owner's machine; the headed pyramid
  default and Firefox prefs are Windows-tuned — `CI=true` forces headless), running install
  `--frozen-lockfile`, check-types, lint, boundaries, build, verify-dist, `playwright install`, then
  `pnpm test`.
- Deliberately NOT done: rewriting the migrated suites (plan step 2), and any D8 work (completed in
  Phase 2 — code, e2e seeds and REQUIREMENTS moved together).

## Phase 3 notes (one website, 2026-10-22)

- `pnpm build` = per-app bundles + `scripts/assemble-site.mjs` →
  `dist/{index.html,test-pyramid/,shift-left-right/}`; `pnpm serve` serves `dist/` on 8080. Root
  `dist/` is gitignored; the per-app `serve-web.mjs` scripts are gone (e2e webServers call
  `scripts/serve.mjs dist/web <port>`).
- Both apps carry a `nav.app-nav` strip above the header ("All builders" + sibling), styled with the
  app's own tokens; site-relative (`../`), so it 404s when an app is served standalone — fine, no
  test clicks it. The nav grew the chrome by ~32px, which moved shift's fluid canvas capture by 1px;
  rather than reseeding, the shift visual spec hides `.app-nav` before screenshots (baselines
  unchanged — see `tests.md` and the ISSUE for durable options).
- The landing page (`site/index.html`) is self-contained: inline CSS, system fonts, light/dark via
  `prefers-color-scheme`, two cards. No JS.
- Verified end-to-end on the assembled site: landing → both builders, cold deep link
  (`/test-pyramid/#p=<payload>` renders the payload's title), theme and style persist across the
  navigation through the D8 keys (`model-builders:theme`, `model-builders:style`).
- Bundle names stay `model-test-pyramid.js` / `model-shift-left-right.js` (owner decision; the
  plan's `app.js` step is superseded).

## Phase 2 notes (shared-package extraction, 2026-10-22)

- **D8 complete:** all four storage keys are site-wide — `model-builders:theme`,
  `model-builders:style`, `model-builders:png-export`, `model-builders:svg-export`. No migration
  from the old per-app keys (deliberate exception). Code, e2e `STORAGE_KEYS` helpers and the pyramid
  `REQUIREMENTS.md` key mentions were updated in the same step as each extraction.
- **Intentionally NOT shared:** each app's `hashNumbers` (the repos' seed hashing diverged pre-merge
  — multiply-XOR vs XOR-multiply — and jitter is tuned to it); the label renderers and
  `hintPlaceholder` (domain data hooks); the pyramid's export-dialog wiring (its markup has no
  legend input and reserves preview height — adopting `createExportDialog` is a separate review);
  shift's `dom.ts` badge builders (they re-export the shared element builders and keep the
  palette-shaped badges).
- **Naming:** `svgEl`/`textEl` became `svgElement`/`textElement` — `unicorn/name-replacements`
  forbids the plan's abbreviations; the apps' local names matched the full words anyway.
- **`serializeSvg`:** shift's defensive version won — the pyramid's exported SVGs now carry
  `<style type="text/css">` and set width/height only for a valid viewBox (always true in practice).
- Post-inline bundle sizes: pyramid ~68.2 kB, shift ~82.5 kB; zero bare `@repo/*` imports ship.

## Phase 1 notes (what changed vs the source repos, so later diffs are honest)

- Apps renamed to `@repo/app-test-pyramid` / `@repo/app-shift-left-right`; `build` is
  `tsc --noEmit && tsdown` everywhere (pyramid's bare `tsc` unified with shift's); a `check-types`
  script was added per app/package so root `pnpm -r check-types` works.
- Shift bumped TypeScript 5.8.3 → catalog `^6.0.3` (D11); its new `tsconfig.node.json` +
  `typecheck:config` close the un-type-checked-configs gap (D12).
- **Bundle names set by the owner at Phase 1 (2026-10-22):** `model-test-pyramid.js` /
  `model-shift-left-right.js`, overriding PLAN.md step 9 ("keep `generator.js` / `app.js` for now").
  Each app's `src/index.html` `<script src>` was updated to match — the two always change together.
  Phase 3's planned standardization to `app.js` is superseded by this decision.
- Storage keys unchanged (D8 unification is Phase 4, with tests + REQUIREMENTS text in one commit).
- App `test` scripts still say `npm run …` verbatim; they work under pnpm and are not drift.
- `.prettierrc`/`.editorconfig` copied from pyramid (the repos had converged already — the plan's
  2-vs-4-space drift note was stale); `.gitattributes` added (`* text=auto eol=lf`, risk 7).
- TODO(owner) open items live in `README.md` (OD2 turbo skipped, OD3 URL/deploy, OD4 redirects, OD5
  MIT).
