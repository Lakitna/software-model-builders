import CleanCSS from 'clean-css';
import { minify as minifyHtml } from 'html-minifier-terser';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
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
     * App-relative paths to the shared stylesheets, in load order (e.g. `tokens.css`, then the
     * three sheets under `packages/styles/src/chrome/`). They are concatenated **before** the app's
     * own `styles.css`, so an app rule of equal specificity still wins.
     *
     * Watch-mode caveat: `tsdown -w` copies `src/` only, so a change to a shared sheet needs a
     * restart. Every normal build picks it up.
     */
    readonly chromeStyles?: readonly string[];
    /**
     * The shared app shell. When given, `dist/web/index.html` is generated from this template
     * instead of being copied from `src/`, so the markup around the canvas exists once.
     */
    readonly shell?: ShellOptions;
}

/**
 * The tokens every app fills itself. Typed, so a typo (`TITEL`) or a missing entry fails
 * `tsc` instead of shipping a page whose `<title>` is empty.
 */
export const SHELL_VALUE_KEYS = [
    'TITLE',
    'DESCRIPTION',
    'STYLE_BUTTON_TITLE',
    'THEME_LABEL',
    'SHARE_BUTTON_TITLE',
    'TOOLBAR_LABEL',
    'CANVAS_ID',
    'CANVAS_LABEL',
    'PNG_FILE',
    'SVG_FILE',
    'BUNDLE',
] as const;

export type ShellValueKey = (typeof SHELL_VALUE_KEYS)[number];

/**
 * Placeholders the shell renders from `exportOptions` — a builder never writes these.
 */
export const SHELL_OPTION_KEYS = ['PNG_OPTIONS', 'SVG_OPTIONS'] as const;

/**
 * An extra, per-format export control rendered into both export dialogs — data, not markup.
 */
export interface ExportOption {
    /**
     * Stable id. The dialog reads the input as `${format}-${id}` and tags it
     * `data-export-option="${id}"`, so code can read every option generically.
     */
    readonly id: string;
    /**
     * Visible label.
     */
    readonly label: string;
    /**
     * Whether the checkbox starts checked. Defaults to `true`.
     */
    readonly checkedByDefault?: boolean;
}

export interface ShellOptions {
    /**
     * App-relative path to the shared template, e.g.
     * `'../../packages/ui/src/app-shell.html'`.
     */
    readonly template: string;
    /**
     * Values for the template's `{{TOKEN}}` placeholders — one per {@link SHELL_VALUE_KEYS} entry,
     * enforced at type level. A token left unreplaced is an error at build time, not a silent empty
     * string.
     */
    readonly values: Readonly<Record<ShellValueKey, string>>;
    /**
     * Extra export controls rendered into both dialogs (e.g. an "Include legend" checkbox). Data,
     * not markup: the shell renders each as `<label class="field field-inline">` with a
     * `data-export-option` input, so adding a future option is a config change, not new HTML in a
     * `tsdown.config.ts`. Omitted/empty renders nothing.
     */
    readonly exportOptions?: readonly ExportOption[];
}

/**
 * The shell's words and ids, named the way an app thinks about them. `createShellOptions` fills the
 * two values an app should never type: the shared template path and the bundle name.
 */
export interface ShellOptionsInput {
    /**
     * Bundle name without extension — also the `outName` passed to `defineWebBuild`.
     */
    readonly outName: string;
    readonly title: string;
    readonly description: string;
    readonly styleButtonTitle: string;
    readonly themeLabel: string;
    readonly shareButtonTitle: string;
    readonly toolbarLabel: string;
    readonly canvasId: string;
    readonly canvasLabel: string;
    readonly pngFile: string;
    readonly svgFile: string;
    /**
     * Template override. Defaults to the shared shell.
     */
    readonly template?: string;
    readonly exportOptions?: readonly ExportOption[];
}

/**
 * The shared shell template, app-relative (every app lives one level under the workspace root).
 */
export const DEFAULT_SHELL_TEMPLATE = '../../packages/ui/src/app-shell.html';

/**
 * Build a {@link ShellOptions} from an app's own words: `BUNDLE` is derived from `outName` and the
 * template defaults to the shared shell, so neither can be forgotten or typo'd per app.
 */
