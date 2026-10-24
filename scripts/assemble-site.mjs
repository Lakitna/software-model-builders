/**
Assemble the deployable site (single origin, PLAN.md Phase 3/6):

    dist/index.html          ← site/index.html (the landing page)
    dist/404.html            ← site/404.html (if present; served by the dev server and any host)
    dist/<app>/              ← apps/<app>/dist/web, for every app under apps/

Usage: node scripts/assemble-site.mjs — after `pnpm -r build`.
*/
import { access, cp, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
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
for (const app of APPS) {
    await cp(path.join(root, 'apps', app, 'dist', 'web'), path.join(outputDirectory, app), {
        recursive: true,
    });
}
await cp(path.join(root, 'site', 'index.html'), path.join(outputDirectory, 'index.html'));
if (await pathExists(path.join(root, 'site', '404.html'))) {
    await cp(path.join(root, 'site', '404.html'), path.join(outputDirectory, '404.html'));
}

console.log(
    `Assembled ${path.relative(process.cwd(), outputDirectory) || 'dist'}: index.html, 404.html, ${APPS.map((app) => `${app}/`).join(', ')}`
);

async function pathExists(target) {
    try {
        await access(target);
        return true;
    } catch {
        return false;
    }
}

async function discoverApps() {
    const entries = await readdir(path.join(root, 'apps'), { withFileTypes: true });
    return entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .toSorted((a, b) => a.localeCompare(b));
}
