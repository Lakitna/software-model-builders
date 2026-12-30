/**
Enforce the deployable-output contract on the assembled site:

- `dist/index.html` exists and links to every builder at its site path and to the license page
  (`./licenses.html`);
- `dist/licenses.html` exists (assembled from `site/licenses.html`);
- every builder is exactly `index.html`, `styles.css` and one JS bundle — no extra files, no
  folders of its own;
- the bundled font set ships ONCE, at `dist/fonts/`, and every builder points at it (`../fonts/`);
- no two files in `dist/fonts/` share a SHA-256 — a duplicate means the set is shipped twice;
- the bundle is self-contained (no bare `@repo/*` specifier survives into `dist/`);
- the page loads its assets by relative URL, so the site works at any base path;
- the compiled CSS never forces all-caps text (an accessibility rule);
- the copied HTML and CSS are minified (`REQ-tool-web-build-04`): no CSS comments survive, the CSS
  is collapsed onto one line, and the page loses its optional closing tags.

Usage: `pnpm verify:dist` (after `pnpm build`). Named `verify-build` because the linter rejects
`dist` in identifiers, where it demands the full word `distribution`.
*/
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

// The source sits in `tools/site-build/src/` and the built bundle in `tools/dist/`; walking up to
// the workspace manifest finds the checkout root from either.
function repoRoot(): string {
    let directory = import.meta.dirname;
    while (!existsSync(path.join(directory, 'pnpm-workspace.yaml'))) {
        const parent = path.dirname(directory);
        if (parent === directory) {
            throw new Error(`Could not find pnpm-workspace.yaml above ${import.meta.dirname}`);
        }
        directory = parent;
    }
    return directory;
}

const root = repoRoot();
const outputDirectory = path.join(root, 'dist');
// Every deployed builder is a directory under dist/ — discovered, not hardcoded, so a scaffolded
// builder is verified without editing this script.
const APPS = await discoverApps();

const problems: string[] = [];

function fail(message: string): void {
    problems.push(message);
}

async function discoverApps(): Promise<string[]> {
    let entries: Dirent[] = [];
    try {
        entries = await readdir(outputDirectory, { withFileTypes: true });
    } catch {
        // Missing dist/ is reported per app below.
    }
    return (
        entries
            .filter((entry) => entry.isDirectory())
            // The shared font folder is not a builder.
            .filter((entry) => entry.name !== 'fonts')
            .map((entry) => entry.name)
            .toSorted((a, b) => a.localeCompare(b))
    );
}

async function readIfExists(filePath: string): Promise<string | undefined> {
    try {
        return await readFile(filePath, 'utf8');
    } catch {
        // Missing dist/ is reported per app below.
    }
}

async function verifyLandingPage(): Promise<void> {
    const landing = await readIfExists(path.join(outputDirectory, 'index.html'));
    if (landing === undefined) {
        fail(
            'dist/index.html is missing — run `pnpm build` (it runs tools/dist/assemble-site.js).'
        );
        return;
    }
    // The artifact ships a 404 page for hosts that can be pointed at one — keep it assembled.
    if ((await readIfExists(path.join(outputDirectory, '404.html'))) === undefined) {
        fail('dist/404.html is missing — site/404.html was not assembled.');
    }
    if ((await readIfExists(path.join(outputDirectory, 'licenses.html'))) === undefined) {
        fail('dist/licenses.html is missing — site/licenses.html was not assembled.');
    }
    if (!landing.includes('./licenses.html')) {
        fail('dist/index.html does not link to ./licenses.html');
    }
    for (const app of APPS) {
        if (!landing.includes(`./${app}/`) && !landing.includes(`"${app}/`)) {
            fail(`dist/index.html does not link to ./${app}/`);
        }
    }
    // A scaffolded builder inserts a card carrying a placeholder sentence. Shipping it means one card
    // on the landing page describes nothing, so the build refuses rather than publishing it.
    if (/scaffolded builder|describe it here|TODO[: ]/iu.test(landing)) {
        fail(
            'dist/index.html still carries scaffold placeholder copy — write the card text in site/index.html.'
        );
    }
}

