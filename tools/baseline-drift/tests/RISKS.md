# Risks — baseline-drift (`tools/baseline-drift`)

The product baseline-drift check CLI: `verify:baselines` reds a moved visual baseline unless the
exact reseed signal is set.

Medium+ totals: 0 tested · 1 partial · 2 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                          | Tier | Kind           | Status  |
| ----------------------------- | ---- | -------------- | ------- |
| `RISK-tool-baseline-drift-01` | high | test-integrity | partial |
| `RISK-tool-baseline-drift-02` | high | test-integrity | gap     |
| `RISK-tool-baseline-drift-03` | high | test-integrity | gap     |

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
| Verified     | read, 2026-12-30                                                                                                                                                                                                                     |
| Status       | partial                                                                                                                                                                                                                              |

**Tests**

- unit — `tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` — "passes when no baseline
  moved"
- unit — `tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` — "reds when a baseline
  moved"
- unit — `tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` — "passes a moved baseline
  under GATE_BASELINE_RESEED=1"
- unit — `tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` — "does not treat another
  value as the reseed signal"

### RISK-tool-baseline-drift-02 — The baseline-drift pathspec stops reaching committed baselines

| Field        | Value                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                       |
| Failure      | `PATHSPEC` stops reaching the committed baselines, so `git status --short` prints nothing for a moved baseline and `verify:baselines` exits 0 as if none moved.                      |
| Impact       | 4 (Major): a moved baseline becomes the approved picture while the gate reports green; a re-capture/review recovers only if someone notices.                                         |
| Likelihood   | 2 (Unlikely): one constant in the tool; a pathspec edit is the reachable state.                                                                                                      |
| Tier         | high                                                                                                                                                                                 |
| Requirements | `REQ-tool-baseline-drift-01`                                                                                                                                                         |
| Red if       | The tool's pathspec matches no tracked baseline (`git ls-files` under `PATHSPEC` lists none) or does not end in `/**` and the gate reads a moved baseline as clean.                  |
| Mutation     | Drop the trailing `/**` from `PATHSPEC` at `tools/baseline-drift/src/verify-baseline-drift.ts:25` so `readStatus` passes `apps/*/tests/e2e/__screenshots__` and git matches no file. |
| Verified     | read, 2026-12-30                                                                                                                                                                     |
| Status       | gap                                                                                                                                                                                  |

**Tests**

### RISK-tool-baseline-drift-03 — The baseline-drift CLI discards its exit code

| Field        | Value                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                     |
| Failure      | `main` discards the exit code returned by `evaluateBaselineDrift`, so `verify:baselines` prints the moved baseline but exits 0 and every caller reads it as green. |
| Impact       | 4 (Major): a moved baseline is accepted as approved while the gate reports success; a re-capture/review recovers only if someone notices.                          |
| Likelihood   | 2 (Unlikely): one assignment in the entry script; a refactor of `main` or its exit path reaches it.                                                                |
| Tier         | high                                                                                                                                                               |
| Requirements | `REQ-tool-baseline-drift-01`                                                                                                                                       |
| Red if       | The CLI exits 0 for a moved baseline without `GATE_BASELINE_RESEED=1` although `evaluateBaselineDrift` returns exitCode 1.                                         |
| Mutation     | Delete the `process.exitCode = exitCode` assignment in `main` at `tools/baseline-drift/src/verify-baseline-drift.ts:65`.                                           |
| Verified     | read, 2026-12-30                                                                                                                                                   |
| Status       | gap                                                                                                                                                                |

**Tests**
