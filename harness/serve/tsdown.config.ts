import { defineNodeToolBuild, HARNESS_OUT_DIR } from '@repo/harness-node-tool-build';
import { defineConfig } from 'tsdown';

/**
 * The static server's CLI entry at the stable `harness/dist/serve.js`: the one entry the suites
 * and `pnpm serve` spawn, and `createServeCommand()` in `@repo/harness-test-config` resolves it by
 * path.
 */
export default defineConfig(
    defineNodeToolBuild({
        entries: { serve: 'src/serve.ts' },
        outDir: HARNESS_OUT_DIR,
    })
);
