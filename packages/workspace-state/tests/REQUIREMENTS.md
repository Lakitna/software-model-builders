# Requirements — pkg-workspace-state

### REQ-pkg-workspace-state-01 — One owner for the git and working-tree primitives

- `@repo/workspace-state` exports exactly six primitives — `readGitExact`, `treeFingerprint`,
  `treePaths`, `changedFiles`, `treePathDrift` and `fileMtime` — through `src/index.ts`; no other
  symbol leaves the package.
- Each takes a root defaulting to `process.cwd()`, runs the same git commands, and reads
  NUL-separated path lists so a quoted path is the file on disk.
- A digest is sha256 of the working-tree bytes, lowercase hex, first 12 characters; a tracked path
  absent or unreadable on disk is `null`, so a deletion is still a comparison the audit can notice.
- `readGitExact` throws on a failed git call, so a caller refuses to record a fingerprint that
  proves nothing rather than hashing an empty string.
