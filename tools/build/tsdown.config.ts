import { defineNodeToolBuild, TOOLS_OUT_DIR } from '@repo/build-config';
import { defineConfig } from 'tsdown';

/**
 * The site build family's CLI entries, one ESM bundle per sibling at a stable
 * `tools/dist/<name>.js`: `assemble-site` writes the deployable site, `serve` is the one static
 * server the suites and `pnpm serve` spawn, and `verify-build` / `audit-css` are the `verify:dist` /
 * `deadcss` proofs. The table-driven `entries` keeps the real CLI list in one place.
 */
export default defineConfig(
    defineNodeToolBuild({
        outDir: TOOLS_OUT_DIR,
        entries: {
            'assemble-site': 'src/assemble-site.ts',
            serve: 'src/serve.ts',
            'verify-build': 'src/verify-build.ts',
            'audit-css': 'src/audit-css.ts',
        },
    })
);
