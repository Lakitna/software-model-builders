# Requirements — tool-build

The `@repo/tool-build` entries: `serve`, `assemble-site`, `verify-build` and `audit-css`. The
assembled-site and 404 behaviour is pinned from `tests/site` and `verify:dist` and owned by the root
ledger (`RISK-40`, `RISK-45`); this file owns the build CLI's own unit contract.

### REQ-tool-build-01 — `serve` reads its arguments as the documented root and port

- `parseServeArguments` reads a lone numeric argument as the port, the first of two arguments as the
  root and the last as the port, and defaults to `dist` on 8080 with no arguments.

### REQ-tool-build-02 — The serve scripts pass the documented arguments

- The root `serve` script runs the built server with no arguments, and each app's `serve:web` passes
  `dist/web 8080`, so the built server serves the root the script promises.
