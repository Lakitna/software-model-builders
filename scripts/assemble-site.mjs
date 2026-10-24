/**
Assemble the deployable site (single origin, PLAN.md Phase 3):

    dist/index.html          ← site/index.html (the landing page)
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

console.log(
    `Assembled ${path.relative(process.cwd(), outputDirectory) || 'dist'}: index.html, ${APPS.map((app) => `${app}/`).join(', ')}`
);

async function discoverApps() {
    const entries = await readdir(path.join(root, 'apps'), { withFileTypes: true });
    return entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .toSorted((a, b) => a.localeCompare(b));
}
