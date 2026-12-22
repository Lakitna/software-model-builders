import { defineNodeToolBuild } from '@repo/harness-node-tool-build';
import { defineConfig } from 'tsdown';

/**
 * The site-build CLI entries, one ESM bundle per sibling at `../../tools/dist/<name>.js`:
 * `assemble-site` writes the deployable site and `verify-build` is the `verify:dist`
 * output-contract proof. The factory keeps `clean: false`, so concurrent tool builds never delete a
 * live entry from the shared folder.
 */
export default defineConfig(
    defineNodeToolBuild({
        entries: {
            'assemble-site': 'src/assemble-site.ts',
            'verify-build': 'src/verify-build.ts',
        },
        outDir: '../../tools/dist',
    })
);
