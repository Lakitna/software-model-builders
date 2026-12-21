import { defineNodeToolBuild } from '@repo/harness-node-tool-build';
import { defineConfig } from 'tsdown';

/**
 * The gate's CLI entries, one ESM bundle per sibling at a stable `tools/dist/<name>.js`: a built
 * `gate` spawns `pnpm verify` / `pnpm test` by script name, and the docs invoke each entry through
 * its `pnpm` script. The table-driven `entries` keeps the real CLI list in one place.
 */
export default defineConfig(
    defineNodeToolBuild({
        outDir: '../../tools/dist',
        entries: {
            gate: 'src/gate.ts',
            'gate-tree': 'src/gate-tree.ts',
            'wait-for-gate': 'src/wait-for-gate.ts',
            verify: 'src/verify.ts',
            'verify-encoding': 'src/verify-encoding.ts',
            'verify-baseline-drift': 'src/verify-baseline-drift.ts',
            'verify-risks': 'src/verify-risks.ts',
            'verify-references': 'src/verify-references.ts',
            'check-result': 'src/check-result.ts',
            'scaffold-result': 'src/scaffold-result.ts',
        },
    })
);
