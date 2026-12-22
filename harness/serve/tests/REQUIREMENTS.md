# Requirements — harness-serve

The `@repo/harness-serve` entry: the zero-dependency static server. The assembled-site behaviour is
pinned from `tests/site` and `verify:dist` and owned by the `tools/site-build` ledger
(`RISK-tool-site-build-01`), and the 404 behaviour by the root ledger (`RISK-45`); this file owns
the server CLI's own contract.

### REQ-harness-serve-01 — `serve` reads its arguments as the documented root and port

- `parseServeArguments` reads a lone numeric argument as the port, the first of two arguments as the
  root and the last as the port, and defaults to `dist` on 8080 with no arguments.

### REQ-harness-serve-02 — The serve scripts pass the documented arguments

- The root `serve` script runs the built server with no arguments, and each app's `serve:web` passes
  `dist/web 8080`, so the built server serves the root the script promises.
