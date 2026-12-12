# Risks — tool-build (`@repo/tool-build`)

The build CLI's serve argument parser and the scripts that hand it arguments. The assembled-site and
404 rows live in the root ledger (`RISK-40`, `RISK-45`) because their proofs are `tests/site` and
`verify:dist`; this file owns the build CLI's own contract, whose one risk is low. The tool has had
no unit tier since 2026-12-10, when test-removal ticket `tool-build-remove-th-86a3d9b9c4` deleted
the seven serve cases (`ARCHITECTURE.md` §2); `pnpm -r test` skips this package, so nothing here can
be `tested`.

Medium+ totals: 0 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                 | Tier | Kind  | Status   |
| -------------------- | ---- | ----- | -------- |
| `RISK-tool-build-03` | low  | model | low_risk |

### RISK-tool-build-03 — The serve CLI reads its arguments as the wrong root or port

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | The serve CLI reads its arguments as the wrong root or port: a lone numeric argument is taken as a directory, the empty argument list does not resolve to `dist` on 8080, or the two-argument form swaps the root and port. A developer running `pnpm serve` or an app's `serve:web` then serves the wrong folder on the wrong port; every gate passes the root and port explicitly, so only a hand-run reaches the bare shapes. |
| Impact       | 2 (Minor): a script serves a different folder or port; a manual run or a script fix recovers.                                                                                                                                                                                                                                                                                                                                    |
| Likelihood   | 2 (Unlikely): one predicate decides the shape; the branches are hand-reached, not gate-reached.                                                                                                                                                                                                                                                                                                                                  |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-tool-build-01`, `REQ-tool-build-02`                                                                                                                                                                                                                                                                                                                                                                                         |
| Red if       | A lone numeric argument resolves as a directory, the empty argument list does not resolve to `dist` on 8080, or the two-argument form reads the root and port from the wrong positions.                                                                                                                                                                                                                                          |
| Mutation     | Read a lone numeric argument as the root instead of the port in `parseServeArguments` (`tools/build/src/serve.ts`).                                                                                                                                                                                                                                                                                                              |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                                                                                                         |

**Tests**
