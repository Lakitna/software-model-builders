# Risks — pkg-workspace-state (`workspace-state`)

The shared git and working-tree primitives: the exact git reads, the coarse tree fingerprint, the
per-path digest map and its drift, the changed set and file mtime. A wrong value here is a gate
record that proves nothing or an audit that reads a drifted record as clean.

The audit's use of the per-path drift stays in the root ledger as `RISK-10`. This ledger owns the
package's own contract, so a row here is the primitive's failing proof, not a second statement of
the gate's; the former root primitive rows now live here.

`RISK-pkg-workspace-state-02` restated `RISK-pkg-workspace-state-13` and has merged into it.
`RISK-pkg-workspace-state-10` restates `RISK-pkg-workspace-state-04`; it keeps its row, `tested` on
the same four cases, only until `tree-state.test.ts` stops citing the id, then it is deleted.

Medium+ totals: 14 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                          | Tier   | Kind           | Status   |
| ----------------------------- | ------ | -------------- | -------- |
| `RISK-pkg-workspace-state-01` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-03` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-04` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-05` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-06` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-07` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-08` | medium | test-integrity | tested   |
| `RISK-pkg-workspace-state-09` | low    | test-integrity | low_risk |
| `RISK-pkg-workspace-state-10` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-11` | medium | test-integrity | tested   |
| `RISK-pkg-workspace-state-12` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-13` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-14` | medium | test-integrity | tested   |
| `RISK-pkg-workspace-state-15` | high   | test-integrity | tested   |
| `RISK-pkg-workspace-state-16` | high   | test-integrity | tested   |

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
| Verified     | read, 2026-12-10                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                          |

The comparison's second route to `[]`, a stored value that is not a digest, is
`RISK-pkg-workspace-state-14`.

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "names a tracked path whose
  content drifted after the map was stored"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "names a path the map stores but
  the checkout no longer has"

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

| Field        | Value                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                          |
| Failure      | A failed git call returns empty text instead of throwing, so the gate hashes a tree it never read and writes a record over it, where the throwing reader turns the same failure into exit 2 with no record at all.                      |
| Impact       | 4 (Major): the record certifies bytes the run never saw; a missing git or a failing diff is indistinguishable from a clean tree, and the gate's evidence is void.                                                                       |
| Likelihood   | 2 (Unlikely): the reader exists for this case and is pinned today; the trigger is an edit that swallows the error, or a second reader that spawns git beside it.                                                                        |
| Tier         | high                                                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                                            |
| Red if       | A failed git read returns text instead of throwing, so `treeFingerprint` produces a hash where the caller must refuse.                                                                                                                  |
| Mutation     | Make `readGitExact`'s catch return `''` instead of throwing in `packages/workspace-state/src/tree-state.ts`; or bypass it for the untracked read by spawning `git ls-files --others` through a separate reader that swallows a failure. |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                  |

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

| Field        | Value                                                                                                                                                                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                               |
| Failure      | A nested or quoted tracked path is keyed with a platform separator or kept as git's display text, so the per-path map, the changed set and the drift comparison no longer name the file on disk.                                                                                                                             |
| Impact       | 4 (Major): the audit reports drift for a path that exists, or the encoding gate cannot open the path it names; the record is unusable until the key form is fixed and the gate re-runs.                                                                                                                                      |
| Likelihood   | 2 (Unlikely): the reads use `-z` and git's own path today; the trigger is an edit that normalises a key, and the tracked `nested/café.txt` fixture reds any such key today.                                                                                                                                                  |
| Tier         | high                                                                                                                                                                                                                                                                                                                         |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                                                                                                                                 |
| Red if       | `treePaths()` returns a key with a backslash on Windows, or a quoted or octal-escaped path, for a tracked nested or non-ASCII file, and `treePathDrift` or `changedFiles` no longer matches the file on disk; or `treeReport()`'s untracked map keys a quoted path by git's quoted display text instead of the file on disk. |
| Mutation     | In `treePaths`, key the map with `file.replaceAll('/', '\\')`; the key case reds; dropping `-z` in `changedFiles` reds its pair too. Drop `-z` from the untracked listing so `treeReport` keys a quoted untracked path by git's display text; the quoted untracked case reds.                                                |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                                                                                                                       |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "keys a tracked nested non-ASCII
  path by the POSIX path git prints"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "names a dirty tracked nested
  non-ASCII path by the POSIX path git prints"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "keys a quoted untracked path by
  the POSIX path git prints"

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
| Mutation     | Make `changedFiles` build its set from the untracked list only, dropping the `git diff --name-only -z HEAD` result; or drop `--exclude-standard` from its untracked read, so an ignored file enters the set.  |
| Verified     | probe (drop `--exclude-standard` from `changedFiles`' untracked read, red; drop the tracked-diff read, red), 2026-12-11                                                                                       |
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
| Mutation     | Make `fileMtime` return `null` before `statSync` in `packages/workspace-state/src/tree-state.ts`; or return a fresh timestamp from its catch instead of `null`.                                           |
| Verified     | read, 2026-12-10                                                                                                                                                                                          |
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

### RISK-pkg-workspace-state-10 — A failed git call is recorded as a fingerprint

Merged into `RISK-pkg-workspace-state-04`: same failure, same `Red if`, same mutation family and the
same four `packages/workspace-state/tests/unit/tree-state.test.ts` cases. The row stays only because
that spec still cites this id; it is deleted once the citation moves. Until then it carries the same
four cases.

| Field        | Value                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                              |
| Failure      | `treeFingerprint()` uses `readGitExact`, which throws, and `main` turns that into exit 2 with no record. If the fingerprint were built with a swallowing reader (an empty string for a failed call), a checkout where git is missing or a `diff` fails would record a `tree` that never saw the content, and the gate would run and write a record over it. |
| Impact       | 4 (Major): the record certifies bytes it never read; a degraded environment is indistinguishable from a clean one, and the whole gate evidence is void.                                                                                                                                                                                                     |
| Likelihood   | 2 (Unlikely): needs a missing/failing git call; the code exists precisely for that case.                                                                                                                                                                                                                                                                    |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                                                                                                                                                                |
| Red if       | `treeFingerprint()` in a directory that is not a git repository (or with a failing git call) returns a hash instead of throwing.                                                                                                                                                                                                                            |
| Mutation     | Replace the four `readGitExact` reads in `treeFingerprint` with a swallowing reader.                                                                                                                                                                                                                                                                        |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "refuses a directory that is not
  a git repository instead of returning a hash"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "refuses when the unstaged diff
  fails"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "refuses when the staged diff
  fails"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "keeps the ls-files read on the
  throwing reader"

### RISK-pkg-workspace-state-11 — Ignored files are not pinned out of the fingerprint

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | The untracked half of the fingerprint reads `git ls-files --others --exclude-standard`; if `--exclude-standard` were dropped, the gate's own `tmp/gate` logs (written after the fingerprint is taken) would enter the tree, so every record's `tree` would differ from the tree it was compared against, or the fingerprint would certify the gate's own scratch. The same `--exclude-standard` flag feeds `treeReport()`'s untracked map, so a dropped flag would also name the gate's own scratch as a deliverable. |
| Impact       | 3 (Moderate): every gate record reads as drifted or as proving the scratch; re-running cannot produce a stable record until the flag is restored.                                                                                                                                                                                                                                                                                                                                                                     |
| Likelihood   | 2 (Unlikely): a one-flag edit in `treeFingerprint`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Red if       | Writing a file matched by `.gitignore` changes `treeFingerprint()`; or `treeReport()`'s untracked map names a `.gitignore`-matched file or the `tmp/` scratch.                                                                                                                                                                                                                                                                                                                                                        |
| Mutation     | Remove `--exclude-standard` from the `ls-files --others` call; the same flag feeds `treeReport`, so its ignored-file case reds too.                                                                                                                                                                                                                                                                                                                                                                                   |
| Verified     | probe (vitest tree-state, --exclude-standard dropped, red), 2026-12-02                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "does not move for a file
  matched by .gitignore, before or after a content edit"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "excludes an ignored file and
  the tmp/ scratch"

### RISK-pkg-workspace-state-12 — The tree fingerprints stop witnessing the working tree

| Field        | Value                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                             |
| Failure      | `treeFingerprint()` stops moving for a tracked content edit, an untracked create/edit/delete or a non-ASCII path, or either fingerprint returns a different value on two reads of an untouched tree, so a record's tree cannot witness the tree it proved (or every record reads drifted). |
| Impact       | 4 (Major): the record is the review's only evidence; a hash that does not move certifies a tree it never read, and a hash that moves between two reads makes every record unusable until the gate is fixed.                                                                                |
| Likelihood   | 2 (Unlikely): the reads are small and pinned today; a regression takes a reader or path swap.                                                                                                                                                                                              |
| Tier         | high                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                                                                                               |
| Red if       | `treeFingerprint()` does not move for a tracked content edit, an untracked create/edit/delete or a quoted-path edit, or either fingerprint returns a different value on two reads of an untouched tree.                                                                                    |
| Mutation     | Build `treeFingerprint` from `git diff --cached` alone (drop the working-tree status and the untracked `ls-files` read), so the content-edit, untracked and quoted-path cases red; or mix a per-call value into either digest, so a self-comparison reds.                                  |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "matches itself while the tree
  is untouched" (`treeFingerprint`)
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "moves for a content edit in an
  already-dirty tracked file, and back on revert" (`treeFingerprint`)
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "moves for an untracked file,
  its content edit and its deletion"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "reads a path git would quote"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "matches itself while the tree
  is untouched" (`treePaths`)

### RISK-pkg-workspace-state-13 — The per-path digest the audit reads drifts from the gate's writer

| Field        | Value                                                                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                |
| Failure      | A per-path digest leaves the package at the wrong algorithm or width, or the drift comparison no longer matches the stored map, so the record the gate produced and the audit's recomputation disagree and every record reads as drifted.                                     |
| Impact       | 4 (Major): a ticket cannot close on its own gate's record and a clean re-run does not help while the two halves disagree; the reviewer has to reconcile them by hand.                                                                                                         |
| Likelihood   | 2 (Unlikely): the width and algorithm are pinned on one side and reimplemented on the other; a change is a deliberate edit.                                                                                                                                                   |
| Tier         | high                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                                                                                  |
| Red if       | `treePaths()` no longer yields a 12-character lowercase-hex sha256 of the working-tree bytes, or the audit and an independently computed digest disagree for a record whose map matches the checkout.                                                                         |
| Mutation     | Change `treePaths`'s digest to `sha256(...).slice(0, 10)` (or md5), so the format case reds and the audit, recomputing 10 characters against a stored 12-character digest, reports drift; a flipped comparison reds the independent-digest case from the over-reporting side. |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                        |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "stores sha256 of the
  working-tree bytes as 12 lowercase hex characters"
- unit — `tools/board/tests/unit/kanban-audit.test.ts` — "passes when the cited record treePaths map
  matches the checkout"

### RISK-pkg-workspace-state-14 — A malformed map value hides a genuinely drifted path

| Field        | Value                                                                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                             |
| Failure      | A stored map carries a value that is neither a digest nor `null` beside a path whose bytes changed, and the drift comparison returns no path at all, so the audit reads the drifted record as clean instead of reporting the drift or refusing the record as unverifiable. |
| Impact       | 4 (Major): a ticket closes on a record whose evidence proves nothing; the reviewer only recovers by hand-reconciling the record and re-running the gate.                                                                                                                   |
| Likelihood   | 1 (Remote): the package's own writer stores only a digest or `null`, so the state needs a hand-edited or corrupt record.                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                                                                               |
| Red if       | A map with one non-digest value and one path whose bytes changed yields an empty drift list instead of naming the changed path, or the record is refused as unverifiable.                                                                                                  |
| Mutation     | Restore the `hasInvalidDigest` short-circuit in `treePathDrift` (`packages/workspace-state/src/tree-state.ts`) so `{ 'tracked.txt': 42, 'gone.txt': 'fbedef475f63' }` yields `[]`.                                                                                         |
| Verified     | probe (short-circuit restored, red), 2026-12-11                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "skips a malformed value without
  hiding another path’s drift"

### RISK-pkg-workspace-state-15 — The exact git read's output cap is below a realistic dirty tree

| Field        | Value                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                |
| Failure      | `execFileSync`'s 1 MiB default `maxBuffer` rejects a legitimate unstaged diff larger than that, so `treeFingerprint` throws `ENOBUFS`/`SIGTERM` and the gate exits 2 before writing a record. |
| Impact       | 4 (Major): a realistic dirty tree cannot produce a gate record; the run is refused until the buffer is raised, and only a fresh run with the larger buffer recovers.                          |
| Likelihood   | 2 (Unlikely): the tree's unstaged diff must exceed 1 MiB, but a large legitimate edit does so; the trigger is an edit that drops `maxBuffer` from the read.                                   |
| Tier         | high                                                                                                                                                                                          |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                  |
| Red if       | `treeFingerprint()` throws on an unstaged diff larger than Node's 1 MiB `execFileSync` default.                                                                                               |
| Mutation     | Remove `maxBuffer: MAX_GIT_OUTPUT_BYTES` from the `execFileSync` options in `readGitExact` (`packages/workspace-state/src/tree-state.ts`), so a >1 MiB diff throws `ENOBUFS`.                 |
| Verified     | probe (vitest tree-state, `maxBuffer` dropped, red), 2026-12-10                                                                                                                               |
| Status       | tested                                                                                                                                                                                        |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "reads an unstaged diff larger
  than Node's 1 MiB execFileSync default"

### RISK-pkg-workspace-state-16 — The untracked map stops naming a deliverable, or its comparison misses a drift

| Field        | Value                                                                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                    |
| Failure      | `treeReport()` returns an empty or short `untracked` map, or `untrackedDrift()` returns no path for two maps whose membership or digest differs, so the gate record cannot name an untracked deliverable it proved and the audit or Result check reads a drifted record as clean. |
| Impact       | 4 (Major): the record is the review's only evidence; an untracked deliverable the gate never named, or a later untracked edit the audit misses, means a drifted record is admitted and only a clean re-run recovers.                                                              |
| Likelihood   | 2 (Unlikely): the producer is one shared listing and the comparison one filter, both pinned today; a regression takes an edit that empties the map or drops the comparison.                                                                                                       |
| Tier         | high                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-pkg-workspace-state-01`                                                                                                                                                                                                                                                      |
| Red if       | `treeReport()`'s untracked map omits an untracked file or its digest, or `untrackedDrift(stored, current)` returns `[]` for maps whose membership or digests differ.                                                                                                              |
| Mutation     | In `treeReport`, leave `untracked` empty (`{}`) instead of hashing `untrackedPaths(root)`; or return `[]` from `untrackedDrift` in `packages/workspace-state/src/tree-state.ts`, so the drift cases red.                                                                          |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "reports one tree, its tracked
  map and its untracked map"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "records a 12-character digest
  for an untracked file and follows its bytes"
- unit — `packages/workspace-state/tests/unit/tree-state.test.ts` — "names a changed, a deleted and
  an added untracked path"
