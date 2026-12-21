# Requirements — harness-tscfg

### REQ-harness-tscfg-01 — `base.json` is the strict default

- Strict mode on, `noUnusedLocals` on, `verbatimModuleSyntax` on, no emit: type checking only.
- TypeScript is the workspace's own catalog version (7.1.x); select the workspace compiler in the
  editor so the editor and the gate agree.

### REQ-harness-tscfg-02 — `browser-app.json` makes Node a type error in browser code

- Adds the DOM libs and sets `types: []`: reaching for a Node global from `src/` must fail to
  compile, not fail in a browser at runtime.
- A member that genuinely needs Node types (a build script, a test config) opts back in through its
  own `tsconfig.node.json`.

### REQ-harness-tscfg-03 — `node-tooling.json` is for scripts and test configs

- Adds `@types/node`, and nothing else: tooling gets Node, code does not.
