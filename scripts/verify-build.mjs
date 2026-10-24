/**
Enforce the deployable-output contract on the assembled site:

- `dist/index.html` exists and links to both builders at their site paths;
- every builder is exactly `index.html`, `styles.css`, one JS bundle and a `fonts/` folder of
  `.woff2` files — no extra files, no nested folders, nothing else;
- the bundle is self-contained (no bare `@repo/*` specifier survives into `dist/`);
- the page loads its assets by relative URL, so the site works at any base path;
- the compiled CSS never forces all-caps text (an accessibility rule).

Usage: node scripts/verify-build.mjs   (after `pnpm build`). Named `verify-build` because the
linter rejects `dist` in identifiers, where it demands the full word `distribution`.
*/
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outputDirectory = path.join(root, 'dist');
// Every deployed builder is a directory under dist/ — discovered, not hardcoded, so a scaffolded
// builder is verified without editing this script.
const APPS = await discoverApps();

const problems = [];

function fail(message) {
    problems.push(message);
}

async function discoverApps() {
    let entries = [];
    try {
        entries = await readdir(outputDirectory, { withFileTypes: true });
    } catch {
        // Missing dist/ is reported per app below.
    }
    return entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .toSorted((a, b) => a.localeCompare(b));
}

async function readIfExists(filePath) {
    try {
        return await readFile(filePath, 'utf8');
    } catch {
        return;
    }
}

async function verifyLandingPage() {
    const landing = await readIfExists(path.join(outputDirectory, 'index.html'));
    if (landing === undefined) {
        fail('dist/index.html is missing — run `pnpm build` (it runs scripts/assemble-site.mjs).');
        return;
    }
    // The artifact ships a 404 page for hosts that can be pointed at one — keep it assembled.
    if ((await readIfExists(path.join(outputDirectory, '404.html'))) === undefined) {
        fail('dist/404.html is missing — site/404.html was not assembled.');
    }
    for (const app of APPS) {
        if (!landing.includes(`./${app}/`) && !landing.includes(`"${app}/`)) {
            fail(`dist/index.html does not link to ./${app}/`);
        }
    }
}

async function verifyBuilder(app) {
    const appDirectory = path.join(outputDirectory, app);
    let entries;
    try {
        entries = await readdir(appDirectory, { withFileTypes: true });
    } catch {
        fail(`dist/${app}/ is missing — run \`pnpm build\`.`);
        return;
    }

    const directories = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    const files = entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
    const scripts = files.filter((name) => name.endsWith('.js'));
    const unexpectedFiles = files.filter(
        (name) => name !== 'index.html' && name !== 'styles.css' && !name.endsWith('.js')
    );

    if (directories.length !== 1 || directories[0] !== 'fonts') {
        fail(
            `dist/${app}/ must contain exactly one folder, fonts/ — found: ${directories.join(', ') || '(none)'}`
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
        if (!files.includes(required)) fail(`dist/${app}/${required} is missing.`);
    }

    const fontsDirectory = path.join(appDirectory, 'fonts');
    let fontFiles = [];
    try {
        fontFiles = await readdir(fontsDirectory);
    } catch {
        // Reported by the emptiness check below.
    }
    const oddFonts = fontFiles.filter((name) => !name.endsWith('.woff2'));
    if (fontFiles.length === 0) fail(`dist/${app}/fonts/ is empty.`);
    if (oddFonts.length > 0) {
        fail(`dist/${app}/fonts/ holds non-woff2 files: ${oddFonts.join(', ')}`);
    }

    const html = (await readIfExists(path.join(appDirectory, 'index.html'))) ?? '';
    const bundle = scripts[0];
    if (bundle !== undefined && !html.includes(bundle)) {
        fail(`dist/${app}/index.html does not reference its bundle ${bundle}.`);
    }
    if (!html.includes('styles.css')) {
        fail(`dist/${app}/index.html does not reference styles.css.`);
    }
    for (const match of html.matchAll(/(?:href|src)="(\/[^/][^"]*)"/g)) {
        fail(
            `dist/${app}/index.html uses the root-absolute URL ${match[1]} — it must be relative.`
        );
    }

    const css = (await readIfExists(path.join(appDirectory, 'styles.css'))) ?? '';
    if (/text-transform\s*:\s*uppercase/i.test(css)) {
        fail(`dist/${app}/styles.css forces uppercase text — all-caps is forbidden.`);
    }

    return { bundle, fontCount: fontFiles.length };
}

const bundles = {};
for (const app of APPS) {
    bundles[app] = await verifyBuilder(app);
}

// Both builders ship the same bundled font set; a mismatch means a stale copy.
const fontCounts = new Set(
    Object.values(bundles)
        .map((result) => result?.fontCount)
        .filter((count) => count !== undefined)
);
if (fontCounts.size > 1) {
    fail(`The builders ship different font counts: ${[...fontCounts].join(' vs ')}.`);
}

// Self-containment: no bare workspace specifier may survive into the shipped bundles.
let shippedJs = '';
for (const app of APPS) {
    const bundle = bundles[app]?.bundle;
    if (bundle === undefined) continue;
    shippedJs += (await readIfExists(path.join(outputDirectory, app, bundle))) ?? '';
}
const specifierMatches = shippedJs.matchAll(/["'][^"']*@repo\/[^"']*["']/g).toArray();
const leakedSpecifiers = new Set(specifierMatches.map((match) => match[0]));
for (const specifier of leakedSpecifiers) {
    fail(
        `A shipped bundle still contains the workspace specifier ${specifier} — it must be bundled.`
    );
}

await verifyLandingPage();

if (problems.length > 0) {
    console.error('verify-build: the assembled site violates the output contract:\n');
    for (const problem of problems) console.error(`  ✗ ${problem}`);
    process.exitCode = 1;
} else {
    const fontCount = [...fontCounts][0] ?? 0;
    console.log(
        `verify-build: OK — landing page + ${APPS.length} builders (3 files + fonts, ${fontCount} faces each), self-contained bundles, relative URLs, no forced uppercase.`
    );
}
