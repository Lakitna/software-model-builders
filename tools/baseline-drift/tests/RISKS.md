# Risks — baseline-drift (`tools/baseline-drift`)

The product baseline-drift check CLI: `verify:baselines` reds a moved visual baseline unless the
exact reseed signal is set.

Medium+ totals: 1 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                          | Tier | Kind           | Status |
| ----------------------------- | ---- | -------------- | ------ |
| `RISK-tool-baseline-drift-01` | high | test-integrity | tested |

### RISK-tool-baseline-drift-01 — The baseline-drift check reads a failed state as clean

| Field        | Value                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                       |
| Failure      | `evaluateBaselineDrift` returns exit 0 for a moved baseline, ignores the reseed signal so an intentional reseed can never land, or treats any value other than `GATE_BASELINE_RESEED=1` as a reseed.                                 |
| Impact       | 4 (Major): a moved baseline becomes the new approved picture while the gate reports green; a re-capture recovers, but only if someone notices.                                                                                       |
| Likelihood   | 2 (Unlikely): the check is small and pinned; a regression takes an edit to the reseed branch or the moved-path decision.                                                                                                             |
| Tier         | high                                                                                                                                                                                                                                 |
| Requirements | `REQ-tool-baseline-drift-01`                                                                                                                                                                                                         |
| Red if       | A moved baseline exits 0 without `GATE_BASELINE_RESEED=1`, an intentional reseed with the exact flag exits 1, a different reseed value is accepted, or a status with no moved path fails.                                            |
| Mutation     | Return `exitCode: 0` unconditionally from `evaluateBaselineDrift` (`tools/baseline-drift/src/verify-baseline-drift.ts`), require an exact value that is never read so the reseed case reds, or treat any value as the reseed signal. |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                               |

**Tests**

- unit — `tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` — "passes when no baseline
  moved"
- unit — `tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` — "reds when a baseline
  moved"
- unit — `tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` — "passes a moved baseline
  under GATE_BASELINE_RESEED=1"
- unit — `tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` — "does not treat another
  value as the reseed signal"
