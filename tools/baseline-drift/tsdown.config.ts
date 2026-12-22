import { defineNodeToolBuild } from '@repo/harness-node-tool-build';
import { defineConfig } from 'tsdown';

/**
 * The product baseline-drift CLI entry at `../../tools/dist/verify-baseline-drift.js`: the
 * `verify:baselines` proof. The factory keeps `clean: false`, so concurrent tool builds never delete
 * a live entry from the shared folder.
 */
export default defineConfig(
    defineNodeToolBuild({
        entries: { 'verify-baseline-drift': 'src/verify-baseline-drift.ts' },
        outDir: '../../tools/dist',
    })
);
