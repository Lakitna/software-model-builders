import { defineConfig } from 'tsdown';

/**
 * The component harness' bundle — the ONLY build this package has.
 *
 * `@repo/ui` is a JIT TypeScript package (bundlers compile it at build time), which a browser cannot
 * do, so the harness under `tests/e2e/` is bundled here. Deliberately NOT `defineWebBuild`: that
 * renders the shared app shell, i.e. the full GUI, and a package suite exists to test one component.
 *
 * `build:e2e` (package.json) copies `index.html` and the shared chrome sheet beside the bundle, so
 * `scripts/serve.mjs` can serve `dist/e2e` exactly like it serves an app's `dist/web`.
 * The harness also needs the page and the shared chrome sheet beside the bundle, because the popover's
 * sizes, borders and track gradients come from `chrome.css`. Those are `copy` entries here — the same
 * idiom `@repo/build-config` uses for an app's own sheet and fonts — so the npm script stays one word.
 */
export default defineConfig({
    entry: ['tests/e2e/harness.ts'],
    format: ['esm'],
    platform: 'browser',
    target: 'esnext',
    outDir: 'dist/e2e',
    clean: true,
    minify: true,
    copy: [
        { from: 'tests/e2e/index.html', to: 'dist/e2e' },
        // The one stylesheet a component suite cannot do without: every geometry assertion is
        // computed against it.
        { from: '../styles/src/chrome.css', to: 'dist/e2e' },
    ],
    dts: false,
    sourcemap: false,
});
