import { defineNodeToolBuild, HARNESS_OUT_DIR } from '@repo/harness-node-tool-build';
import { defineConfig } from 'tsdown';

/**
 * The generic template renderer's CLI entry, one ESM bundle at `harness/dist/scaffold.js`. The
 * library entry is the package export; this CLI renders a template directory from the command line.
 */
export default defineConfig(
    defineNodeToolBuild({
        entries: { scaffold: 'src/scaffold.ts' },
        outDir: HARNESS_OUT_DIR,
    })
);
