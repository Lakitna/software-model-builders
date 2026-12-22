# Risks — css-audit (`tools/css-audit`)

The product dead-CSS audit CLI and its declaration list over the app, package and tool sources. A
wrong value here is a dead rule that ships, or a stale declaration that hides one.

Medium+ totals: 1 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                     | Tier   | Kind           | Status |
| ------------------------ | ------ | -------------- | ------ |
| `RISK-tool-css-audit-01` | medium | test-integrity | tested |

### RISK-tool-css-audit-01 — The dead-CSS audit passes an undeclared or stale selector

| Field        | Value                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                       |
| Failure      | `audit-css` stops failing an unused selector with no declaration or a declaration that is no longer unused (or reads a missing declarations file as an empty list), so dead CSS ships or the allow-list quietly stops being checked. |
| Impact       | 3 (Moderate): dead rules accumulate in the shipped sheets and the declaration list drifts from the tree; restoring the comparison and fixing the list recovers.                                                                      |
| Likelihood   | 2 (Unlikely): the comparison is one branch in `main`; an edit that drops either the undeclared or stale check reaches it.                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                               |
| Requirements | `REQ-tool-css-audit-01`                                                                                                                                                                                                              |
| Red if       | An unused selector missing from the declaration list, or a declaration whose selector is used again, exits 0 from `pnpm deadcss`.                                                                                                    |
| Mutation     | Add an unused selector rule to a shipped sheet without a declaration (or drop the `undeclared`/`stale` check in `main` of `tools/css-audit/src/audit-css.ts`), so `pnpm deadcss` must exit 1.                                        |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                               |

**Tests**

- gate — `pnpm deadcss` — "an undeclared unused selector or a stale declaration"
