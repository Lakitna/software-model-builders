# Requirements — harness-workspace-state

### REQ-harness-workspace-state-01 — One owner for the git and working-tree primitives

- `@repo/harness-workspace-state` exports exactly eight primitives — `readGitExact`,
  `treeFingerprint`, `treePaths`, `treeReport`, `changedFiles`, `treePathDrift`, `untrackedDrift`
  and `fileMtime` — plus the fingerprint-exclusion predicate `isFingerprintExcluded` through
  `src/index.ts`; no other symbol leaves the package.
- The git-reading primitives take a root defaulting to `process.cwd()` and read NUL-separated path
  lists so a quoted path is the file on disk; `untrackedDrift` is the pure comparison of two
  untracked maps, taking a stored map and the current one and running no git.
- A digest is sha256 of the working-tree bytes, lowercase hex, first 12 characters; a tracked path
  absent or unreadable on disk is `null`, so a deletion is still a comparison the audit can notice.
- `readGitExact` throws on a failed git call, so a caller refuses to record a fingerprint that
  proves nothing rather than hashing an empty string.
- The fingerprint's path set deliberately excludes `agent_memory/**` at the producer, so a memory
  write never moves `tree`, `treePaths` or `untracked`; `changedFiles` still names it. The
  exclusion's predicate `isFingerprintExcluded` is the one match consumers use to skip excluded
  paths outside a stored-map comparison (`check-result`'s added-path detection), so a post-record
  memory write stays clean while a non-memory new file still blocks.
