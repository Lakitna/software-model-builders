/**
Assemble the deployable site (single origin):

    dist/index.html          ← site/index.html (the landing page)
    dist/licenses.html       ← site/licenses.html (the license information page)
    dist/404.html            ← site/404.html (if present; served by the dev server and any host)
    dist/fonts/              ← packages/fonts/src/fonts, ONCE for the whole site
    dist/<app>/              ← apps/<app>/dist/web, for every app under apps/, minus its fonts

Every builder's bundled manifest asks for `../fonts/<file>.woff2` (see `@repo/fonts`), so one
folder at the site root serves every builder — and still resolves from a lone app served at an
origin root, where the `..` is clamped away.

Usage: `pnpm build` — after `pnpm -r build`.
*/
import { existsSync } from 'node:fs';
import { access, cp, mkdir, readdir, rm } from 'node:fs/promises';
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
// Discovered, not hardcoded: a scaffolded builder deploys without editing this script.
const APPS = await discoverApps();

for (const app of APPS) {
    const source = path.join(root, 'apps', app, 'dist', 'web');
    try {
        await access(source);
    } catch {
        throw new Error(
            `Missing ${path.relative(root, source)} — run \`pnpm -r build\` before assembling the site.`
        );
    }
}

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });
// One copy for the whole site: the bundled faces are identical for every builder.
await cp(
    path.join(root, 'packages', 'fonts', 'src', 'fonts'),
    path.join(outputDirectory, 'fonts'),
    {
        recursive: true,
    }
);
for (const app of APPS) {
    await cp(path.join(root, 'apps', app, 'dist', 'web'), path.join(outputDirectory, app), {
        recursive: true,
        // Drop the builder's copy: it only exists for a lone `dist/web` served at an origin root;
        // the shared folder above serves the assembled site.
        filter: (entryPath) => path.basename(entryPath) !== 'fonts',
    });
}
await cp(path.join(root, 'site', 'index.html'), path.join(outputDirectory, 'index.html'));
await cp(path.join(root, 'site', 'licenses.html'), path.join(outputDirectory, 'licenses.html'));
if (await doesPathExist(path.join(root, 'site', '404.html'))) {
    await cp(path.join(root, 'site', '404.html'), path.join(outputDirectory, '404.html'));
}

console.log(
    `Assembled ${path.relative(process.cwd(), outputDirectory) || 'dist'}: index.html, licenses.html, 404.html, ${APPS.map((app) => `${app}/`).join(', ')}`
);

async function doesPathExist(target: string): Promise<boolean> {
    try {
        await access(target);
        return true;
    } catch {
        return false;
    }
}

async function discoverApps(): Promise<string[]> {
    const entries = await readdir(path.join(root, 'apps'), { withFileTypes: true });
    return entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .toSorted((a, b) => a.localeCompare(b));
}
