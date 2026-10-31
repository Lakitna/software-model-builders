import { defineConfig } from 'tsdown';

/**
 * The markup harness bundle — the package's only build. `@repo/svg` is JIT TypeScript, which a
 * browser cannot load, so the DOM primitives' suite needs them bundled beside its page (the same
 * reason `packages/ui` bundles its component harnesses). Deliberately not `defineWebBuild`: that
 * renders an app shell, and this page is a blank document with one SVG in it.
 */
export default defineConfig({
    entry: ['tests/e2e/markup-harness.ts'],
    format: ['esm'],
    platform: 'browser',
    target: 'esnext',
    outDir: 'dist/e2e',
    clean: true,
    minify: true,
    copy: [{ from: 'tests/e2e/index.html', to: 'dist/e2e' }],
    dts: false,
    sourcemap: false,
});
