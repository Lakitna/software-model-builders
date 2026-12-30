# Risks — harness-workspace-state (`harness/workspace-state`)

The shared git and working-tree primitives: the exact git reads, the coarse tree fingerprint, the
per-path digest map and its drift, the changed set and file mtime. A wrong value here is a gate
record that proves nothing or an audit that reads a drifted record as clean.

The audit's use of the per-path drift stays in the root ledger as `RISK-10`. This ledger owns the
package's own contract, so a row here is the primitive's failing proof, not a second statement of
the gate's; the former root primitive rows now live here.

`RISK-harness-workspace-state-02` restated `RISK-harness-workspace-state-13` and has merged into it.
`RISK-harness-workspace-state-10` restated `RISK-harness-workspace-state-04`; its row is deleted
because the spec's citations now carry `-04` and never `-10`, so the row's only reason to exist is
gone.

Medium+ totals: 33 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                              | Tier   | Kind           | Status   |
| --------------------------------- | ------ | -------------- | -------- |
| `RISK-harness-workspace-state-01` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-03` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-04` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-05` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-06` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-07` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-08` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-09` | low    | test-integrity | low_risk |
| `RISK-harness-workspace-state-11` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-12` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-13` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-14` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-15` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-16` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-17` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-18` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-19` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-20` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-21` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-22` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-23` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-24` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-25` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-26` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-27` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-28` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-29` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-30` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-31` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-32` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-33` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-34` | medium | test-integrity | tested   |
| `RISK-harness-workspace-state-35` | high   | test-integrity | tested   |
| `RISK-harness-workspace-state-36` | medium | test-integrity | tested   |

### RISK-harness-workspace-state-01 — The per-path drift comparison reports no path for a changed or vanished file

| Field        | Value                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                  |
| Failure      | A stored map names a path whose working-tree bytes changed, or a path the checkout no longer has, and the drift comparison returns no path for it, so an audit reads a drifted record as clean. |
| Impact       | 4 (Major): the record is the review's only evidence; a clean read admits a ticket whose bytes the gate did not prove, and only a clean re-run recovers.                                         |
| Likelihood   | 2 (Unlikely): the comparison is one filter and pinned today; the trigger is an edit that returns early or drops the filter, not an ordinary import.                                             |
| Tier         | high                                                                                                                                                                                            |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                |
| Red if       | A stored map names a path whose bytes changed or that is missing from the checkout, and `treePathDrift` returns an empty list.                                                                  |
| Mutation     | Make `treePathDrift()` return `[]` in `harness/workspace-state/src/tree-state.ts`; both cited cases red.                                                                                        |
| Verified     | read, 2026-12-10                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                          |

The comparison's second route to `[]`, a stored value that is not a digest, is
`RISK-harness-workspace-state-14`.

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-path-drift.test.ts` — "names a tracked path
  whose content drifted after the map was stored"
- unit — `harness/workspace-state/tests/unit/tree-state-path-drift.test.ts` — "names a path the map
  stores but the checkout no longer has"

### RISK-harness-workspace-state-03 — A tracked path missing on disk is recorded as a digest

| Field        | Value                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                        |
| Failure      | A tracked path that is absent or unreadable on disk is recorded as a digest instead of `null`, so a deletion is no longer a state the audit can compare and a later empty file can read as unchanged. |
| Impact       | 4 (Major): the record certifies bytes that are not on disk; a deletion or an unreadable file is hidden in the map, and only a fresh gate run with the file restored recovers.                         |
| Likelihood   | 2 (Unlikely): the catch branch is one line and pinned today; a change is a deliberate edit to the digest helper's error path.                                                                         |
| Tier         | high                                                                                                                                                                                                  |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                      |
| Red if       | `treePaths()` records a digest, or throws, for a tracked path that is absent from the checkout instead of `null`.                                                                                     |
| Mutation     | Make `fileDigest`'s catch return `digestBytes('')` instead of `null` in `harness/workspace-state/src/tree-state.ts`.                                                                                  |
| Verified     | read, 2026-12-09                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-paths.test.ts` — "records null for a tracked
  file deleted on disk"

### RISK-harness-workspace-state-04 — A failed git call is recorded as a fingerprint

| Field        | Value                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                     |
| Failure      | A failed git call returns empty text instead of throwing, so the gate hashes a tree it never read and writes a record over it, where the throwing reader turns the same failure into exit 2 with no record at all. |
| Impact       | 4 (Major): the record certifies bytes the run never saw; a missing git or a failing diff is indistinguishable from a clean tree, and the gate's evidence is void.                                                  |
| Likelihood   | 2 (Unlikely): the reader exists for this case and is pinned today; the trigger is an edit that swallows the error, or a second reader that spawns git beside it.                                                   |
| Tier         | high                                                                                                                                                                                                               |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                   |
| Red if       | A failed status, unstaged-diff or staged-diff read returns text instead of throwing, so `treeFingerprint` produces a hash where the caller must refuse.                                                            |
| Mutation     | Make `readGitExact`'s catch return `''` instead of throwing in `harness/workspace-state/src/tree-state.ts`; the three refusing cases red, one per read.                                                            |
| Verified     | read, 2026-12-11                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                             |

The untracked read's route to the same failure is `RISK-harness-workspace-state-17`; it is pinned by
a source-shape case because no fixture can fail that read while the other three succeed.

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "refuses a directory that is not
  a git repository instead of returning a hash"
- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "refuses when the unstaged diff
  fails"
- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "refuses when the staged diff
  fails"

### RISK-harness-workspace-state-05 — A tracked path's key is not the file on disk

| Field        | Value                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                       |
| Failure      | A nested or non-ASCII tracked path is keyed in the per-path map with a platform separator or git's quoted display text, so the map no longer names the file on disk and the audit's recomputation hashes nothing, or the wrong file. |
| Impact       | 4 (Major): the audit reports drift for a path that exists, or the map is unusable until the key form is fixed and the gate re-runs.                                                                                                  |
| Likelihood   | 2 (Unlikely): the read uses git's own POSIX path today; the trigger is an edit that normalises or re-quotes the key, and the tracked `nested/café.txt` fixture reds any such key today.                                              |
| Tier         | high                                                                                                                                                                                                                                 |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                                     |
| Red if       | `treePaths()` returns a key with a backslash on Windows, or git's quoted display text, for a tracked nested or non-ASCII file.                                                                                                       |
| Mutation     | In `treePaths`, key the map with `file.replaceAll('/', '\\')` in `harness/workspace-state/src/tree-state.ts`; the key case reds (dropping `-z` from the tracked listing reds the same case on the quoted route).                     |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                               |

The changed set's and the untracked map's key form are `RISK-harness-workspace-state-18` and
`RISK-harness-workspace-state-19`.

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-paths.test.ts` — "keys a tracked nested
  non-ASCII path by the POSIX path git prints"

### RISK-harness-workspace-state-06 — The changed set drops the tracked diff

| Field        | Value                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                 |
| Failure      | The changed set drops the tracked diff, so the encoding gate scans too few files and a non-UTF-8 write ships with a green encoding gate.                                                       |
| Impact       | 4 (Major): a non-UTF-8 write ships with a green encoding gate; a re-edit of the file recovers, but only if someone notices.                                                                    |
| Likelihood   | 2 (Unlikely): the read is one line and pinned today; the trigger is an edit that drops it while refactoring the set.                                                                           |
| Tier         | high                                                                                                                                                                                           |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                               |
| Red if       | `changedFiles()` omits a dirty tracked file.                                                                                                                                                   |
| Mutation     | Make `changedFiles` build its set from the untracked read only, dropping the `git diff --name-only -z HEAD` result in `harness/workspace-state/src/tree-state.ts`; the tracked assertion reds. |
| Verified     | probe (drop the tracked-diff read from `changedFiles`, red), 2026-12-11                                                                                                                        |
| Status       | tested                                                                                                                                                                                         |

The untracked half and the ignored-file exclusion are `RISK-harness-workspace-state-20` and
`RISK-harness-workspace-state-21`.

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-default-root.test.ts` — "names a dirty
  tracked file and an untracked file, and skips an ignored one"

### RISK-harness-workspace-state-07 — A file that exists reads as mtime-null

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                          |
| Failure      | `fileMtime` returns `null` for a file that exists, so the Result check sees no mtime for a ticket file written after the cited record and does not flag the added file. |
| Impact       | 4 (Major): a Result is certified with a file the gate never proved; the reviewer's structural check passes a contradiction, and a fresh gate run is the only recovery.  |
| Likelihood   | 2 (Unlikely): the stat and the `null` catch are one small function pinned today; a change is an edit to its error path or format.                                       |
| Tier         | high                                                                                                                                                                    |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                        |
| Red if       | `fileMtime` returns `null` for an existing file.                                                                                                                        |
| Mutation     | Make `fileMtime` return `null` before `statSync` in `harness/workspace-state/src/tree-state.ts`; the ISO case reds.                                                     |
| Verified     | read, 2026-12-11                                                                                                                                                        |
| Status       | tested                                                                                                                                                                  |

