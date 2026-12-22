import { isBuiltin } from 'node:module';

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
 * content hash in the entry name and every runtime dependency inlined.
 *
 * The shared output folder sits outside the member's package subtree, so Node resolves a bare
 * externalised import from `<outDir>`'s `node_modules` chain and never sees the member's
 * `node_modules/<dep>`. The factory therefore bundles every bare package specifier (`deps.alwaysBundle`)
 * and leaves only Node builtins (`node:module`'s `isBuiltin`), relative, absolute and virtual ids
 * external, so a built CLI loads from `harness/dist/` or `tools/dist/` with no member
 * `node_modules` beside it.
 *
 * Stable names let a built CLI spawn a sibling by name, and let concurrent builds share one output
 * folder safely: every config has `clean: false`, so a build overwrites only its own files and never
 * deletes another entry or one a live process is loading. The cost is a stale file left by a removed
 * entry; it is inert (no script names it) and pruned by deleting the output folder while no build
 * runs. `tsdown` does not typecheck; `tsrs --noEmit` stays the typecheck.
 *
 * Returns one tsdown config per entry. Rolldown rejects `codeSplitting: false` for more than one
 * input, and a shared chunk would leave `main()` outside the entry file, so each entry is built on
 * its own and copies the modules it shares. Each caller wraps the array in tsdown's own
 * `defineConfig` so the documented entry shape stays visible at the call site.
 */
const RE_PACKAGE_SPECIFIER = /^(?:@[a-z0-9-][a-z0-9-._]*\/)?[a-z0-9-][a-z0-9-._]*(?:\/|$)/u;

/**
 * A bare npm package specifier, optionally with a subpath, that is not a Node builtin (`fs`,
 * `node:fs`), a relative or absolute path, or a virtual/internal id (`\0…`, `#…`, `data:…`).
 * `deps.alwaysBundle` hands the same matcher to every import, builtins included, so the exclusions
 * keep Node's own modules external instead of trying to bundle them.
 */
function isRuntimePackage(id: string): boolean {
    return (
        !id.startsWith('\0') &&
        !id.startsWith('#') &&
        !id.startsWith('data:') &&
        !isBuiltin(id) &&
        RE_PACKAGE_SPECIFIER.test(id)
    );
}

export function defineNodeToolBuild(options: NodeToolBuildOptions): UserConfig[] {
    return Object.entries(options.entries).map(([key, sourceFile]) => ({
        entry: { [key]: sourceFile },
        format: 'esm',
        deps: { alwaysBundle: isRuntimePackage, onlyBundle: false },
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
