import { defineNodeToolBuild, HARNESS_OUT_DIR } from '@repo/harness-node-tool-build';
import { defineConfig } from 'tsdown';

/**
 * The board's CLI entry, one ESM bundle at the stable `harness/dist/cli.js` the root `board`
 * script runs. The scoped `build:cli` builds this entry into the shared `harness/dist/` folder; no
 * build cleans that folder, so a live gate's build never deletes `cli.js`.
 */
export default defineConfig(
    defineNodeToolBuild({ entries: { cli: 'src/cli.ts' }, outDir: HARNESS_OUT_DIR })
);