The non-ISO format and the absent-file route are `RISK-harness-workspace-state-22` and
`RISK-harness-workspace-state-23`.

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-file-mtime.test.ts` — "returns an ISO
  timestamp for a file that exists"

### RISK-harness-workspace-state-08 — The coarse fingerprint truncates the untracked content line

| Field        | Value                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                            |
| Failure      | The untracked content line is hashed at the 12-character record width instead of full sha256, so every checkout with an untracked file gets a different coarse tree and a record taken before the edit no longer matches. |
| Impact       | 4 (Major): every Result with an untracked file reads as a coarse-tree mismatch and is refused; a fresh gate run recovers the record, but the cutover invalidates the records taken before it.                             |
| Likelihood   | 1 (Remote): the line is explicit and pinned by a literal; the trigger is a deliberate "tidy" that reuses the record-width helper, which is the B1 defect this case exists for.                                            |
| Tier         | medium                                                                                                                                                                                                                    |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                          |
| Red if       | `treeFingerprint()` for a fixture with an untracked file is not the value the full-width content line produces.                                                                                                           |
| Mutation     | In `treeFingerprint`, push `digestBytes(content)` instead of `fullDigest(content)` for an untracked file in `harness/workspace-state/src/tree-state.ts`.                                                                  |
| Verified     | read, 2026-12-09                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "hashes the untracked content
  line at full sha256 width"

### RISK-harness-workspace-state-09 — The package entry grows past the nine public exports

| Field        | Value                                                                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                  |
| Failure      | An internal helper is re-exported from the package entry, or one of the eight primitives or `isFingerprintExcluded` is dropped, so the package's public surface silently grows or a consumer's contract breaks. |
| Impact       | 2 (Minor): nothing a user runs changes; an added symbol lets a consumer couple to an internal that can move, and a dropped export fails `typecheck` and `build` before a record is written.                     |
| Likelihood   | 2 (Unlikely): the entry is a hand-written export list; the trigger is an edit that adds a helper while tidying.                                                                                                 |
| Tier         | low                                                                                                                                                                                                             |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                |
| Red if       | `src/index.ts` exports a symbol outside the nine public exports, and the suite is green.                                                                                                                        |
| Mutation     | Add `fullDigest` to the export list in `harness/workspace-state/src/index.ts`; no case reds.                                                                                                                    |
| Verified     | read, 2026-12-11                                                                                                                                                                                                |
| Status       | low_risk                                                                                                                                                                                                        |

**Tests**

### RISK-harness-workspace-state-11 — Ignored files are not pinned out of the fingerprint

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | The untracked half of the fingerprint reads `git ls-files --others --exclude-standard`; if `--exclude-standard` were dropped, the gate's own `tmp/gate` logs (written after the fingerprint is taken) would enter the tree, so every record's `tree` would differ from the tree it was compared against, or the fingerprint would certify the gate's own scratch. The same `--exclude-standard` flag feeds `treeReport()`'s untracked map, so a dropped flag would also name the gate's own scratch as a deliverable. |
| Impact       | 3 (Moderate): every gate record reads as drifted or as proving the scratch; re-running cannot produce a stable record until the flag is restored.                                                                                                                                                                                                                                                                                                                                                                     |
| Likelihood   | 2 (Unlikely): a one-flag edit in `treeFingerprint`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Red if       | Writing a file matched by `.gitignore` changes `treeFingerprint()`; or `treeReport()`'s untracked map names a `.gitignore`-matched file or the `tmp/` scratch.                                                                                                                                                                                                                                                                                                                                                        |
| Mutation     | Remove `--exclude-standard` from the `ls-files --others` call in `harness/workspace-state/src/tree-state.ts`; the same flag feeds `treeReport`, so its ignored-file case reds too.                                                                                                                                                                                                                                                                                                                                    |
| Verified     | probe (vitest tree-state, --exclude-standard dropped, red), 2026-12-02                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "does not move for a file matched
  by .gitignore, before or after a content edit"
- unit — `harness/workspace-state/tests/unit/tree-state-report.test.ts` — "excludes an ignored file
  and the tmp/ scratch"

### RISK-harness-workspace-state-12 — The coarse fingerprint stops witnessing a tracked content edit

| Field        | Value                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                     |
| Failure      | The coarse fingerprint stops moving for a tracked content edit inside an already-dirty file, so a record's `tree` no longer witnesses the bytes it proved and a reviewer's recomputation reads a changed tree as the recorded one. |
| Impact       | 3 (Moderate): the tree evidence a reviewer re-derives no longer moves for the edit; the mismatch surfaces only when the reviewer notices the fingerprint is blind, and fixing the reader is the recovery.                          |
| Likelihood   | 2 (Unlikely): the unstaged diff read is one line of the pinned parts; the trigger is an edit that drops it.                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                             |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                                   |
| Red if       | `treeFingerprint()` returns the same value before and after a tracked content edit inside an already-dirty file.                                                                                                                   |
| Mutation     | Drop the unstaged `git diff` read from `treeFingerprint`'s parts in `harness/workspace-state/src/tree-state.ts`, so a content edit inside a dirty file stops moving the hash.                                                      |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                             |

The untracked, quoted-path and staged-split witnesses, and the two stability claims, are
`RISK-harness-workspace-state-24`, `-25`, `-34`, `-26` and `-27`.

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "moves for a content edit in an
  already-dirty tracked file, and back on revert" (`treeFingerprint`)

### RISK-harness-workspace-state-13 — The per-path digest leaves the package at the wrong algorithm or width

| Field        | Value                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                  |
| Failure      | A per-path digest leaves the package at the wrong algorithm or width, so the record the gate produced and the audit's recomputation disagree and every record reads as drifted. |
| Impact       | 4 (Major): a ticket cannot close on its own gate's record and a clean re-run does not help while the two halves disagree; the reviewer has to reconcile them by hand.           |
| Likelihood   | 2 (Unlikely): the width and algorithm are pinned by a literal digest; a change is a deliberate edit.                                                                            |
| Tier         | high                                                                                                                                                                            |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                |
| Red if       | `treePaths()` no longer yields a 12-character lowercase-hex sha256 of the working-tree bytes.                                                                                   |
| Mutation     | Change `treePaths`'s digest to `sha256(...).slice(0, 10)` (or md5) in `harness/workspace-state/src/tree-state.ts`; the format case reds.                                        |
| Verified     | read, 2026-12-11                                                                                                                                                                |
| Status       | tested                                                                                                                                                                          |

The comparison's over-reporting direction, once folded into this row, is
`RISK-harness-workspace-state-28`; the board case this row used to cite stays with the root ledger's
`RISK-10`.

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-paths.test.ts` — "stores sha256 of the
  working-tree bytes as 12 lowercase hex characters"

### RISK-harness-workspace-state-14 — A malformed map value hides a genuinely drifted path

