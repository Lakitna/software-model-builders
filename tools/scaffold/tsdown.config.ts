import { defineNodeToolBuild } from '@repo/harness-node-tool-build';
import { defineConfig } from 'tsdown';

/**
 * The scaffolder's CLI entry, one ESM bundle at the stable `tools/dist/create-builder.js` the root
 * `create` script runs. `template-builder/` is a runtime asset beside `src/`, so the bundle
 * consults it from the package root rather than carrying a copy.
 */
export default defineConfig(
    defineNodeToolBuild({
        outDir: '../../tools/dist',
        entries: { 'create-builder': 'src/create-builder.ts' },
    })
);
