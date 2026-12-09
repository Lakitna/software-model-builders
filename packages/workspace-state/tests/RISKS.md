# Risks — pkg-workspace-state (`workspace-state`)

The shared git and working-tree primitives: the exact git reads, the coarse tree fingerprint, the
per-path digest map and its drift, the changed set and file mtime. A wrong value here is a gate
record that proves nothing or an audit that reads a drifted record as clean.

The gate-side consequences live in the root ledger. `RISK-10` owns the audit's use of the per-path
drift, `RISK-11` the gate's refusal on a failed git read, `RISK-31` the fingerprints' movement and
`RISK-32` the digest the audit reads. This ledger owns the package's own contract, so a row here is
the primitive's failing proof, not a second statement of the gate's.

Medium+ totals: 8 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                          | Tier   | Kind           | Status   |
| ----------------------------- | ------ | -------------- | -------- |
| `RISK-pkg-workspace-state-01` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-02` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-03` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-04` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-05` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-06` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-07` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-08` | medium | test-integrity | tested   |
| `RISK-pkg-workspace-state-09` | low    | test-integrity | low_risk |

### RISK-pkg-workspace-state-01 — The per-path drift comparison reports no path for a changed or vanished file

| Field        | Value                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                  |
| Failure      | A stored map names a path whose working-tree bytes changed, or a path the checkout no longer has, and the drift comparison returns no path for it, so an audit reads a drifted record as clean. |
| Impact       | 4 (Major): the record is the review's only evidence; a clean read admits a ticket whose bytes the gate did not prove, and only a clean re-run recovers.                                         |
| Likelihood   | 2 (Unlikely): the comparison is one filter and pinned today; the trigger is an edit that returns early or drops the filter, not an ordinary import.                                             |
| Tier         | high                                                                                                                                                                                            |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                    |
| Red if       | A stored map names a path whose bytes changed or that is missing from the checkout, and `treePathDrift` returns an empty list.                                                                  |
| Mutation     | Make `treePathDrift()` return `[]` in `packages/workspace-state/src/tree-state.ts`.                                                                                                             |
| Verified     | probe (moved vitest suite, `treePathDrift` returns `[]`, red), 2026-12-08                                                                                                                       |
| Status       | tested                                                                                                                                                                                          |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "names a tracked path whose
  content drifted after the map was stored"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "names a path the map stores but
  the checkout no longer has"

### RISK-pkg-workspace-state-02 — A digest leaves the package at the wrong algorithm or width

| Field        | Value                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                     |
| Failure      | A per-path digest is not sha256 of the working-tree bytes truncated to 12 lowercase hex characters, so a record written by the gate and a digest recomputed by the audit disagree. |
| Impact       | 4 (Major): every path in a record reads as drifted, a ticket cannot close on its own gate's record, and a clean re-run does not help while the two sides disagree.                 |
| Likelihood   | 2 (Unlikely): the width and algorithm are one call today; a change is a deliberate edit to the digest helper.                                                                      |
| Tier         | high                                                                                                                                                                               |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                       |
| Red if       | `treePaths()` yields a digest that is not the first 12 lowercase hex characters of the path's sha256.                                                                              |
| Mutation     | Change `digestBytes` in `packages/workspace-state/src/tree-state.ts` to `.slice(0, 10)`.                                                                                           |
| Verified     | read, 2026-12-09                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                             |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "stores sha256 of the
  working-tree bytes as 12 lowercase hex characters"

### RISK-pkg-workspace-state-03 — A tracked path missing on disk is recorded as a digest

| Field        | Value                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                        |
| Failure      | A tracked path that is absent or unreadable on disk is recorded as a digest instead of `null`, so a deletion is no longer a state the audit can compare and a later empty file can read as unchanged. |
| Impact       | 4 (Major): the record certifies bytes that are not on disk; a deletion or an unreadable file is hidden in the map, and only a fresh gate run with the file restored recovers.                         |
| Likelihood   | 2 (Unlikely): the catch branch is one line and pinned today; a change is a deliberate edit to the digest helper's error path.                                                                         |
| Tier         | high                                                                                                                                                                                                  |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                          |
| Red if       | `treePaths()` records a digest, or throws, for a tracked path that is absent from the checkout instead of `null`.                                                                                     |
| Mutation     | Make `fileDigest`'s catch return `digestBytes('')` instead of `null` in `packages/workspace-state/src/tree-state.ts`.                                                                                 |
| Verified     | read, 2026-12-09                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "records null for a tracked file
  deleted on disk"

### RISK-pkg-workspace-state-04 — A failed git call is recorded as a fingerprint

| Field        | Value                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                    |
| Failure      | A failed git call returns empty text instead of throwing, so the gate hashes a tree it never read and writes a record over it.                                    |
| Impact       | 4 (Major): the record certifies bytes the run never saw; a missing git or a failing diff is indistinguishable from a clean tree, and the gate's evidence is void. |
| Likelihood   | 2 (Unlikely): the reader exists for this case and is pinned today; the trigger is an edit that swallows the error.                                                |
| Tier         | high                                                                                                                                                              |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                      |
| Red if       | A failed git read returns text instead of throwing, so `treeFingerprint` produces a hash where the caller must refuse.                                            |
| Mutation     | Make `readGitExact`'s catch return `''` instead of throwing in `packages/workspace-state/src/tree-state.ts`.                                                      |
| Verified     | read, 2026-12-09                                                                                                                                                  |
| Status       | tested                                                                                                                                                            |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "refuses a directory that is not
  a git repository instead of returning a hash"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "refuses when the unstaged diff
  fails"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "refuses when the staged diff
  fails"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "keeps the ls-files read on the
  throwing reader"

### RISK-pkg-workspace-state-05 — A tracked path's key is not the file on disk

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                |
| Failure      | A nested or quoted tracked path is keyed with a platform separator or kept as git's display text, so the per-path map, the changed set and the drift comparison no longer name the file on disk.              |
| Impact       | 4 (Major): the audit reports drift for a path that exists, or the encoding gate cannot open the path it names; the record is unusable until the key form is fixed and the gate re-runs.                       |
| Likelihood   | 2 (Unlikely): the reads use `-z` and git's own path today; the trigger is an edit that normalises a key, and the tracked `nested/café.txt` fixture reds any such key today.                                   |
| Tier         | high                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                  |
| Red if       | `treePaths()` returns a key with a backslash on Windows, or a quoted or octal-escaped path, for a tracked nested or non-ASCII file, and `treePathDrift` or `changedFiles` no longer matches the file on disk. |
| Mutation     | In `treePaths`, key the map with `file.replaceAll('/', '\\')`; the key case reds; dropping `-z` in `changedFiles` reds its pair too.                                                                          |
| Verified     | read, 2026-12-09                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                        |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "keys a tracked nested non-ASCII
  path by the POSIX path git prints"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "names a dirty tracked nested
  non-ASCII path by the POSIX path git prints"

### RISK-pkg-workspace-state-06 — The changed set misses a file the encoding gate must scan

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                |
| Failure      | The changed set drops the tracked diff or the untracked list, or includes an ignored file, so the encoding gate scans too few files (a corrupted write passes) or too many (gate scratch is decoded as text). |
| Impact       | 4 (Major): a non-UTF-8 write ships with a green encoding gate, or every run reds on its own scratch; a re-edit of the file recovers, but only if someone notices.                                             |
| Likelihood   | 2 (Unlikely): the set is two reads and pinned today; a change is an edit that drops one read or its `--exclude-standard` flag.                                                                                |
| Tier         | high                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                  |
| Red if       | `changedFiles()` omits a dirty tracked file or an untracked, non-ignored file, or names an ignored one.                                                                                                       |
| Mutation     | Make `changedFiles` build its set from the untracked list only, dropping the `git diff --name-only -z HEAD` result; the dirty tracked file leaves the set and the case reds at `toContain('tracked.txt')`.    |
| Verified     | read, 2026-12-09                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                        |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "names a dirty tracked file and
  an untracked file, and skips an ignored one"

### RISK-pkg-workspace-state-07 — The Result check skips added-file drift because the mtime is null

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                            |
| Failure      | `fileMtime` returns `null` for a file that exists, or a timestamp for an absent one, so the Result check sees no mtime for a ticket file written after the cited record and does not flag the added file. |
| Impact       | 4 (Major): a Result is certified with a file the gate never proved; the reviewer's structural check passes a contradiction, and a fresh gate run is the only recovery.                                    |
| Likelihood   | 2 (Unlikely): the stat and the `null` catch are one small function pinned today; a change is an edit to its error path or format.                                                                         |
| Tier         | high                                                                                                                                                                                                      |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                              |
| Red if       | `fileMtime` returns `null` for an existing file, a non-ISO string, or a timestamp for an absent file.                                                                                                     |
| Mutation     | Make `fileMtime` return `null` before `statSync` in `packages/workspace-state/src/tree-state.ts`.                                                                                                         |
| Verified     | read, 2026-12-09                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                    |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "returns an ISO timestamp for a
  file that exists"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "returns null for an absent
  file"

### RISK-pkg-workspace-state-08 — The coarse fingerprint truncates the untracked content line

| Field        | Value                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                            |
| Failure      | The untracked content line is hashed at the 12-character record width instead of full sha256, so every checkout with an untracked file gets a different coarse tree and a record taken before the edit no longer matches. |
| Impact       | 4 (Major): every Result with an untracked file reads as a coarse-tree mismatch and is refused; a fresh gate run recovers the record, but the cutover invalidates the records taken before it.                             |
| Likelihood   | 1 (Remote): the line is explicit and pinned by a literal; the trigger is a deliberate "tidy" that reuses the record-width helper, which is the B1 defect this case exists for.                                            |
| Tier         | medium                                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                              |
| Red if       | `treeFingerprint()` for a fixture with an untracked file is not the value the full-width content line produces.                                                                                                           |
| Mutation     | In `treeFingerprint`, push `digestBytes(content)` instead of `fullDigest(content)` for an untracked file.                                                                                                                 |
| Verified     | read, 2026-12-09                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                    |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "hashes the untracked content
  line at full sha256 width"

### RISK-pkg-workspace-state-09 — The package entry grows past the six primitives

| Field        | Value                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                              |
| Failure      | An internal helper is re-exported from the package entry, or one of the six primitives is dropped, so the package's public surface silently grows or a consumer's contract breaks.          |
| Impact       | 2 (Minor): nothing a user runs changes; an added symbol lets a consumer couple to an internal that can move, and a dropped export fails `typecheck` and `build` before a record is written. |
| Likelihood   | 2 (Unlikely): the entry is a hand-written export list; the trigger is an edit that adds a helper while tidying.                                                                             |
| Tier         | low                                                                                                                                                                                         |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                |
| Red if       | `src/index.ts` exports a symbol outside the six, and the suite is green.                                                                                                                    |
| Mutation     | Add `fullDigest` to the export list in `packages/workspace-state/src/index.ts`; no case reds.                                                                                               |
| Verified     | read, 2026-12-09                                                                                                                                                                            |
| Status       | low_risk                                                                                                                                                                                    |

**Tests**