| Field        | Value                                                                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                             |
| Failure      | A stored map carries a value that is neither a digest nor `null` beside a path whose bytes changed, and the drift comparison returns no path at all, so the audit reads the drifted record as clean instead of reporting the drift or refusing the record as unverifiable. |
| Impact       | 4 (Major): a ticket closes on a record whose evidence proves nothing; the reviewer only recovers by hand-reconciling the record and re-running the gate.                                                                                                                   |
| Likelihood   | 1 (Remote): the package's own writer stores only a digest or `null`, so the state needs a hand-edited or corrupt record.                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                                                                           |
| Red if       | A map with one non-digest value and one path whose bytes changed yields an empty drift list instead of naming the changed path, or the record is refused as unverifiable.                                                                                                  |
| Mutation     | In `treePathDrift` (`harness/workspace-state/src/tree-state.ts:228-230`), restore a short-circuit that returns `[]` whenever any map value is neither a digest nor `null`, so `{ 'tracked.txt': 42, 'gone.txt': 'fbedef475f63' }` yields `[]`.                             |
| Verified     | read, 2026-12-22                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-path-drift.test.ts` — "skips a malformed
  value without hiding another path’s drift"

### RISK-harness-workspace-state-15 — The exact git read's output cap is below a realistic dirty tree

| Field        | Value                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                |
| Failure      | `execFileSync`'s 1 MiB default `maxBuffer` rejects a legitimate unstaged diff larger than that, so `treeFingerprint` throws `ENOBUFS`/`SIGTERM` and the gate exits 2 before writing a record. |
| Impact       | 4 (Major): a realistic dirty tree cannot produce a gate record; the run is refused until the buffer is raised, and only a fresh run with the larger buffer recovers.                          |
| Likelihood   | 2 (Unlikely): the tree's unstaged diff must exceed 1 MiB, but a large legitimate edit does so; the trigger is an edit that drops `maxBuffer` from the read.                                   |
| Tier         | high                                                                                                                                                                                          |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                              |
| Red if       | `treeFingerprint()` throws on an unstaged diff larger than Node's 1 MiB `execFileSync` default.                                                                                               |
| Mutation     | Remove `maxBuffer: MAX_GIT_OUTPUT_BYTES` from the `execFileSync` options in `readGitExact` (`harness/workspace-state/src/tree-state.ts`), so a >1 MiB diff throws `ENOBUFS`.                  |
| Verified     | probe (vitest tree-state, `maxBuffer` dropped, red), 2026-12-10                                                                                                                               |
| Status       | tested                                                                                                                                                                                        |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "reads an unstaged diff larger
  than Node's 1 MiB execFileSync default"

### RISK-harness-workspace-state-16 — The record's untracked map omits an untracked file or its digest

| Field        | Value                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                   |
| Failure      | `treeReport()` omits an untracked file or its digest from the record's map, so the gate record cannot name the untracked deliverable it proved and the audit reads the omission as drift instead of coverage.    |
| Impact       | 4 (Major): the record's untracked coverage is incomplete; the audit refuses the record, or a matching empty checkout admits coverage the gate never proved, and only a fixed producer plus a fresh run recovers. |
| Likelihood   | 2 (Unlikely): the producer is one shared listing and the map one loop, both pinned today; a regression takes an edit that empties the map or drops the digest.                                                   |
| Tier         | high                                                                                                                                                                                                             |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                 |
| Red if       | `treeReport()`'s untracked map omits an untracked file or its digest.                                                                                                                                            |
| Mutation     | In `treeReport`, leave `untracked` empty (`{}`) instead of hashing `untrackedPaths(root)` in `harness/workspace-state/src/tree-state.ts`; both cited cases red.                                                  |
| Verified     | read, 2026-12-11                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                           |

The comparison half, `untrackedDrift`, is `RISK-harness-workspace-state-29`.

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-default-root.test.ts` — "reports one tree,
  its tracked map and its untracked map"
- unit — `harness/workspace-state/tests/unit/tree-state-report.test.ts` — "records a 12-character
  digest for an untracked file and follows its bytes"

### RISK-harness-workspace-state-17 — The untracked read leaves the throwing reader

| Field        | Value                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                   |
| Failure      | The untracked listing is read through a separate swallowing reader, so a failed untracked read yields empty text, the fingerprint hashes a tree that never saw the untracked files, and the record certifies it. |
| Impact       | 4 (Major): the record certifies bytes the run never saw; a failing untracked read is indistinguishable from a clean tree, and the gate's evidence is void.                                                       |
| Likelihood   | 2 (Unlikely): the read sits on the throwing reader today; the trigger is an edit that spawns the untracked listing beside it.                                                                                    |
| Tier         | high                                                                                                                                                                                                             |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                 |
| Red if       | A failed untracked read returns text instead of throwing, so `treeFingerprint` produces a hash where the caller must refuse.                                                                                     |
| Mutation     | Spawn `git ls-files --others` through a separate swallowing reader instead of `readGitExact` in `harness/workspace-state/src/tree-state.ts`; the shape case reds.                                                |
| Verified     | read, 2026-12-11                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                           |

The cited case is a source-shape proof, not a behavioural one: the untracked read shares the index
and repository with `status` and both diffs, so no fixture can fail it while they succeed.

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "keeps the ls-files read on the
  throwing reader"

