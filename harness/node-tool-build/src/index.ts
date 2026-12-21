import type { UserConfig } from 'tsdown';

/**
 * The one shared output folder for every `harness/*` CLI bundle, as a path relative to a
 * `harness/<member>/` package cwd — tsdown resolves `outDir` against the package cwd. A harness
 * config that shares `harness/dist/` passes this to {@link defineNodeToolBuild}; `harness/dist/`
 * sits outside the workspace package globs.
 */
export const HARNESS_OUT_DIR = '../../harness/dist';

/**
 * Options for {@link defineNodeToolBuild}.
 */
export interface NodeToolBuildOptions {
    /**
     * Map of entry name to package-relative source file, e.g. `{ cli: 'src/cli.ts' }`. Each key is
     * the emitted bundle's file name without extension.
     */
    readonly entries: Readonly<Record<string, string>>;
    /**
     * Package-relative output directory. Defaults to `dist`; a config sharing `harness/dist/` passes
     * {@link HARNESS_OUT_DIR}.
     */
    readonly outDir?: string;
}

/**
 * Node CLI bundle: one self-contained ESM bundle per `entries` key at `<outDir>/<key>.js`, with no
 * content hash in the entry name.
 *
 * Stable names let a built CLI spawn a sibling by name, and let concurrent builds share one output
 * folder safely: every config has `clean: false`, so a build overwrites only its own files and never
 * deletes another entry or one a live process is loading. The cost is a stale file left by a removed
 * entry; it is inert (no script names it) and pruned by deleting the output folder while no build
 * runs. `tsdown` does not typecheck; `tsc --noEmit` stays the typecheck.
 *
 * Returns one tsdown config per entry. Rolldown rejects `codeSplitting: false` for more than one
 * input, and a shared chunk would leave `main()` outside the entry file, so each entry is built on
 * its own and copies the modules it shares. Each caller wraps the array in tsdown's own
 * `defineConfig` so the documented entry shape stays visible at the call site.
 */
export function defineNodeToolBuild(options: NodeToolBuildOptions): UserConfig[] {
    return Object.entries(options.entries).map(([key, sourceFile]) => ({
        entry: { [key]: sourceFile },
        format: 'esm',
        outDir: options.outDir ?? 'dist',
        platform: 'node',
        target: 'node22',
        minify: false,
        dts: false,
        clean: false,
        // Rolldown's only splitting switch; rejected for multiple inputs, hence one config per key.
        outputOptions: { codeSplitting: false },
        // Stable `.js` entry files even in a `"type": "module"` package: a sibling spawns
        // `<outDir>/<entry>.js` by name, so the extension cannot depend on the package type.
        outExtensions: () => ({ js: '.js' }),
    }));
}
