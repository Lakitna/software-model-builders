# Build & tooling

Index and rules: `model-builders.md`. Site-wide.

- **`pnpm build`** = `tsc --noEmit && tsdown` per app, then `scripts/assemble-site.mjs`. tsdown does
  not typecheck, hence the explicit `tsc`.
- **`@repo/build-config`'s `defineWebBuild({ outName, chromeStyles, shell })`** owns the pipeline:
  ESM, browser, esnext, minify, copy `styles.css` plus the app's dev-only font copy, and a
  `build:done` hook that concatenates the shared chrome sheet, renders the app shell
  (`packages/ui/src/app-shell.html` + the app's `shell.values`) into `dist/web/index.html`, then
  minifies both. The bundle keeps its descriptive name (`model-test-pyramid.js` /
  `model-shift-left-right.js`) — that name is the `BUNDLE` value in the app's `tsdown.config.ts`,
  which is the only place the page's words and ids are written. An app with no shared shell would
  fall back to copying its own `src/index.html`; `renderShell` throws on a `{{TOKEN}}` left unfilled
  rather than shipping it.
- **tsconfig:** `moduleResolution: bundler`, `lib: [ESNext, DOM, DOM.Iterable]`, `types: []` (src
  uses no Node APIs), strict + `verbatimModuleSyntax` + `erasableSyntaxOnly` +
  `noUnusedLocals/Parameters` + `skipLibCheck`, `include: ["src"]`.
- **TS 6.0.3 is deliberate:** it matches the editor's bundled compiler, and TS 7 is blocked while
  `typescript-eslint` advertises `<6.1.0`. TS 6 widened `HTMLElement.hidden` to
  `boolean | "until-found"`, hence `Boolean(el.hidden)` at the menu toggles.
- **Root `*.config.ts` are their own Node project:** `tsconfig.node.json` adds `types: ["node"]`,
  `composite` and a throwaway declaration output under `node_modules/.cache/tsconfig-node`;
  `tsconfig.json` references it so the editor stops guessing an inferred project.
- **Lint** (`eslint .`) is one strict, type-aware factory per package
  (`strictConfig({ rootDir, tsconfigNode })`). It enables **rulesets only** — `@eslint/js` **all**,
  unicorn recommended, typescript-eslint **all** — and never configures an individual rule: the only
  per-rule entries are plain `'off'` switches with a one-line reason, for defaults that fight this
  domain (`no-magic-numbers`, `sort-keys`, `id-length`, `func-style`, `no-undefined`, `no-ternary`,
  the `max-*` ceilings, `no-bitwise`, `no-continue`, `sort-imports`, the tseslint `explicit-*`
  family, `prefer-readonly-parameter-types`, …). `complexity` (20) and the typed
  `@typescript-eslint/max-params` (5) are **on** with zero findings; core `max-params` is off so the
  typed rule owns that limit. `@typescript-eslint/no-unsafe-type-assertion` is **on** — the parsers
  narrow `unknown` through exported guards — with only two inline exemptions (the DOM placeholder in
  `packages/builder/tests`, and the native `prototype.click` read in the graph download spy, where
  the rewrite changed Playwright's behaviour), each with its reason. Keep the IDE and the CLI on the
  same TypeScript version.
- **`pnpm dev`** = `tsdown -w` (root `pnpm dev` runs it in both apps). **`pnpm serve:web`** serves
  one app's `dist/web` on 8080 through `scripts/serve.mjs`; **`pnpm serve`** serves the assembled
  site. Both resolve their root argument relative to the CWD.
- **`pnpm --filter @repo/fonts build:fonts`** copies the latin woff2 faces from `@fontsource` into
  `packages/fonts/src/fonts/` under content-hashed names and rewrites `src/fonts.generated.ts` —
  commit both. 19 faces, ~310 KB.
- **Formatting is a gate.** `prettier` + `.prettierrc` (`tabWidth: 4`, `printWidth: 100`,
  `proseWrap: always`, a `*.json` override at `tabWidth: 2`); `pnpm format` writes, `format:check`
  is part of `verify`. Prettier and `unicorn/number-literal-case` disagree about hex case, so the
  two affected lines carry a justified `eslint-disable` — do not disable the rule globally.
  `.prettierrc` has the OS "hidden" attribute, so it is listed in `.prettierignore`; `.vscode/` is
  ignored for the same "not ours to own" reason (Peacock rewrites `settings.json` on activation).
- **Dead code is a gate.** `pnpm deadcode` = `knip` with `knip.jsonc`. Two suppressions are
  legitimate: `@fontsource/*` is resolved by path arithmetic in
  `packages/fonts/scripts/build-font.mjs`, and the root-only catalog entries are invisible to knip
  because the root package is not one of the workspace globs.
- **Script naming:** the bare name runs the whole category, `:sub` selects a slice —
  `lint`/`lint:fix`, `typecheck` (`:src` + `:config` + `:tests`), `test` (`:unit` + `:e2e`) /
  `test:unit:watch` / `test:e2e:update`, `build`/`build:fonts`, `dev`, `serve`/`serve:web`,
  `format`/`format:check`, `verify`/`verify:dist`. No script is named after only one of its parts.
- **`pnpm verify`** is the whole gate in order: `format:check` → `typecheck` → `lint` → `deadcode` →
  `verify:requirements` → `boundaries` → `build` → `verify:dist`. `pnpm test` is separate (unit +
  e2e
    - site).
- **Windows tooling traps:** `Get-Content | Measure-Object -Line` **undercounts** — trust
  `(await readFile(f,'utf8')).split('\n').length`. PowerShell redirects (`cmd > file`) write
  **UTF-16**; read git output through `execFileSync(…, { encoding: 'utf8' })`. `String.replace` with
  a string replaces only the **first** match — use `replaceAll`. A scratch `.mjs` left inside the
  repo is linted by `pnpm lint`, so delete it in the same command that runs it.
- **Moving code between files:** capture the block to a file first and move it verbatim; re-typing
  it from memory produced a real behaviour change once. Imports must use paths relative to the _new_
  location **and** exclude names the module declares itself — verify with `tsc`, not by eye.