### RISK-harness-workspace-state-18 — The changed set names a quoted path by git's display text

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                     |
| Failure      | The changed set names a quoted tracked path by git's display text, so the encoding gate cannot open the file it names and scans too few files.     |
| Impact       | 4 (Major): a non-UTF-8 write ships with a green encoding gate; a re-edit of the file recovers, but only if someone notices.                        |
| Likelihood   | 2 (Unlikely): the read is `-z` today; the trigger is an edit that drops the flag.                                                                  |
| Tier         | high                                                                                                                                               |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                   |
| Red if       | `changedFiles()` names a nested non-ASCII path by git's quoted display text instead of the file on disk.                                           |
| Mutation     | Drop `-z` from the `git diff --name-only -z HEAD` read in `changedFiles` (`harness/workspace-state/src/tree-state.ts`); the quoted-path case reds. |
| Verified     | read, 2026-12-11                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-changed-files.test.ts` — "names a dirty
  tracked nested non-ASCII path by the POSIX path git prints"

### RISK-harness-workspace-state-19 — The untracked map keys a quoted path by git's display text

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                            |
| Failure      | The untracked map keys a quoted path by git's display text, so the gate record cannot name the untracked deliverable it proved and the audit reads the omission as drift. |
| Impact       | 4 (Major): the record names a file that is not on disk; the untracked deliverable is uncertified until the key form is fixed and the gate re-runs.                        |
| Likelihood   | 2 (Unlikely): the listing is `-z` today; the trigger is an edit that drops the flag.                                                                                      |
| Tier         | high                                                                                                                                                                      |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                          |
| Red if       | `treeReport()`'s untracked map keys a quoted untracked path by git's quoted display text instead of the file on disk.                                                     |
| Mutation     | Drop `-z` from the untracked listing in `untrackedPaths` (`harness/workspace-state/src/tree-state.ts`); the quoted untracked case reds.                                   |
| Verified     | read, 2026-12-11                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-report.test.ts` — "keys a quoted untracked
  path by the POSIX path git prints"

### RISK-harness-workspace-state-20 — The changed set drops the untracked read

| Field        | Value                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                               |
| Failure      | The changed set drops the untracked read, so the encoding gate misses an untracked, non-ignored file and a non-UTF-8 write ships with a green encoding gate. |
| Impact       | 4 (Major): a non-UTF-8 write ships with a green encoding gate; a re-edit of the file recovers, but only if someone notices.                                  |
| Likelihood   | 2 (Unlikely): the read is one line and pinned today; the trigger is an edit that drops it while refactoring the set.                                         |
| Tier         | high                                                                                                                                                         |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                             |
| Red if       | `changedFiles()` omits an untracked, non-ignored file.                                                                                                       |
| Mutation     | Drop the untracked read from `changedFiles` in `harness/workspace-state/src/tree-state.ts`; the untracked assertion reds.                                    |
| Verified     | read, 2026-12-11                                                                                                                                             |
| Status       | tested                                                                                                                                                       |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-default-root.test.ts` — "names a dirty
  tracked file and an untracked file, and skips an ignored one"

### RISK-harness-workspace-state-21 — The changed set names an ignored file

| Field        | Value                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                            |
| Failure      | The changed set names an ignored file, so the encoding gate decodes gate scratch as text and every run reds on its own output.            |
| Impact       | 4 (Major): the encoding gate reds every run on its own scratch; restoring the flag is the only recovery.                                  |
| Likelihood   | 2 (Unlikely): the flag is pinned today; the trigger is an edit that drops `--exclude-standard`.                                           |
| Tier         | high                                                                                                                                      |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                          |
| Red if       | `changedFiles()` names an ignored file.                                                                                                   |
| Mutation     | Drop `--exclude-standard` from `changedFiles`' untracked read in `harness/workspace-state/src/tree-state.ts`; the ignored assertion reds. |
| Verified     | probe (drop `--exclude-standard` from `changedFiles`' untracked read, red), 2026-12-11                                                    |
| Status       | tested                                                                                                                                    |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-default-root.test.ts` — "names a dirty
  tracked file and an untracked file, and skips an ignored one"

### RISK-harness-workspace-state-22 — A file that exists reads a non-ISO mtime

| Field        | Value                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                    |
| Failure      | `fileMtime` returns a non-ISO value for an existing file, so the Result check's added-file comparison against the record's `startedAt` misfires and an added file is not flagged. |
| Impact       | 4 (Major): a Result is certified with a file the gate never proved; the reviewer's structural check passes a contradiction, and a fresh gate run is the only recovery.            |
| Likelihood   | 2 (Unlikely): the stat is one call and pinned today; a change is an edit to its format or error path.                                                                             |
| Tier         | high                                                                                                                                                                              |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                  |
| Red if       | `fileMtime` returns a non-ISO string for an existing file.                                                                                                                        |
| Mutation     | Return a non-ISO value (e.g., the raw epoch milliseconds) from `fileMtime`'s stat branch in `harness/workspace-state/src/tree-state.ts`; the ISO case reds.                       |
| Verified     | read, 2026-12-11                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                            |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-file-mtime.test.ts` — "returns an ISO
  timestamp for a file that exists"

### RISK-harness-workspace-state-23 — An absent file reads a timestamp

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                  |
| Failure      | `fileMtime` returns a timestamp for an absent file, so the Result check flags an absent file as added after the record and the reviewer chases a phantom write. |
| Impact       | 4 (Major): a Result is refused for a file that is not on disk; only a fresh gate run with the file absent recovers.                                             |
| Likelihood   | 2 (Unlikely): the `null` catch is one line and pinned today; a change is an edit to the error path.                                                             |
| Tier         | high                                                                                                                                                            |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                |
| Red if       | `fileMtime` returns a timestamp for an absent file.                                                                                                             |
| Mutation     | Return a fresh timestamp from `fileMtime`'s catch instead of `null` in `harness/workspace-state/src/tree-state.ts`; the absent case reds.                       |
| Verified     | read, 2026-12-11                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-file-mtime.test.ts` — "returns null for an
  absent file"

