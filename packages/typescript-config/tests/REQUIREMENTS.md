# Requirements — pkg-tscfg

### REQ-pkg-tscfg-01 — `base.json` is the strict default

- Strict mode on, `noUnusedLocals` on, `verbatimModuleSyntax` on, no emit: type checking only.
- TypeScript is the toolchain's own version (the VS Code bundled one, per the catalog), so the
  editor and the gate agree.

### REQ-pkg-tscfg-02 — `browser-app.json` makes Node a type error in browser code

- Adds the DOM libs and sets `types: []`: reaching for a Node global from `src/` must fail to
  compile, not fail in a browser at runtime.
- A member that genuinely needs Node types (a build script, a test config) opts back in through its
  own `tsconfig.node.json`.

### REQ-pkg-tscfg-03 — `node-tooling.json` is for scripts and test configs

- Adds `@types/node`, and nothing else: tooling gets Node, code does not.
