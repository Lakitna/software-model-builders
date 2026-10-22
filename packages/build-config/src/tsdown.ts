import CleanCSS from 'clean-css';
import { minify as minifyHtml } from 'html-minifier-terser';
import { readFile, writeFile } from 'node:fs/promises';
import type { UserConfig } from 'tsdown';

/**
 * Options for {@link defineWebBuild}. Phase 1 keeps this a **pass-through** of the pipeline both
 * source repos already run (PLAN.md §6.7): shared-CSS inlining lands in a later phase, not here.
 */
export interface WebBuildOptions {
    /**
     * App-relative entry module. Defaults to `src/index.ts`.
     */
    readonly entry?: string;
    /**
     * Name of the emitted bundle (without extension). `model-test-pyramid` / `model-shift-left-right`
     * today (owner rename at Phase 1); each app's `src/index.html` must load the bundle by this name.
     */
    readonly outName?: string;
}

/**
 * Minify the static assets that `copy` drops next to the web bundle (HTML + CSS).
 * Registered on tsdown's `build:done` hook, which fires after the bundle is
 * written and the copied files are on disk — in build and watch mode alike.
 *
 * Minifier settings are exactly the ones both source repos shipped (C1): `collapseWhitespace`,
 * `conservativeCollapse`, `removeComments`, `removeOptionalTags` for HTML; clean-css `level: 1`.
 */
async function minifyStaticAssets(directory = 'dist/web'): Promise<void> {
    const cssPath = `${directory}/styles.css`;
    await writeFile(
        cssPath,
        new CleanCSS({ level: 1 }).minify(await readFile(cssPath, 'utf8')).styles
    );
    const htmlPath = `${directory}/index.html`;
    await writeFile(
        htmlPath,
        await minifyHtml(await readFile(htmlPath, 'utf8'), {
            collapseWhitespace: true,
            conservativeCollapse: true, // keep one space where whitespace is semantic
            removeComments: true,
            removeOptionalTags: true,
        })
    );
}

/**
 * Web app bundle: `src/index.ts` -> `dist/web/<outName>.js` (ES module, minified).
 * Static assets are copied to `dist/web` (and watched in watch mode); the copied
 * HTML/CSS are minified afterwards via the `build:done` hook.
 *
 * Returns a plain tsdown config object; each app wraps it in tsdown's own `defineConfig` so the
 * tool's documented entry shape stays visible at the call site.
 */
export function defineWebBuild(options: WebBuildOptions = {}): UserConfig {
    const entry = options.entry ?? 'src/index.ts';
    const outName = options.outName ?? 'app';
    const outDirectory = 'dist/web';
    return {
        entry: { [outName]: entry },
        format: 'esm',
        outDir: outDirectory,
        platform: 'browser',
        target: 'esnext',
        minify: true,
        // clean: true is the default and empties dist/web before each build
        copy: [
            { from: 'src/index.html', to: outDirectory },
            { from: 'src/styles.css', to: outDirectory },
            // Font files are owned by @repo/fonts (Phase 2.2, PLAN.md §6.3); every app sits at
            // the same workspace depth, so this site-relative glob is stable. C2: fonts are the
            // one exception to the 3-file contract and ship per builder.
            { from: '../../packages/fonts/src/fonts/*.woff2', to: `${outDirectory}/fonts` },
        ],
        hooks: {
            'build:done': () => minifyStaticAssets(outDirectory),
        },
    };
}
