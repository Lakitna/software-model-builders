# Risks — tool-build (`@repo/tool-build`)

The build CLI's serve argument parser and the scripts that hand it arguments. The assembled-site and
404 rows live in the root ledger (`RISK-40`, `RISK-45`) because their proofs are `tests/site` and
`verify:dist`; this file owns the build tool's unit tier, which is thin by design.

Medium+ totals: 0 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                 | Tier | Kind  | Status |
| -------------------- | ---- | ----- | ------ |
| `RISK-tool-build-01` | low  | model | tested |
| `RISK-tool-build-02` | low  | model | tested |
| `RISK-tool-build-03` | low  | model | tested |

### RISK-tool-build-01 — `serve` reads its arguments as the wrong root or port

| Field        | Value                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                       |
| Failure      | `parseServeArguments` reads a lone numeric argument as a directory instead of the port, or the two-argument form as the wrong root/port, so `pnpm serve` and an app's `serve:web` start the wrong folder on the wrong port. |
| Impact       | 2 (Minor): a script serves a different folder or port; a manual run or a script fix recovers, and the GUI suite that boots from the server fails loudly.                                                                    |
| Likelihood   | 2 (Unlikely): one predicate decides the shape, pinned by three cases.                                                                                                                                                       |
| Tier         | low                                                                                                                                                                                                                         |
| Requirements | `REQ-tool-build-01`                                                                                                                                                                                                         |
| Red if       | A lone numeric argument resolves as a directory, the empty argument list does not resolve to `dist` on 8080, or the two-argument form reads the root and port from the wrong positions.                                     |
| Mutation     | Read a lone numeric argument as the root instead of the port in `parseServeArguments` (`tools/build/src/serve.ts`); the lone-number case reds.                                                                              |
| Verified     | read, 2026-12-09                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                      |

**Tests**

- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "reads a lone numeric argument as the
  port, not a directory"
- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "reads the first of two arguments as the
  root and the last as the port"
- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "defaults to dist on 8080"

### RISK-tool-build-02 — A serve script stops passing the documented arguments

| Field        | Value                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                   |
| Failure      | The root `serve` script or an app's `serve:web` changes the root or port it hands the built server, so a gate run serves a folder or port the suite does not expect without any test noticing the seam. |
| Impact       | 2 (Minor): a script serves a different folder or port; a manual run or a script fix recovers, and a browser suite that boots from the server fails loudly.                                              |
| Likelihood   | 2 (Unlikely): the script strings are static and pinned for the three shipped apps.                                                                                                                      |
| Tier         | low                                                                                                                                                                                                     |
| Requirements | `REQ-tool-build-02`                                                                                                                                                                                     |
| Red if       | The root `serve` script is not `node tools/build/dist/serve.js` with no arguments, or an app's `serve:web` does not pass `dist/web 8080`.                                                               |
| Mutation     | Change one app's `serve:web` to a different root or port in `apps/<app>/package.json`; its pinned case reds.                                                                                            |
| Verified     | read, 2026-12-09                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                  |

**Tests**

- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "runs the built server with no arguments
  from the repo root"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "serves shift-left-right dist/web on 8080"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "serves test-automation-mindsets dist/web
  on 8080"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "serves test-pyramid dist/web on 8080"

### RISK-tool-build-03 — The serve CLI reads its arguments as the wrong root or port

| Field        | Value                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | `parseServeArguments` in `tools/build/src/serve.ts` reads a lone numeric argument as a directory instead of the port, or the two-argument form as the wrong root/port, so `pnpm serve` and an app's `serve:web` start the wrong folder on the wrong port; every gate passes both arguments or none, so no browser suite reaches the lone-number branch. |
| Impact       | 2 (Minor): a script serves a different folder or port; a manual run or a script fix recovers.                                                                                                                                                                                                                                                           |
| Likelihood   | 2 (Unlikely): one predicate decides the shape, pinned by three cases.                                                                                                                                                                                                                                                                                   |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-tool-build-01`, `REQ-tool-build-02`                                                                                                                                                                                                                                                                                                                |
| Red if       | A lone numeric argument resolves as a directory, the empty argument list does not resolve to `dist` on 8080, or the two-argument form reads the root and port from the wrong positions.                                                                                                                                                                 |
| Mutation     | Read a lone numeric argument as the root instead of the port in `parseServeArguments` (the lone-number case reds).                                                                                                                                                                                                                                      |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "RISK-tool-build-03 serve CLI
  arguments > reads a lone numeric argument as the port, not a directory"
- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "RISK-tool-build-03 serve CLI
  arguments > reads the first of two arguments as the root and the last as the port"
- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "RISK-tool-build-03 serve CLI
  arguments > defaults to dist on 8080"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "RISK-tool-build-03 the serve scripts pass
  the documented arguments > runs the built server with no arguments from the repo root"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "RISK-tool-build-03 the serve scripts pass
  the documented arguments > serves shift-left-right dist/web on 8080"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "RISK-tool-build-03 the serve scripts pass
  the documented arguments > serves test-automation-mindsets dist/web on 8080"
- unit — `tools/build/tests/unit/serve-scripts.test.ts` - "RISK-tool-build-03 the serve scripts pass
  the documented arguments > serves test-pyramid dist/web on 8080"
