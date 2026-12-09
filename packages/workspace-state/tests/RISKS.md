# Risks — workspace-state (`workspace-state`)

The shared git and working-tree primitives: the exact git reads, the coarse tree fingerprint, the
per-path digest map and its drift, and file mtime. A wrong value here is a gate record that proves
nothing or an audit that reads a drifted record as clean.

Medium+ totals: 1 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                          | Tier | Kind           | Status |
| ----------------------------- | ---- | -------------- | ------ |
| `RISK-pkg-workspace-state-01` | high | test-integrity | tested |

### RISK-pkg-workspace-state-01 — The moved primitives change behaviour on the way out of the gate

| Field        | Value                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                             |
| Failure      | The move out of `tools/gate/src` drops or alters one of the six exports, the 12-character sha256 digest, the `null` absence for a tracked path missing on disk, the POSIX path keys, or the throw on a failed git call, so the package and the skill's committed artifact disagree and a gate record or an audit compares the wrong bytes. |
| Impact       | 4 (Major): the record is the review's only evidence; a digest that changes width or algorithm, or a reader that swallows a failed git call, certifies a tree it never read until a clean re-run recovers.                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the move is a copy; the trigger is an edit that "tidies" the primitive, not an ordinary import.                                                                                                                                                                                                                              |
| Tier         | high                                                                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                                                                                                                                               |
| Red if       | The moved suite stays green while one of the six exports stops honouring its digest, `null` or throw semantics.                                                                                                                                                                                                                            |
| Mutation     | Make `treePathDrift()` return `[]` in `packages/workspace-state/src/tree-state.ts`; the drift cases red.                                                                                                                                                                                                                                   |
| Verified     | probe (moved vitest suite, `treePathDrift` returns `[]`, red), 2026-12-08                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                                                                     |
