import { defineNodeToolBuild } from '@repo/harness-node-tool-build';
import { defineConfig } from 'tsdown';

/**
 * The dead-CSS audit CLI entry at `../../tools/dist/audit-css.js`. Its declarations stay beside
 * the source at the package root and are resolved from there, never copied into the output folder.
 * The factory keeps `clean: false`, so concurrent tool builds never delete a live entry, and bundles
 * runtime dependencies such as `purgecss` into the entry so the shared `tools/dist/` folder
 * resolves no member's `node_modules`.
 */
const configs = defineNodeToolBuild({
    entries: { 'audit-css': 'src/audit-css.ts' },
    outDir: '../../tools/dist',
});

export default defineConfig(configs);