### RISK-harness-workspace-state-24 — The coarse fingerprint stops witnessing an untracked file

| Field        | Value                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                            |
| Failure      | The coarse fingerprint stops moving for an untracked file's create, content edit or deletion, so a record's `tree` no longer covers the untracked files a reviewer recomputes it for.     |
| Impact       | 3 (Moderate): the tree evidence a reviewer re-derives no longer covers the untracked half of the checkout; the mismatch surfaces only when the reviewer notices the fingerprint is blind. |
| Likelihood   | 2 (Unlikely): the untracked content lines are one loop and pinned today; the trigger is an edit that drops the loop or the listing.                                                       |
| Tier         | medium                                                                                                                                                                                    |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                          |
| Red if       | `treeFingerprint()` returns the same value before and after an untracked file is created, edited or deleted.                                                                              |
| Mutation     | Drop the untracked content lines (or the `ls-files --others` read) from `treeFingerprint` in `harness/workspace-state/src/tree-state.ts`; the untracked case reds.                        |
| Verified     | read, 2026-12-11                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                    |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "moves for an untracked file, its
  content edit and its deletion"

### RISK-harness-workspace-state-25 — The coarse fingerprint stops reading a path git would quote

| Field        | Value                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                        |
| Failure      | The coarse fingerprint stops reading a path git would quote, so a quoted untracked file's bytes never enter the tree and the record covers one fewer file than the reviewer recomputes.               |
| Impact       | 3 (Moderate): the tree evidence under-covers the checkout for a quoted path; the mismatch surfaces only when the reviewer notices the fingerprint is blind.                                           |
| Likelihood   | 2 (Unlikely): the listing is `-z` today; the trigger is an edit that drops the flag so git's display text no longer resolves on disk.                                                                 |
| Tier         | medium                                                                                                                                                                                                |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                      |
| Red if       | `treeFingerprint()` throws, or returns the same value, when a quoted untracked path is created and edited.                                                                                            |
| Mutation     | Drop `-z` from the untracked listing in `untrackedPaths` (`harness/workspace-state/src/tree-state.ts`), so the quoted display text no longer resolves and the read throws; the quoted-path case reds. |
| Verified     | read, 2026-12-11                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "reads a path git would quote"

### RISK-harness-workspace-state-26 — The coarse fingerprint differs between two reads of an untouched tree

| Field        | Value                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                     |
| Failure      | The coarse fingerprint differs between two reads of an untouched tree, so every record's `tree` mismatches the Result check's recomputation and the reviewer chases phantom drift. |
| Impact       | 3 (Moderate): the Result check reports a tree-mismatch on every clean Result; the finding loses its meaning until the reader is fixed.                                             |
| Likelihood   | 2 (Unlikely): the digest is a pure function of the tree today; the trigger is an edit that mixes a per-call value in.                                                              |
| Tier         | medium                                                                                                                                                                             |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                   |
| Red if       | `treeFingerprint()` returns a different value on two reads of an untouched tree.                                                                                                   |
| Mutation     | Mix a per-call value (e.g., the current time) into `treeFingerprint`'s digest in `harness/workspace-state/src/tree-state.ts`; the self-comparison case reds.                       |
| Verified     | read, 2026-12-11                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                             |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "matches itself while the tree is
  untouched" (`treeFingerprint`)

### RISK-harness-workspace-state-27 — The per-path map differs between two reads of an untouched tree

| Field        | Value                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                     |
| Failure      | The per-path map differs between two reads of an untouched tree, so the gate's stored map and the audit's recomputation disagree for every path and every record reads as drifted. |
| Impact       | 4 (Major): a ticket cannot close on its own gate's record and a clean re-run does not help while the two halves disagree; the reviewer has to reconcile them by hand.              |
| Likelihood   | 2 (Unlikely): the digest is a pure function of the bytes today; the trigger is an edit that mixes a per-call value in.                                                             |
| Tier         | high                                                                                                                                                                               |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                   |
| Red if       | `treePaths()` returns a different map on two reads of an untouched tree.                                                                                                           |
| Mutation     | Mix a per-call value into `treePaths`'s digest in `harness/workspace-state/src/tree-state.ts`; the self-comparison case reds.                                                      |
| Verified     | read, 2026-12-11                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                             |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-paths.test.ts` — "matches itself while the
  tree is untouched" (`treePaths`)

### RISK-harness-workspace-state-28 — The drift comparison reports a path whose map matches the checkout

| Field        | Value                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                    |
| Failure      | The drift comparison reports a path whose map matches the checkout, so a clean record reads as drifted and a ticket cannot close on its own gate's record.        |
| Impact       | 4 (Major): every clean record is refused; only fixing the comparison recovers, and the reviewer has to reconcile by hand until then.                              |
| Likelihood   | 2 (Unlikely): the comparison is one filter and pinned today; the trigger is an edit that flips or widens it.                                                      |
| Tier         | high                                                                                                                                                              |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                  |
| Red if       | `treePathDrift` names a path for a stored map whose every digest matches the checkout.                                                                            |
| Mutation     | Flip the comparison in `treePathDrift` (map every path instead of the differing ones) in `harness/workspace-state/src/tree-state.ts`; the matching-map case reds. |
| Verified     | read, 2026-12-11                                                                                                                                                  |
| Status       | tested                                                                                                                                                            |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-path-drift.test.ts` — "returns no drift for
  a matching map"

