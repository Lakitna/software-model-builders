# Requirements — tool-baseline-drift

### REQ-tool-baseline-drift-01 — The baseline-drift check reds a moved baseline unless the exact reseed flag

- `evaluateBaselineDrift` reds a moved baseline unless `GATE_BASELINE_RESEED=1` is the exact signal;
  a status with no moved path passes.
