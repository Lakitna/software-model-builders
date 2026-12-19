# Requirements — pkg-tscfg

### REQ-pkg-tscfg-01 — `base.json` is the strict default

- Strict mode on, `noUnusedLocals` on, `verbatimModuleSyntax` on, no emit: type checking only.
- TypeScript is the workspace's own catalog version (7.1.x); select the workspace compiler in the
  editor so the editor and the gate agree.

### REQ-pkg-tscfg-02 — `browser-app.json` makes Node a type error in browser code

- Adds the DOM libs and sets `types: []`: reaching for a Node global from `src/` must fail to
  compile, not fail in a browser at runtime.
- A member that genuinely needs Node types (a build script, a test config) opts back in through its
  own `tsconfig.node.json`.

### REQ-pkg-tscfg-03 — `node-tooling.json` is for scripts and test configs

- Adds `@types/node`, and nothing else: tooling gets Node, code does not.

### REQ-pkg-tscfg-04 — builder apps extend the preset, they do not copy it

- Every `apps/*/tsconfig.json` extends `@repo/typescript-config/browser-app.json` and declares no
  `compilerOptions` of its own; each app's `tests/tsconfig.json` extends the same preset and opts
  back into `types: ["node"]`.
- Proven by `tests/unit/app-tsconfig.test.ts`: a new app cannot re-inline the strict block, so
  strictness cannot silently drift between builders.
- The same contract covers the rest of the workspace: every `packages/*/tsconfig.json` extends one
  of the two presets and declares no `compilerOptions` of its own, except `e2e-support`'s deliberate
  `types: ["node"]`, and every `packages/*/tests/tsconfig.json` extends `../tsconfig.json` and
  declares only that opt-in. Proven by the same file's `package tsconfigs` cases, so a member cannot
  add `"strict": false` and keep the gate green.
- The private `tools/` tier is covered too: every `tools/<name>/tsconfig.json` extends
  `@repo/typescript-config/node-tooling.json` and declares no `compilerOptions` of its own, and
  every tool `tests/tsconfig.json` extends `../tsconfig.json` and declares only `types: ["node"]`.
  Proven by the same file's `tool tsconfigs` cases, so a new tool cannot extend the browser preset
  or re-declare an option and keep the gate green.

### REQ-pkg-tscfg-05 — every builder registers the shared shell suite

- `@repo/e2e-support` exports `describeShellFrame({ gotoApp })`; each app's
  `tests/e2e/shell.spec.ts` is one call to it plus its own risk citation whose `Requirements` row
  names `REQ-07`. `tests/unit/app-e2e-shell.test.ts` fails if an app is missing the registration, so
  app #4 cannot ship without the shared shell check.

### REQ-pkg-tscfg-06 — an app's identity is declared once

- Each app has a `src/app-meta.ts` of plain constants (`id`, `title`, `pageTitle`, `canvasId`,
  `canvasLabel`, `toolbarId`, `toolbarLabel`, `fileBase`), loadable by `tsdown.config.ts` in Node.
  The build, the entry, the builder descriptor and the exporter all derive from it, and
  `tests/unit/app-meta.test.ts` asserts `id === fileBase === directory name` and that the canvas
  selector in `styles.css` names the same `canvasId`.

### REQ-pkg-tscfg-07 — the scaffold follows the current app pattern

- `tools/scaffold/template-builder` emits the shared tsconfig chain, the `describeShellFrame` suite,
  `src/app-meta.ts`, a `createBuilderEntry` boot, the shared canvas vocabulary,
  `assembleStyle`/`defineStyleRegistry`, and the `@repo/ui` canvas-pointer kit wired into its inline
  paint-only editor (imported from the barrel with an empty candidate list) — and no per-app
  export-panels wrapper.
- `tests/unit/app-template.test.ts` reads the templates directly and pins the kit wiring from
  comment-stripped source, so the next standardisation pass cannot leave the scaffold behind again.