### RISK-harness-workspace-state-29 — The untracked comparison returns no path for two maps that differ

| Field        | Value                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                |
| Failure      | `untrackedDrift` returns no path for two maps whose membership or digest differs, so the audit and the Result check read a drifted untracked record as clean. |
| Impact       | 4 (Major): a deliverable added or edited after the gate is admitted; the record is the review's only evidence, and a clean re-run is the only recovery.       |
| Likelihood   | 2 (Unlikely): the comparison is one filter and pinned today; the trigger is an edit that returns early or drops the filter.                                   |
| Tier         | high                                                                                                                                                          |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                              |
| Red if       | `untrackedDrift(stored, current)` returns an empty list for maps whose membership or digests differ.                                                          |
| Mutation     | Return `[]` from `untrackedDrift` in `harness/workspace-state/src/tree-state.ts`; the drift case reds.                                                        |
| Verified     | read, 2026-12-11                                                                                                                                              |
| Status       | tested                                                                                                                                                        |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-untracked-drift.test.ts` — "names a changed,
  a deleted and an added untracked path"

### RISK-harness-workspace-state-30 — The per-path digest stops following the file's bytes

| Field        | Value                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                     |
| Failure      | The per-path digest stops following the file's bytes (a cached or constant value), so the record the gate produced and the audit's fresh recomputation disagree and every record reads as drifted. |
| Impact       | 4 (Major): a ticket cannot close on its own gate's record and a clean re-run does not help while the two halves disagree; the reviewer has to reconcile them by hand.                              |
| Likelihood   | 1 (Remote): the digest helper is a direct read today; the trigger is a deliberate caching edit, not an ordinary path.                                                                              |
| Tier         | medium                                                                                                                                                                                             |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                   |
| Red if       | `treePaths()` returns the same map after a tracked file's content is edited.                                                                                                                       |
| Mutation     | Cache the first-read digest in `treePaths` or `fileDigest` (keyed on the path) in `harness/workspace-state/src/tree-state.ts`; the content-edit case reds.                                         |
| Verified     | read, 2026-12-11                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                             |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-paths.test.ts` — "moves for a content edit
  in an already-dirty tracked file, and back on revert" (`treePaths`)

### RISK-harness-workspace-state-31 — Untracked files enter the per-path map

| Field        | Value                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                      |
| Failure      | Untracked files enter the per-path map, so the outside `icons/` writer's churn reddens the audit's comparison for every record, for a reason unrelated to the code. |
| Impact       | 4 (Major): every record reads as drifted and no ticket can close until the map is tracked-only again; only fixing the listing recovers.                             |
| Likelihood   | 2 (Unlikely): the map is built from tracked `ls-files` today; the trigger is an edit that folds in the untracked listing.                                           |
| Tier         | high                                                                                                                                                                |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                    |
| Red if       | `treePaths()` gains or loses a key when an untracked file is created, edited or deleted.                                                                            |
| Mutation     | Build `treePaths` from `untrackedPaths(root)` instead of the tracked listing in `harness/workspace-state/src/tree-state.ts`; the untracked case reds.               |
| Verified     | read, 2026-12-11                                                                                                                                                    |
| Status       | tested                                                                                                                                                              |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-paths.test.ts` — "does not move when an
  untracked file is created, edited or deleted"

### RISK-harness-workspace-state-32 — A tree-reading primitive reads the calling directory instead of the root it was given

| Field        | Value                                                                                                                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                   |
| Failure      | A tree-reading primitive ignores the root it was given and reads the calling process's own directory, so a caller that passes a checkout's root records or compares the wrong tree.                                                                                              |
| Impact       | 4 (Major): the record or the drift comparison describes a tree the caller never named; every finding is void until the reader is fixed.                                                                                                                                          |
| Likelihood   | 1 (Remote): the shipped CLIs pass the default root today, so the failure needs a foreign-root caller and a developer edit that drops the parameter.                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                           |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                                                                                 |
| Red if       | `treePaths()`, `changedFiles()`, `treeFingerprint()`, `treeReport()`, `fileMtime()` or `treePathDrift()` returns the calling directory's tree for the `root` it was given.                                                                                                       |
| Mutation     | Drop the `root` argument in `treePaths`, `changedFiles`, `treeFingerprint`, `treeReport`, `fileMtime` or `treePathDrift` (`fileDigest(file, root)` at `tree-state.ts:230`, read `process.cwd()` instead) in `harness/workspace-state/src/tree-state.ts`; the six root cases red. |
| Verified     | read, 2026-12-14                                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                           |

The six primitives the row pins — `treeFingerprint`, `treePaths`, `treeReport`, `changedFiles`,
`fileMtime` and `treePathDrift` — are each pinned by their own "reads the root it is given" case.

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-default-root.test.ts` — "reads the root it
  is given" (`treeFingerprint`)
- unit — `harness/workspace-state/tests/unit/tree-state-default-root.test.ts` — "reads the root it
  is given" (`treePaths`)
- unit — `harness/workspace-state/tests/unit/tree-state-report.test.ts` — "reads the root it is
  given" (`treeReport`)
- unit — `harness/workspace-state/tests/unit/tree-state-changed-files.test.ts` — "reads the root it
  is given" (`changedFiles`)
