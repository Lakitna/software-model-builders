import CleanCSS from 'clean-css';
import { minify as minifyHtml } from 'html-minifier-terser';
import { readFile, writeFile } from 'node:fs/promises';
import type { UserConfig } from 'tsdown';

/**
 * Options for {@link defineWebBuild}.
 */
export interface WebBuildOptions {
    /**
     * App-relative entry module. Defaults to `src/index.ts`.
     */
    readonly entry?: string;
    /**
     * Name of the emitted bundle (without extension).
     * Each app's `src/index.html` loads the bundle by this name.
     */
    readonly outName?: string;
    /**
     * App-relative path to the shared chrome stylesheet, if this app uses one. It is concatenated
     * **before** the app's own `styles.css`, so an app rule of equal specificity still wins.
     *
     * Watch-mode caveat: `tsdown -w` copies `src/` only, so a change to the shared sheet needs a
     * restart. Every normal build picks it up.
     */
    readonly chromeStyles?: string;
}

/**
 * Minify the static assets that `copy` drops next to the web bundle (HTML + CSS).
 * Registered on tsdown's `build:done` hook, which fires after the bundle is
 * written and the copied files are on disk — in build and watch mode alike.
 *
 * Minifier settings: `collapseWhitespace`, `conservativeCollapse`, `removeComments`,
 * `conservativeCollapse`, `removeComments`, `removeOptionalTags` for HTML; clean-css `level: 1`.
 */
async function minifyStaticAssets(directory = 'dist/web', chromeStyles?: string): Promise<void> {
    const cssPath = `${directory}/styles.css`;
    const appStyles = await readFile(cssPath, 'utf8');
    // Shared chrome first, app rules second: a same-specificity app rule keeps winning, exactly as
    // it did when both sheets were one file.
    const css =
        chromeStyles === undefined
            ? appStyles
            : `${await readFile(chromeStyles, 'utf8')}\n${appStyles}`;
    await writeFile(cssPath, new CleanCSS({ level: 1 }).minify(css).styles);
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
            // Fonts are owned by @repo/fonts; every app sits at the same workspace depth, so this
            // site-relative glob is stable. This copy exists for the standalone dev server
            // (`serve:web`, the e2e suites) where the app is the document root — the assembled site
            // drops it and ships `packages/fonts/src/fonts` once, as `dist/fonts/`, because the
            // bundle asks for `../fonts/…`.
            { from: '../../packages/fonts/src/fonts/*.woff2', to: `${outDirectory}/fonts` },
        ],
        hooks: {
            'build:done': async () => minifyStaticAssets(outDirectory, options.chromeStyles),
        },
    };
}
