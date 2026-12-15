import { defineNodeToolBuild, TOOLS_OUT_DIR } from '@repo/build-config';
import { defineConfig } from 'tsdown';

/**
 * The board's CLI entry, one ESM bundle at the stable `tools/dist/cli.js` the root `board` script
 * runs. The scoped `build:cli` builds this entry into the shared `tools/dist/` folder; no build
 * cleans that folder, so a live gate's build never deletes `cli.js`.
 */
export default defineConfig(
    defineNodeToolBuild({ entries: { cli: 'src/cli.ts' }, outDir: TOOLS_OUT_DIR })
);
