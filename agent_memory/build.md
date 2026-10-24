# Repo & build

Part of the builder memory set — index and working rules in `model-builders.md`. Inherited from the
`test-pyramid-builder` repo at Phase 1 (2026-10-22); see the index table for what is site-wide vs
app-specific.

- `npm run build` = `tsc && tsdown` (migrated rollup→tsdown 2026-10-08; `tsc` alone = typecheck
  since tsconfig has `noEmit: true`). `tsdown.config.ts`: entry `{ generator: 'src/index.ts' }` →
  `dist/web/generator.js` (ESM, `platform: browser`, `target: esnext`, `minify: true` via Oxc,
  `clean` default-on replaces rollup-plugin-delete), native `copy` option replaces
  rollup-plugin-copy (index.html, styles.css, `fonts/*.woff2` → `dist/web/fonts`; copied files are
  watched in watch mode). rollup-plugin-cleanup dropped (no console.\* in src, minify strips
  comments). HTML/CSS minification (clean-css styles.css, html-minifier-terser index.html) runs in
  the config's `hooks: { 'build:done' }` — fires after the bundle is written AND after copy, in
  build and watch mode (verified: raw CSS re-copied on rebuild gets re-minified). Needs
  @types/clean-css + @types/html-minifier-terser devDeps (neither ships types; config file is TS).
  Bundle has ZERO runtime npm deps.
- tsdown does NOT typecheck (unlike @rollup/plugin-typescript) — hence `tsc &&` in build. tsconfig
  modernized 2026-10-08: browser app — `moduleResolution: bundler`,
  `lib: [ESNext, DOM, DOM.Iterable]`, `types: []` (src uses NO Node APIs), strict +
  `verbatimModuleSyntax` + `erasableSyntaxOnly` + `noUnusedLocals/Parameters` + `skipLibCheck`,
  `include: ["src"]` (tsdown.config.ts is outside it, loaded by tsdown itself). Enabling
  noUnusedLocals caught dead `truncate()` in editor.ts (removed). tsdown warns Node 22.14 is
  deprecated (wants ≥22.18).
- TypeScript is 6.0.3 (2026-10-21), deliberately the version VS Code bundles: the editor's language
  service and the CLI then agree. TS 7 is NOT an option while `typescript-eslint` advertises
  `>=4.8.4 <6.1.0`. TS 6 widened `HTMLElement.hidden` to `boolean | "until-found"`, which is why the
  menu toggles pass `Boolean(el.hidden)` into `setStyleMenuOpen/ShareMenuOpen`.
- The root `*.config.ts` files are their own Node project: `tsconfig.node.json` (extends the root
  config, adds `types: ["node"]`, `composite` + throwaway `emitDeclarationOnly` output under
  `node_modules/.cache/tsconfig-node`). `tsconfig.json` references it so the editor assigns those
  files there instead of an inferred project — without that, Playwright's `process` is unresolved in
  the IDE while `npm run build` stays green. No editor setting is involved: `typescript.tsdk` and
  `typescript.enablePromptUseWorkspaceTsdk` are deprecated in current VS Code, so do not add them —
  the matching 6.0.3 install is what keeps the language service and the CLI in step.
- Lint parity: `npm run lint` (`eslint .`) type-checks `src/**`, `tests/**` and the root
  `*.config.ts` (the configs via an explicit `parserOptions.project`, because `projectService` does
  not discover sibling `tsconfig.*.json`). Keep the IDE and CLI on the same TypeScript version, or
  the Problems panel will show diagnostics the linter never produces. When that happens after a
  dependency or config change, run `ESLint: Restart ESLint Server` — `typescript-eslint` caches the
  TypeScript program inside the long-running extension server, and a file touch does not clear it.
- `npm start` = `tsdown -w`. `pnpm serve:web` serves this app's `dist/web` on 8080 through the
  shared root server (`node ../../scripts/serve.mjs dist/web 8080`; zero deps; `fonts/` served
  `font/woff2` + immutable, everything else no-store). Root `pnpm serve` serves the assembled site.
- Root tooling (Phase 4): `pnpm boundaries` = dependency-cruiser over `apps/ packages/`;
  `pnpm verify-dist` = `scripts/verify-build.mjs` (the plan's name is unusable — `unicorn` wants
  `distribution` in identifiers); `pnpm test:site` = root Playwright on port 8090.
- `pnpm build:fonts` = `packages/fonts/scripts/build-font.mjs` (Phase 2 moved it): copies latin
  woff2 from @fontsource devDeps into `packages/fonts/src/fonts/` under content-hashed names
  (sha256[:10] embedded) and rewrites `src/fonts.generated.ts`. COMMIT BOTH. 19 faces ~310KB.
- Gotcha (PowerShell): the shared server resolves its `rootDir` argument relative to CWD — the app
  scripts pass `dist/web`, so run them from the app directory (or `pnpm serve` from the repo root).
