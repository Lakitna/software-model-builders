# Build & tooling

Index and rules: `model-builders.md`. Site-wide.

- **`pnpm build`** = `tsc --noEmit && tsdown` per app, then `scripts/assemble-site.mjs`. tsdown does
  not typecheck, hence the explicit `tsc`.
- **`@repo/build-config` `defineWebBuild({ outName })`** owns the pipeline: ESM, browser, esnext,
  minify, copy `index.html` + `styles.css` + the shared fonts, and a `build:done` hook that minifies
  the copied HTML/CSS. The bundle keeps its descriptive name (`model-test-pyramid.js` /
  `model-shift-left-right.js`) — `src/index.html` must use that name.
- **tsconfig:** `moduleResolution: bundler`, `lib: [ESNext, DOM, DOM.Iterable]`, `types: []` (src
  uses no Node APIs), strict + `verbatimModuleSyntax` + `erasableSyntaxOnly` +
  `noUnusedLocals/Parameters` + `skipLibCheck`, `include: ["src"]`.
- **TS 6.0.3** is deliberate: it matches the editor's bundled compiler, and TS 7 is blocked while
  `typescript-eslint` advertises `>=4.8.4 <6.1.0`. TS 6 widened `HTMLElement.hidden` to
  `boolean | "until-found"`, hence `Boolean(el.hidden)` at the menu toggles.
- **Root `*.config.ts` are their own Node project:** `tsconfig.node.json` adds `types: ["node"]`,
  `composite`, and a throwaway declaration output under `node_modules/.cache/tsconfig-node`;
  `tsconfig.json` references it so the editor stops guessing an inferred project.
- **Lint** (`eslint .`) is one strict, type-aware factory per package: `@eslint/js` + unicorn +
  tseslint strict/stylistic, presets as published. Keep the IDE and CLI on the same TypeScript
  version; if the Problems panel disagrees with the CLI, run `ESLint: Restart ESLint Server`.
- **`pnpm start`** = `tsdown -w`. **`pnpm serve:web`** serves one app's `dist/web` on 8080 through
  `scripts/serve.mjs`; **`pnpm serve`** serves the assembled site. Both resolve their root argument
  relative to the CWD.
- **`pnpm --filter @repo/fonts build:fonts`** copies the latin woff2 faces from `@fontsource` into
  `packages/fonts/src/fonts/` under content-hashed names and rewrites `src/fonts.generated.ts` —
  commit both. 19 faces, ~310 KB.
