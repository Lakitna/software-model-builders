# Risks — tool-build (`@repo/tool-build`)

The build CLI's serve argument parser and the scripts that hand it arguments. The assembled-site and
404 rows live in the root ledger (`RISK-40`, `RISK-45`) because their proofs are `tests/site` and
`verify:dist`; this file owns the build tool's unit tier, which is thin by design.

Medium+ totals: 0 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                 | Tier | Kind  | Status   |
| -------------------- | ---- | ----- | -------- |
| `RISK-tool-build-03` | low  | model | low_risk |

### RISK-tool-build-03 — The serve CLI reads its arguments as the wrong root or port

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                               |
| Failure      | The serve CLI reads its arguments as the wrong root or port: a lone numeric argument is taken as a directory, the empty argument list does not resolve to `dist` on 8080, or the two-argument form swaps the root and port. A developer running `pnpm serve` or an app's `serve:web` then serves the wrong folder on the wrong port; every gate passes the root and port, so only a hand-run reaches the bare port. |
| Impact       | 2 (Minor): a script serves a different folder or port; a manual run or a script fix recovers.                                                                                                                                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): one predicate decides the shape; the branches are hand-reached, not gate-reached.                                                                                                                                                                                                                                                                                                                     |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-tool-build-01`, `REQ-tool-build-02`                                                                                                                                                                                                                                                                                                                                                                            |
| Red if       | A lone numeric argument resolves as a directory, the empty argument list does not resolve to `dist` on 8080, or the two-argument form reads the root and port from the wrong positions.                                                                                                                                                                                                                             |
| Mutation     | Read a lone numeric argument as the root instead of the port in `parseServeArguments` (the lone-number case reds).                                                                                                                                                                                                                                                                                                  |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                    |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "RISK-tool-build-03 serve CLI
  arguments > reads a lone numeric argument as the port, not a directory" → remove
- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "RISK-tool-build-03 serve CLI
  arguments > reads the first of two arguments as the root and the last as the port" → remove
- unit — `tools/build/tests/unit/serve-arguments.test.ts` — "RISK-tool-build-03 serve CLI
  arguments > defaults to dist on 8080" → remove
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "RISK-tool-build-03 the serve scripts pass
  the documented arguments > runs the built server with no arguments from the repo root" → remove
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "RISK-tool-build-03 the serve scripts pass
  the documented arguments > serves shift-left-right dist/web on 8080" → remove
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "RISK-tool-build-03 the serve scripts pass
  the documented arguments > serves test-automation-mindsets dist/web on 8080" → remove
- unit — `tools/build/tests/unit/serve-scripts.test.ts` — "RISK-tool-build-03 the serve scripts pass
  the documented arguments > serves test-pyramid dist/web on 8080" → remove
