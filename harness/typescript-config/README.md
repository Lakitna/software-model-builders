# @repo/harness-typescript-config

The shared `compilerOptions` bases. Each app and package points its `tsconfig.json` at one of these
and adds only its own `include`, `lib` and `types`.

**Exports.** `base.json` (strict, `noUnusedLocals`, `verbatimModuleSyntax`, no emit),
`browser-app.json` (adds the DOM libs and `types: []` — an app bundle uses no Node API) and
`node-tooling.json` (adds `@types/node` for scripts and test configs).

**Invariants.** `types: []` in browser code is deliberate: reaching for a Node global in `src/` must
be a type error, not a runtime surprise in the browser. Tooling configs opt back in through their
own `tsconfig.node.json`.

**Belongs elsewhere.** Real compiler settings that only one workspace member needs.
