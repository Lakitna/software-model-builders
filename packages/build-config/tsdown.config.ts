import { defineNodeToolBuild } from '@repo/harness-node-tool-build';
import { defineConfig } from 'tsdown';

/**
 * The product build family's CLI entries, one ESM bundle per sibling at
 * `packages/build-config/dist/<name>.js`: `assemble-site` writes the deployable site,
 * `verify-build` is the `verify:dist` output-contract proof and `audit-css` is the `deadcss`
 * proof. The static server lives in `@repo/harness-serve` and the web-build factory stays in
 * `src/tsdown.ts`. The table-driven `entries` keeps the real CLI list in one place.
 */
export default defineConfig(
    defineNodeToolBuild({
        outDir: 'dist',
        entries: {
            'assemble-site': 'src/assemble-site.ts',
            'verify-build': 'src/verify-build.ts',
            'audit-css': 'src/audit-css.ts',
        },
    })
);
