import { defineNodeToolBuild } from '@repo/harness-node-tool-build';
import { defineConfig } from 'tsdown';

/**
 * The product scaffolder's CLI entry at `tools/dist/builder-scaffold.js`. `template-builder/` is a
 * runtime asset beside `src/`, so the bundle consults it from the package root rather than carrying
 * a copy.
 */
export default defineConfig(
    defineNodeToolBuild({
        outDir: '../../tools/dist',
        entries: { 'builder-scaffold': 'src/builder-scaffold.ts' },
    })
);
