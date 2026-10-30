# Requirements → test traceability

What `@repo/typescript-config` promises: the shared `compilerOptions` bases. Each member points its
`tsconfig.json` at one and adds only its own `include`, `lib` and `types`.

**Tiers.**

| Tier | Tool             | Location | Encodes                                |
| ---- | ---------------- | -------- | -------------------------------------- |
| —    | none             | —        | JSON bases with no behaviour to run.   |
| —    | `pnpm typecheck` | —        | Every member type-checks through them. |

**Why no tests here.** A `compilerOptions` object has no runtime behaviour; its contract _is_ the
type check it produces. `pnpm typecheck` runs every member plus the root config on each gate, so a
base that stopped being strict would surface as a wave of errors, not as a silent regression.

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — `base.json` is the strict default

- Strict mode on, `noUnusedLocals` on, `verbatimModuleSyntax` on, no emit: type checking only.
- TypeScript is the toolchain's own version (the VS Code bundled one, per the catalog), so the
  editor and the gate agree.

### REQ-02 — `browser-app.json` makes Node a type error in browser code

- Adds the DOM libs and sets `types: []`: reaching for a Node global from `src/` must fail to
  compile, not fail in a browser at runtime.
- A member that genuinely needs Node types (a build script, a test config) opts back in through its
  own `tsconfig.node.json`.

### REQ-03 — `node-tooling.json` is for scripts and test configs

- Adds `@types/node`, and nothing else: tooling gets Node, code does not.

## Traceability

| REQ | Proven by                                                                |
| --- | ------------------------------------------------------------------------ |
| 01  | `pnpm typecheck` (every member + the root `tsc -p tsconfig.json`)        |
| 02  | a Node global in an app's `src/` fails to compile (the `types: []` rule) |
| 03  | every `tsconfig.node.json` type-checks under it                          |
