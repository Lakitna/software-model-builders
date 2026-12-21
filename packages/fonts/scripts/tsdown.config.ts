import { defineNodeToolBuild } from '@repo/harness-node-tool-build';
import path from 'node:path';
import { defineConfig } from 'tsdown';

/**
 * The font generator's CLI entry, one ESM bundle at the stable `scripts/dist/build-font.js` that
 * `build:fonts` runs. `src/fonts/` and `src/fonts.generated.ts` are runtime assets beside `src/`
 * and `scripts/dist/`, so the bundle resolves them from the package root rather than carrying a
 * copy.
 *
 * This config sits in `scripts/`, so `cwd` points tsdown at the package root and its entry and
 * `outDir` stay package-relative (`scripts/build-font.ts` → `scripts/dist/build-font.js`).
 */
export default defineConfig(
    defineNodeToolBuild({
        entries: { 'build-font': 'scripts/build-font.ts' },
        outDir: 'scripts/dist',
    }).map((config) => Object.assign(config, { cwd: path.resolve(import.meta.dirname, '..') }))
);