- unit — `harness/workspace-state/tests/unit/tree-state-default-root.test.ts` — "reads the root it
  is given" (`fileMtime`)
- unit — `harness/workspace-state/tests/unit/tree-state-default-root.test.ts` — "reads the root it
  is given" (`treePathDrift`)

### RISK-harness-workspace-state-33 — A record without the map reads as drifted

| Field        | Value                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                        |
| Failure      | A record without the per-path map reads as drifted instead of history, so every pre-map record the audit touches is refused.                                          |
| Impact       | 3 (Moderate): the audit refuses an old record and the reviewer must hand-adjudicate or re-run the gate; a fresh run writes a record with the map.                     |
| Likelihood   | 2 (Unlikely): the guard is one line and pinned today; the trigger is an edit that returns a finding for a stored value that is not a path map.                        |
| Tier         | medium                                                                                                                                                                |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                      |
| Red if       | `treePathDrift` returns a non-empty list for a stored value that is not a path map.                                                                                   |
| Mutation     | Return a sentinel path for a stored value that is not a path map in `treePathDrift` (`harness/workspace-state/src/tree-state.ts`); the missing/invalid-map case reds. |
| Verified     | read, 2026-12-11                                                                                                                                                      |
| Status       | tested                                                                                                                                                                |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-path-drift.test.ts` — "ignores a missing or
  invalid map"

### RISK-harness-workspace-state-34 — The coarse fingerprint stops witnessing the staged/unstaged split

| Field        | Value                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                          |
| Failure      | The coarse fingerprint stops hashing the status text, so a sibling's stage between the gate and the check no longer moves the record's `tree` and the Result check's tree-mismatch finding goes silent. |
| Impact       | 3 (Moderate): the Result check loses its only signal for a staged change; the reviewer adjudicates by hand and fixing the reader is the recovery.                                                       |
| Likelihood   | 2 (Unlikely): the status read is the first of the pinned parts; the trigger is an edit that drops it.                                                                                                   |
| Tier         | medium                                                                                                                                                                                                  |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                        |
| Red if       | `treeFingerprint()` for the fixture state is not the value the status text plus both diffs and the untracked content line produce.                                                                      |
| Mutation     | Drop the `git status --porcelain` read from `treeFingerprint`'s parts in `harness/workspace-state/src/tree-state.ts`; the literal case reds.                                                            |
| Verified     | read, 2026-12-11                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                  |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state.test.ts` — "hashes the untracked content
  line at full sha256 width"

### RISK-harness-workspace-state-35 — An agent_memory write moves the working-tree fingerprint

| Field        | Value                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                |
| Failure      | An `agent_memory` write moves the record's `tree`/`treePaths`/`untracked`, staling every live record and blocking another role's close.                                                       |
| Impact       | 4 (Major): every live gate record goes stale on a memory write and another role's ticket cannot close until its gate is re-run; only restoring the pathspec recovers.                         |
| Likelihood   | 2 (Unlikely): the producer pathspec excludes memory today; the trigger is an edit that drops it from one read.                                                                                |
| Tier         | high                                                                                                                                                                                          |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                              |
| Red if       | A write, edit or staged change under `agent_memory/` moves `treeFingerprint()`, `treePaths()` or `treeReport()`.                                                                              |
| Mutation     | Empty `MEMORY_EXCLUSION` (drop the `:(exclude)agent_memory/**` pathspec) in `harness/workspace-state/src/tree-state.ts:42`; the tracked, staged, untracked and per-path-map memory cases red. |
| Verified     | read, 2026-12-30                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                        |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-agent-memory.test.ts` — "ignores a tracked
  memory edit"
- unit — `harness/workspace-state/tests/unit/tree-state-agent-memory.test.ts` — "ignores a staged
  memory edit"
- unit — `harness/workspace-state/tests/unit/tree-state-agent-memory.test.ts` — "ignores an
  untracked memory file"
- unit — `harness/workspace-state/tests/unit/tree-state-agent-memory.test.ts` — "keeps agent_memory
  out of the per-path map"

### RISK-harness-workspace-state-36 — The fingerprint-exclusion predicate misclassifies a path

| Field        | Value                                                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                          |
| Failure      | `isFingerprintExcluded` returns true for a path that is not under `agent_memory/`, so the added-path drift check skips a non-memory file written after the record and the Result certifies bytes the gate never proved.                                 |
| Impact       | 4 (Major): an added file after the gate is admitted as clean history; recovery needs a fresh gate run and manual adjudication.                                                                                                                          |
| Likelihood   | 1 (Remote): the predicate is three small lines and pinned today; the trigger is a developer edit to its prefix/normalization plus a path that merely shares the `agent_memory` prefix.                                                                  |
| Tier         | medium                                                                                                                                                                                                                                                  |
| Requirements | `REQ-harness-workspace-state-01`                                                                                                                                                                                                                        |
| Red if       | `isFingerprintExcluded` returns true for a path outside `agent_memory/`, such as `agent_memory-archive/build.md` or a bare `agent_memory`.                                                                                                              |
| Mutation     | Drop the trailing slash in `isFingerprintExcluded`'s `startsWith('agent_memory/')` check to `startsWith('agent_memory')` (`harness/workspace-state/src/tree-state.ts:52`); the predicate case reds at its `.toBe(false)` assertions at lines 39 and 42. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                  |

**Tests**

- unit — `harness/workspace-state/tests/unit/tree-state-agent-memory.test.ts` — "matches only paths
  under agent_memory"