async function verifyBuilder(app: string): Promise<{ bundle?: string }> {
    const appDirectory = path.join(outputDirectory, app);
    let entries: Dirent[];
    try {
        entries = await readdir(appDirectory, { withFileTypes: true });
    } catch {
        fail(`dist/${app}/ is missing — run \`pnpm build\`.`);
        return {};
    }

    const directories = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    const files = entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
    const scripts = files.filter((name) => name.endsWith('.js'));
    const unexpectedFiles = files.filter(
        (name) => name !== 'index.html' && name !== 'styles.css' && !name.endsWith('.js')
    );

    if (directories.length > 0) {
        fail(
            `dist/${app}/ must not contain folders — found: ${directories.join(', ')} (the font set is shared at dist/fonts/)`
        );
    }
    if (scripts.length !== 1) {
        fail(
            `dist/${app}/ must contain exactly one .js bundle — found: ${scripts.join(', ') || '(none)'}`
        );
    }
    if (unexpectedFiles.length > 0) {
        fail(`dist/${app}/ has unexpected files: ${unexpectedFiles.join(', ')}`);
    }
    for (const required of ['index.html', 'styles.css']) {
        if (!files.includes(required)) {
            fail(`dist/${app}/${required} is missing.`);
        }
    }

    // The bundle must ask for the one shared folder, never a copy of its own.
    const bundleName = scripts.at(0);
    const bundlePath = bundleName === undefined ? undefined : path.join(appDirectory, bundleName);
    const bundleSource = bundlePath === undefined ? undefined : await readIfExists(bundlePath);
    if (bundleSource !== undefined && !bundleSource.includes('../fonts/')) {
        fail(`dist/${app}/${bundleName} does not reference the shared ../fonts/ folder.`);
    }

    const html = (await readIfExists(path.join(appDirectory, 'index.html'))) ?? '';
    const bundle = scripts.at(0);
    if (bundle !== undefined && !html.includes(bundle)) {
        fail(`dist/${app}/index.html does not reference its bundle ${bundle}.`);
    }
    if (!html.includes('styles.css')) {
        fail(`dist/${app}/index.html does not reference styles.css.`);
    }
    for (const match of html.matchAll(/(?:href|src)="(?<url>\/[^/][^"]*)"/gu)) {
        fail(
            `dist/${app}/index.html uses the root-absolute URL ${match[1]} — it must be relative.`
        );
    }

    const css = (await readIfExists(path.join(appDirectory, 'styles.css'))) ?? '';
    if (/text-transform\s*:\s*uppercase/iu.test(css)) {
        fail(`dist/${app}/styles.css forces uppercase text — all-caps is forbidden.`);
    }

    // REQ-tool-web-build-04: `minifyStaticAssets` rewrites both copied files on `build:done`.
    verifyMinifiedAssets(app, { html, css });

    return bundle === undefined ? {} : { bundle };
}

/**
REQ-tool-web-build-04: assert the minifier's own promise on the copied files - comment removal for CSS,
optional end-tag removal for the page, and pipeline collapse — never a size: CleanCSS level 1 strips
CSS comments and emits one line, and `minifyHtml` runs with `removeComments` and
`removeOptionalTags`.
*/
function verifyMinifiedAssets(app: string, { html, css }: { html: string; css: string }): void {
    // `removeOptionalTags` drops the closing tags the HTML grammar allows to be omitted; the shell
    // template writes them, so their survival means the copied page was not rewritten.
    if (html.includes('</html>') || html.includes('</body>')) {
        fail(
            `dist/${app}/index.html still carries an optional closing tag (</body> or </html>) — minifyStaticAssets did not strip optional tags (removeOptionalTags).`
        );
    }
    if (css.includes('/*')) {
        fail(
            `dist/${app}/styles.css still carries /* comments — minifyStaticAssets did not minify the copied CSS.`
        );
    }
    if (css.includes('\n')) {
        fail(
            `dist/${app}/styles.css has uncollapsed line breaks — minifyStaticAssets did not minify the copied CSS.`
        );
    }
}

async function verifySharedFonts(): Promise<{ count: number }> {
    const fontsDirectory = path.join(outputDirectory, 'fonts');
    let fontFiles: string[];
    try {
        const entries = await readdir(fontsDirectory);
        fontFiles = entries.toSorted((a, b) => a.localeCompare(b));
    } catch {
        fail('dist/fonts/ is missing — the bundled font set must ship once, at the site root.');
        return { count: 0 };
    }
    if (fontFiles.length === 0) {
        fail('dist/fonts/ is empty.');
        return { count: 0 };
    }
    const oddFonts = fontFiles.filter((name) => !name.endsWith('.woff2'));
    if (oddFonts.length > 0) {
        fail(`dist/fonts/ holds non-woff2 files: ${oddFonts.join(', ')}`);
    }

    // Deduplication is the contract, not a happy accident: identical bytes mean the set is shipped
    // more than once.
    const seen = new Map<string, string>();
    for (const name of fontFiles) {
        const hash = createHash('sha256')
            .update(await readFile(path.join(fontsDirectory, name)))
            .digest('hex');
        const duplicate = seen.get(hash);
        if (duplicate === undefined) {
            seen.set(hash, name);
        } else {
            fail(`dist/fonts/${name} is byte-identical to dist/fonts/${duplicate}.`);
        }
    }
    return { count: fontFiles.length };
}

const bundles: Record<string, { bundle?: string }> = {};
for (const app of APPS) {
    bundles[app] = await verifyBuilder(app);
}

const sharedFonts = await verifySharedFonts();

// Self-containment: no bare workspace specifier may survive into the shipped bundles.
let shippedJs = '';
for (const app of APPS) {
    const { bundle } = bundles[app];
    if (bundle === undefined) {
        continue;
    }
    shippedJs += (await readIfExists(path.join(outputDirectory, app, bundle))) ?? '';
}
const specifierMatches = shippedJs.matchAll(/["'][^"']*@repo\/[^"']*["']/gu).toArray();
const leakedSpecifiers = new Set(specifierMatches.map((match) => match[0]));
for (const specifier of leakedSpecifiers) {
    fail(
        `A shipped bundle still contains the workspace specifier ${specifier} — it must be bundled.`
    );
}

await verifyLandingPage();

if (problems.length > 0) {
    console.error('verify-build: the assembled site violates the output contract:\n');
    for (const problem of problems) {
        console.error(`  ✗ ${problem}`);
    }
    process.exitCode = 1;
} else {
    console.log(
        `verify-build: OK — landing page + ${String(APPS.length)} builders (3 files each), minified copies, one shared font set (${String(sharedFonts.count)} faces, no duplicates), self-contained bundles, relative URLs, no forced uppercase.`
    );
}