export function createShellOptions(input: ShellOptionsInput): ShellOptions {
    const shell = {
        template: input.template ?? DEFAULT_SHELL_TEMPLATE,
        values: {
            TITLE: input.title,
            DESCRIPTION: input.description,
            STYLE_BUTTON_TITLE: input.styleButtonTitle,
            THEME_LABEL: input.themeLabel,
            SHARE_BUTTON_TITLE: input.shareButtonTitle,
            TOOLBAR_LABEL: input.toolbarLabel,
            CANVAS_ID: input.canvasId,
            CANVAS_LABEL: input.canvasLabel,
            PNG_FILE: input.pngFile,
            SVG_FILE: input.svgFile,
            BUNDLE: `${input.outName}.js`,
        },
    };
    return input.exportOptions === undefined
        ? shell
        : Object.assign(shell, { exportOptions: input.exportOptions });
}

/**
 * Join the shared sheets and the app's own: shared first (tokens → chrome), app rules last, so an
 * app rule of equal specificity still wins.
 */ export function joinSheets(shared: readonly string[], appStyles: string): string {
    return [...shared, appStyles].join('\n');
}

/**
 * Minify the app's static assets in `dist/web` (HTML + CSS).
 * Registered on tsdown's `build:done` hook, which fires after the bundle is
 * written — in build and watch mode alike.
 *
 * The hook writes `styles.css` itself and renders the shell HTML when there is a shell; tsdown's
 * `copy` only supplies `src/index.html` as the no-shell fallback. The fonts come from `copyFonts`.
 *
 * Minifier settings: `collapseWhitespace`, `conservativeCollapse`, `removeComments`,
 * `removeOptionalTags` for HTML; clean-css `level: 1`.
 */
