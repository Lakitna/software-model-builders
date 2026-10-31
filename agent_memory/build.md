# Build & tooling

Index and rules: `model-builders.md`. Site-wide.

- **`pnpm build`** = `tsc --noEmit && tsdown` per app, then `scripts/assemble-site.mjs`. tsdown does
  not typecheck, hence the explicit `tsc`.
- **`@repo/build-config`'s `defineWebBuild({ outName, chromeStyles, shell })`** owns the pipeline:
  ESM, browser, esnext, minify, copy `styles.css` plus the app's dev-only font copy, and a
  `build:done` hook that concatenates the shared chrome sheet, renders the app shell
  (`packages/ui/src/app-shell.html` + the app's `shell.values`) into `dist/web/index.html`, then
  minifies both. The bundle keeps its descriptive name (`model-test-pyramid.js` /
  `model-shift-left-right.js`) — that name is `BUNDLE` in the app's `tsdown.config.ts`, the only
  place the page's words and ids are written. `renderShell` throws on a `{{TOKEN}}` left unfilled.
- **tsconfig:** `moduleResolution: bundler`, `lib: [ESNext, DOM, DOM.Iterable]`, `types: []`,
  strict + `verbatimModuleSyntax` + `erasableSyntaxOnly` + `noUnusedLocals/Parameters` +
  `skipLibCheck`, `include: ["src"]`. Root `*.config.ts` are their own Node project
  (`tsconfig.node.json`: `types: ["node"]`, `composite`, declaration output under
  `node_modules/.cache/tsconfig-node`).
- **TS 6.0.3 is deliberate** — the compiler the editor bundles; TS 7 is blocked while
  `typescript-eslint` advertises `<6.1.0`. TS 6 widened `HTMLElement.hidden` to
  `boolean | "until-found"`, hence `Boolean(el.hidden)` at the menu toggles.
- **Lint** (`eslint .`) is one strict, type-aware factory per package
  (`strictConfig({ rootDir, tsconfigNode })`). It enables **rulesets only** — `@eslint/js` all,
  unicorn recommended, typescript-eslint all — and a rule appears only as a plain `'off'` with a
  one-line reason, for defaults that fight this domain (magic numbers, `sort-keys`, `id-length`,
  `func-style`, `no-undefined`, `no-ternary`, the `max-*` ceilings, …; the list and each reason live
  in the config). `complexity` (20) and the typed `@typescript-eslint/max-params` (5) are **on**
  with zero findings, core `max-params` off so the typed rule owns the limit, and
  `@typescript-eslint/no-unsafe-type-assertion` is **on** with two inline exemptions — the DOM
  placeholder in `packages/builder/tests` and the native `prototype.click` read in the graph
  download spy; both rewrites changed behaviour. Keep the IDE and the CLI on one TypeScript version.
- **Script naming:** the bare name runs the whole category, `:sub` selects a slice —
  `lint`/`lint:fix`, `typecheck` (`:src` + `:config` + `:tests`), `test` (`:unit` + `:e2e`) /
  `test:unit:watch` / `test:e2e:update`, `build`/`build:fonts`, `dev`, `serve`/`serve:web`,
  `format`/`format:check`, `verify`/`verify:dist`. No script is named after only one of its parts.
- **Formatting is a gate.** `prettier` + `.prettierrc` (`tabWidth: 4`, `printWidth: 100`,
  `proseWrap: always`, a `*.json` override at 2); `format:check` is part of `verify`. Prettier
  lowercases hex while `unicorn/number-literal-case` demands upper case, so the two affected lines
  carry a justified `eslint-disable` — never disable the rule globally. `.prettierrc` (OS "hidden"
  attribute) and `.vscode/` (Peacock rewrites `settings.json`) are in `.prettierignore`; do not
  remove either entry.
- **Dead code and dead CSS are gates.** `pnpm deadcode` = `knip`, with two legitimate suppressions:
  `@fontsource/*` is resolved by path arithmetic in `packages/fonts/scripts/build-font.mjs`, and
  root-only catalog entries are invisible because the root package is not a workspace glob. **knip
  never sees CSS.** `pnpm deadcss` = `scripts/audit-css.mjs`, in `verify` and CI: one PurgeCSS call
  over all three sheets against the **union** of both apps' sources (no per-app matrix).
  `scripts/audit-css-declarations.json` holds **one** `declared` list — never a safelist plus an
  accepted list — keyed by exact `file` + `selector` (a substring match could hide a dead rule) with
  a `reason` per entry, and an entry that stops being unused **fails**. Traps that once went
  silently green: PurgeCSS treats `\` as an escape in a glob (absolute Windows paths matched nothing
  → "clean"), and an absolute **content** glob hung the run — so content comes from `fs.globSync` as
  an explicit list, paths are forward-slashed, and a short result list throws.
- **`pnpm verify`** is the whole gate in order: `format:check` → `typecheck` → `lint` → `deadcode` →
  `deadcss` → `verify:requirements` → `boundaries` → `build` → `verify:dist`. `pnpm test` is
  separate (unit + e2e + site). `.github/workflows/ci.yml` repeats the chain by hand rather than
  calling `verify` (each step keeps its own log), so **a new step belongs in both files**.
- **Test configs cannot live in `@repo/build-config`** (tsdown's config loader imports that package
  and breaks if the graph pulls `vitest/config`), and the `@repo/test-config` entry must be ONE
  self-contained file — vitest and Playwright load it with plain Node ESM, which cannot resolve an
  extensionless relative import, and subpath exports are unavailable under the one-entry-point rule.
- **`pnpm dev`** = `tsdown -w` (root `pnpm dev` runs it in both apps); watch covers `src/` only, so
  a `chrome.css` or shell edit needs a restart. **`pnpm serve:web`** serves one app's `dist/web` on
  8080; **`pnpm serve`** serves the assembled site. Both resolve their root argument relative to the
  CWD — and `pnpm --filter <app> build` does NOT refresh the assembled `dist/<app>/`.
- **Windows tooling traps:** `Get-Content | Measure-Object -Line` **undercounts** — trust
  `(await readFile(f,'utf8')).split('\n').length`. PowerShell redirects (`cmd > file`) write
  **UTF-16**, so read git output through `execFileSync(…, { encoding: 'utf8' })`; `String.replace`
  with a string replaces only the **first** match (use `replaceAll`); and a scratch `.mjs` left in
  the repo is linted, so delete it in the same command that runs it.
- **Moving code between files:** capture the block to a file and move it verbatim. Imports must use
  paths relative to the _new_ location **and** exclude names the module declares itself — verify
  with `tsc`, not by eye.
