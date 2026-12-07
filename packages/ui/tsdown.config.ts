import { defineConfig } from 'tsdown';

/**
 * The component harnesses' bundle — the ONLY build this package has.
 *
 * `@repo/ui` is a JIT TypeScript package (bundlers compile it at build time), which a browser cannot
 * do, so the harnesses under `tests/e2e/` are bundled here — one entry per component, each with its
 * own page. Deliberately NOT `defineWebBuild`: that renders the shared app shell, i.e. the full GUI,
 * and a package suite exists to test one component.
 *
 * The harness also needs the page and the shared chrome sheets beside the bundle, because the
 * popover's sizes, borders and track gradients come from them. They arrive as `copy` entries here:
 * a package harness has no `build:done` hook, so `copy` is their only writer and the npm script
 * stays one word. The app build is different — `defineWebBuild`'s hook owns its `styles.css` and
 * fonts.
 */
export default defineConfig({
    entry: [
        'tests/e2e/harness.ts',
        'tests/e2e/inline-harness.ts',
        'tests/e2e/gesture-harness.ts',
        'tests/e2e/export-harness.ts',
        'tests/e2e/chrome-harness.ts',
    ],
    format: ['esm'],
    platform: 'browser',
    target: 'esnext',
    outDir: 'dist/e2e',
    clean: true,
    minify: true,
    copy: [
        { from: 'tests/e2e/index.html', to: 'dist/e2e' },
        { from: 'tests/e2e/inline.html', to: 'dist/e2e' },
        { from: 'tests/e2e/gesture.html', to: 'dist/e2e' },
        { from: 'tests/e2e/export.html', to: 'dist/e2e' },
        { from: 'tests/e2e/chrome.html', to: 'dist/e2e' },
        // The stylesheets a component suite cannot do without: every geometry assertion is
        // computed against them. The same three sheets, in the same order, the apps concatenate.
        { from: '../styles/src/chrome/base.css', to: 'dist/e2e' },
        { from: '../styles/src/chrome/color-picker.css', to: 'dist/e2e' },
        { from: '../styles/src/chrome/inline-editor.css', to: 'dist/e2e' },
    ],
    dts: false,
    sourcemap: false,
});