async function minifyStaticAssets(
    directory = 'dist/web',
    chromeStyles: readonly string[] = [],
    shell?: ShellOptions
): Promise<void> {
    const cssPath = `${directory}/styles.css`;
    // Read the app's own sheet from `src/`, not the collated `dist` file: in watch mode this hook
    // runs again on every rebuild, and re-collating the previous output would stack the shared
    // sheets on top of themselves. Reading the source keeps each rebuild identical to a clean build.
    const appStyles = await readFile('src/styles.css', 'utf8');
    // Shared sheets first (tokens → chrome), app rules last: a same-specificity app rule keeps
    // winning, exactly as it did when the sheets were one file.
    const shared = await Promise.all(
        chromeStyles.map(async (file) => {
            const sheet = await readFile(file, 'utf8');
            return sheet;
        })
    );
    const css = joinSheets(shared, appStyles);
    await writeFile(cssPath, new CleanCSS({ level: 1 }).minify(css).styles);

    if (shell !== undefined) {
        await writeFile(`${directory}/index.html`, await renderShell(shell));
    }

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

function escapeHtml(text: string): string {
    return text
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

/**
Render one dialog's export options from the declarative list. Empty list → empty string, so a
builder without extra options renders nothing.
*/
function renderExportOptions(prefix: string, options: readonly ExportOption[]): string {
    return options
        .map((option) => {
            const checked = option.checkedByDefault === false ? '' : ' checked';
            return `<label class="field field-inline"><input id="${prefix}-${option.id}" type="checkbox" data-export-option="${option.id}"${checked} /> <span>${escapeHtml(option.label)}</span></label>`;
        })
        .join('\n');
}

/**
 * Copy the bundled font set into the app's own output. This exists for the standalone dev server
 * (`serve:web`, the e2e suites) where the app is the document root; the assembled site ships the
 * faces once at `dist/fonts/`, because the bundle asks for `../fonts/…`.
 *
 * Done here rather than by tsdown's `copy`: with two owners, every watch rebuild tried to unlink a
 * destination the hook had just written — `EBUSY`/`ENOENT` on Windows. Idempotent by construction.
 */
async function copyFonts(directory = 'dist/web'): Promise<void> {
    const source = '../../packages/fonts/src/fonts';
    const target = `${directory}/fonts`;
    await mkdir(target, { recursive: true });
    const entries = await readdir(source);
    const faces = entries.filter((name) => name.endsWith('.woff2'));
    await Promise.all(
        faces.map(async (name) => {
            await copyFile(`${source}/${name}`, `${target}/${name}`);
        })
    );
}

/**
 * Substitute the shell's `{{TOKEN}}` placeholders. Throws on anything left over, because a typo in
 * `values` would otherwise ship a page with an empty `<title>` and nobody would notice.
 *
 * Exported for the contract test (`tests/unit/shell-contract.test.ts`), which renders the real
 * template; the build itself only reaches it through `defineWebBuild`.
 */
export async function renderShell(shell: ShellOptions): Promise<string> {
    const template = await readFile(shell.template, 'utf8');
    // `exportOptions` is data, rendered here into the two dialog placeholders.
    const values: Readonly<Record<string, string>> = Object.assign(structuredClone(shell.values), {
        PNG_OPTIONS: renderExportOptions('png', shell.exportOptions ?? []),
        SVG_OPTIONS: renderExportOptions('svg', shell.exportOptions ?? []),
    });
    let rendered = template;
    for (const [token, value] of Object.entries(values)) {
        // A function replacement, not a string: `$&` or `$1` in a value must stay literal text.
        rendered = rendered.replaceAll(`{{${token}}}`, () => value);
    }
    const unreplaced = /\{\{(?<token>[A-Z0-9_]+)\}\}/u.exec(rendered);
    if (unreplaced !== null) {
        const token = unreplaced.groups === undefined ? '' : unreplaced.groups.token;
        throw new Error(
            `The app shell still contains ${unreplaced[0]} — add ${token} to \`shell.values\` in this app's tsdown config.`
        );
    }
    return rendered;
}

/**
 * Web app bundle: `src/index.ts` -> `dist/web/<outName>.js` (ES module, minified).
 * `copy` supplies only the no-shell `src/index.html` fallback; the `build:done`
 * hook writes `styles.css`, renders the shell HTML when there is one, copies the
 * fonts, and minifies the HTML/CSS afterwards.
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
        // `src/index.html` is only a source when there is no shared shell to generate it from.
        // `styles.css` and `fonts/` are produced by the `build:done` hook, never copied: letting
        // tsdown's copy step also own them made every watch rebuild try to unlink a file the hook
        // had just written, which Windows refuses (`EBUSY`) or that was already gone (`ENOENT`).
        // One owner per file.
        copy: options.shell === undefined ? [{ from: 'src/index.html', to: outDirectory }] : [],
        hooks: {
            'build:done': async () => {
                await copyFonts(outDirectory);
                await minifyStaticAssets(outDirectory, options.chromeStyles, options.shell);
            },
        },
    };
}

/**
 * The one shared output folder for every `tools/*` CLI bundle, as a path relative to a
 * `tools/<tool>/` package cwd — tsdown resolves `outDir` against the package cwd. Every tool config
 * passes this to {@link defineNodeToolBuild}; `tools/dist/` is gitignored and outside the workspace
 * package globs.
 */
export const TOOLS_OUT_DIR = '../../tools/dist';

/**
 * Options for {@link defineNodeToolBuild}.
 */
export interface NodeToolBuildOptions {
    /**
     * Map of entry name to tool-relative source file, e.g. `{ gate: 'src/gate.ts' }`. Each key is the
     * emitted bundle's file name without extension.
     */
    readonly entries: Readonly<Record<string, string>>;
    /**
     * Tool-relative output directory. Defaults to `dist`; every `tools/*` config passes
     * {@link TOOLS_OUT_DIR}.
     */
    readonly outDir?: string;
}

/**
 * Node CLI tool bundle: one self-contained ESM bundle per `entries` key at `<outDir>/<key>.js`,
 * with no content hash in the entry name.
 *
 * Stable names let a built tool spawn a sibling by name — `gate` runs the `verify` bundle from the
 * same folder rather than guessing a hashed file — and let concurrent tool builds share one folder
 * safely: every config has `clean: false`, so a build overwrites only its own files and never
 * deletes another tool's entry or one a live process is loading. The cost is a stale file left by a
 * removed entry; it is inert (no script names it) and pruned by deleting `tools/dist/` while no gate
 * or build runs. `tsdown` does not typecheck; `tsc --noEmit` stays the typecheck, the same split the
 * apps use.
 *
 * Returns one tsdown config per entry. Rolldown rejects `codeSplitting: false` for more than one
 * input, and a shared chunk would leave `main()` outside the entry file, so each entry is built on
 * its own and copies the modules it shares. Each tool wraps the array in tsdown's own `defineConfig`
 * so the documented entry shape stays visible at the call site.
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
        // `tools/dist/<entry>.js` by name, so the extension cannot depend on the package type.
        outExtensions: () => ({ js: '.js' }),
    }));
}
