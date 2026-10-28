# Build & tooling

Index and rules: `model-builders.md`. Site-wide.

- **`pnpm build`** = `tsc --noEmit && tsdown` per app, then `scripts/assemble-site.mjs`. tsdown does
  not typecheck, hence the explicit `tsc`.
- **`@repo/build-config` `defineWebBuild({ outName, chromeStyles, shell })`** owns the pipeline:
  ESM, browser, esnext, minify, copy `styles.css` + the app's dev-only copy of the fonts, and a
  `build:done` hook that concatenates the shared chrome sheet, renders the shared app shell
  (`packages/ui/src/app-shell.html` + the app's `shell.values`) into `dist/web/index.html`, then
  minifies both. The bundle keeps its descriptive name (`model-test-pyramid.js` /
  `model-shift-left-right.js`) — that name is the `BUNDLE` value in the app's `tsdown.config.ts`,
  which is the only place the page's words and ids are written. An app with no shared shell (none
  today) falls back to copying its own `src/index.html`, and `renderShell` throws on a `{{TOKEN}}`
  left unfilled rather than shipping it.
- **tsconfig:** `moduleResolution: bundler`, `lib: [ESNext, DOM, DOM.Iterable]`, `types: []` (src
  uses no Node APIs), strict + `verbatimModuleSyntax` + `erasableSyntaxOnly` +
  `noUnusedLocals/Parameters` + `skipLibCheck`, `include: ["src"]`.
- **TS 6.0.3** is deliberate: it matches the editor's bundled compiler, and TS 7 is blocked while
  `typescript-eslint` advertises `>=4.8.4 <6.1.0`. TS 6 widened `HTMLElement.hidden` to
  `boolean | "until-found"`, hence `Boolean(el.hidden)` at the menu toggles.
- **Root `*.config.ts` are their own Node project:** `tsconfig.node.json` adds `types: ["node"]`,
  `composite`, and a throwaway declaration output under `node_modules/.cache/tsconfig-node`;
  `tsconfig.json` references it so the editor stops guessing an inferred project.
- **Lint** (`eslint .`) is one strict, type-aware factory per package. It enables **rulesets only**
  — `@eslint/js` **all**, `eslint-plugin-unicorn` recommended and typescript-eslint's **all** — and
  never configures an individual rule (no option objects, no hand-picked rule lists); the only
  per-rule entries are plain `'off'` switches, each with a one-line reason. Current exceptions: the
  core defaults that fight this domain (`no-magic-numbers`, `sort-keys`, `one-var`, `id-length`,
  `func-style`, `no-undefined`, `capitalized-comments`, `no-ternary`, the `max-statements` /
  `max-lines-per-function` / `max-lines` ceilings, `no-await-in-loop`, `no-bitwise`, `no-plusplus`,
  `no-continue`, `no-inline-comments`, `no-void`, `no-use-before-define`, `no-duplicate-imports`,
  `consistent-return`, `init-declarations`, `no-underscore-dangle`, `sort-imports`, and core
  `max-params` — the typed `@typescript-eslint/max-params` owns that limit instead), the tseslint
  equivalents plus `prefer-readonly-parameter-types`, `naming-convention`, `method-signature-style`,
  `member-ordering`, the `explicit-*` family, and `no-console` for `scripts/**` + `src/index.ts`.
  Climbing from `recommended` to `all` was 9 034 findings (48 rules), all fixed for real:
  `complexity` (20) and typed `max-params` (5) are **on** with zero findings, so no exception is
  left carrying tracked debt. `@typescript-eslint/no-unsafe-type-assertion` is **on** — the parsers
  narrow `unknown` through exported guards (`isRecord`, `isHexColor`, `isPatternName`,
  `isHexColorList`) instead of asserting; only two inline exemptions remain (the DOM placeholder in
  `packages/builder/tests`, and the native `prototype.click` read in the graph download spy, where
  the rewritten version changed Playwright's init-script behaviour), each with its reason. Keep the
  IDE and CLI on the same TypeScript version; if the Problems panel disagrees with the CLI, run
  `ESLint: Restart ESLint Server`.
- **`pnpm dev`** = `tsdown -w` (root `pnpm dev` runs it in both apps). **`pnpm serve:web`** serves
  one app's `dist/web` on 8080 through `scripts/serve.mjs`; **`pnpm serve`** serves the assembled
  site. Both resolve their root argument relative to the CWD.
- **`pnpm --filter @repo/fonts build:fonts`** copies the latin woff2 faces from `@fontsource` into
  `packages/fonts/src/fonts/` under content-hashed names and rewrites `src/fonts.generated.ts` —
  commit both. 19 faces, ~310 KB.
- **Formatting is a gate.** `prettier` + `.prettierrc` (`tabWidth: 4`, `printWidth: 100`,
  `proseWrap: always`, plus a `*.json` override at `tabWidth: 2` — JSON is always two-space, every
  other file type stays four); `pnpm format` writes, `pnpm format:check` is part of `pnpm verify`.
  Prettier and `unicorn/number-literal-case` disagree about hex case (unicorn wants uppercase,
  Prettier lowercases), so the two affected lines carry a justified `eslint-disable` — do not
  disable the rule globally. `.prettierrc` has the OS "hidden" attribute, so it is listed in
  `.prettierignore` rather than being rewritten by the format pass. `.vscode/` is ignored for the
  same "not ours to own" reason: extensions (Peacock) rewrite `settings.json` on activation, so
  formatting it only means the gate goes red again on the next colour change.
- **Dead code is a gate.** `pnpm deadcode` = `knip` with `knip.jsonc`, also part of `pnpm verify`. A
  red gate is worse than no gate: either delete the export or add a reason-documented suppression to
  `knip.jsonc`. Two exist and are legitimate — `@fontsource/*` is resolved by path arithmetic in
  `packages/fonts/scripts/build-font.mjs`, and the root-only catalog entries are invisible to knip
  because the root package is not one of the workspace globs.
- **Script naming:** the bare name runs the whole category for that package, `:sub` selects a slice
  — `lint`/`lint:fix`, `typecheck` (= `typecheck:src` + `typecheck:config` + `typecheck:tests`),
  `test` (= `test:unit` + `test:e2e`) / `test:unit:watch` / `test:e2e:update`,
  `build`/`build:fonts`, `dev`, `serve`/`serve:web`, `format`/`format:check`,
  `verify`/`verify:dist`. No script is named after only one of its parts (`check-types`,
  `verify-dist` and package-level `start` are gone).
- **`pnpm verify`** is the whole gate in order: `format:check` → `typecheck` → `lint` → `deadcode` →
  `boundaries` → `build` → `verify:dist`. `pnpm test` is separate (unit + e2e + site).
- **Windows tooling traps** (each cost a failed attempt during the refactor):
  `Get-Content \| Measure-Object -Line` **undercounts** — trust
  `(await readFile(f,'utf8')).split('\n').length`. PowerShell redirects (`cmd > file`) write
  **UTF-16**; read git output through `execFileSync(…, { encoding: 'utf8' })` or the text is
  garbage. `String.replace` with a string replaces only the **first** match — use `replaceAll`. A
  scratch `.mjs` file left inside the repo is linted by `pnpm lint`, so delete it in the same
  command that runs it.
- **Moving code between files:** capture the original block to a file first, then move it verbatim.
  Re-typing it from memory produced a real behaviour change once (an invented helper and a renamed
  class). Generated imports must use paths relative to the _new_ location **and** exclude names the
  module declares itself — verify with `tsc`, not by eye. Proving a slice boundary with a probe
  (`Get-Content … -Skip n -First m`) is cheaper than a wrong splice.
