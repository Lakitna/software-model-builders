# Requirements - harness-node-tool-build

### REQ-harness-node-tool-build-01 — A Node CLI build emits stable ESM bundles

- `defineNodeToolBuild({ entries, outDir })` returns one self-contained tsdown config per entry,
  each emitting one ESM bundle at `<outDir>/<key>.js` for Node 22, unminified and without type
  declarations, with code splitting off and `clean: false` on every config. The `.js` extension is
  fixed, not content-hashed, so a built CLI can spawn a sibling by name.
- `HARNESS_OUT_DIR` (`../../harness/dist`) is the shared harness output folder. A build config
  passes its own `outDir`; the factory never cleans it, because a clean would delete another entry
  or one a live process is loading. The trade-off is a stale file left by a removed entry, pruned by
  deleting the output folder while no build runs.
