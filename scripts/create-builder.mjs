// Scaffold a new builder from `scripts/template-builder/`:
//
//     pnpm create builder <name>
//
// The generated app ships the full repo pattern from its first commit: the strict lint wrapper,
// the shared tsconfig chain, the tsdown build (3 output files + fonts), a unit + e2e harness, a
// `tests/REQUIREMENTS.md` written BEFORE the tests, an `agent_memory/` topic file, and a landing
// card in `site/index.html`. It is intentionally minimal: a title plus a list of items — fill in
// the real model, render and editor.
import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const TEMPLATE_DIR = path.join(import.meta.dirname, 'template-builder');
const APPS_DIR = 'apps';
const SITE_INDEX = path.join('site', 'index.html');
const CARD_MARKER = '<!-- builders:end -->';

const name = process.argv.slice(2).find((argument) => argument !== 'builder');
if (name === undefined || !/^[a-z][a-z\d-]*$/u.test(name)) {
    console.error('Usage: pnpm create builder <name>   (lowercase letters, digits and dashes)');
    process.exitCode = 1;
} else {
    await scaffold(name);
}

async function scaffold(appName) {
    const appDirectory = path.join(APPS_DIR, appName);
    if (await pathExists(appDirectory)) {
        console.error(`${appDirectory} already exists — pick another name.`);
        process.exitCode = 1;
        return;
    }

    const port = await nextFreePort();
    const title = toTitle(appName);
    const substitutions = {
        __APP_NAME__: appName,
        __APP_TITLE_LOWER__: title.toLowerCase(),
        __APP_TITLE__: title,
        __BUNDLE_NAME__: `model-${appName}`,
        __PACKAGE_NAME__: `@repo/app-${appName}`,
        __PORT__: String(port),
    };

    const templateFiles = await listTemplateFiles(TEMPLATE_DIR);
    for (const relativePath of templateFiles) {
        const source = path.join(TEMPLATE_DIR, relativePath);
        const targetRelative = relativePath
            .replace(/\.tmpl$/u, '')
            .split('__APP_NAME__')
            .join(appName);
        const target = path.join(appDirectory, targetRelative);
        let content = await readFile(source, 'utf8');
        for (const [placeholder, value] of Object.entries(substitutions)) {
            content = content.split(placeholder).join(value);
        }
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, content);
        console.log(`  + ${path.relative(process.cwd(), target)}`);
    }

    await addLandingCard(appName, title);
    await writeAgentMemory(appName, title, port);

    console.log(
        [
            '',
            `Scaffolded apps/${appName} (e2e port ${port}). Next:`,
            '  1. pnpm install',
            '  2. read/replace tests/REQUIREMENTS.md — it is the contract, written before the tests',
            `  3. pnpm --filter @repo/app-${appName} test`,
            '  4. pnpm build && pnpm verify:dist',
        ].join('\n')
    );
}

async function pathExists(target) {
    try {
        await access(target);
        return true;
    } catch {
        return false;
    }
}

async function listTemplateFiles(directory, prefix = '') {
    const entries = await readdir(path.join(directory, prefix), { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
        const relativePath = path.join(prefix, entry.name);
        files.push(
            ...(entry.isDirectory()
                ? await listTemplateFiles(directory, relativePath)
                : [relativePath])
        );
    }
    return files;
}

async function nextFreePort() {
    const appNames = await readdir(APPS_DIR);
    let highest = 8099;
    for (const appName of appNames) {
        const config = await readIfExists(path.join(APPS_DIR, appName, 'playwright.config.ts'));
        if (config === undefined) {
            continue;
        }
        for (const match of config.matchAll(/const PORT = (?<port>\d+);/gu)) {
            highest = Math.max(highest, Number(match[1]));
        }
    }
    return highest + 1;
}

async function readIfExists(filePath) {
    try {
        return await readFile(filePath, 'utf8');
    } catch {
        // The path does not exist — the caller treats that as `false`.
    }
}

function toTitle(appName) {
    return appName
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

async function addLandingCard(appName, title) {
    const html = await readFile(SITE_INDEX, 'utf8');
    if (html.includes(`./${appName}/`)) {
        return;
    }
    if (!html.includes(CARD_MARKER)) {
        throw new Error(`${SITE_INDEX} is missing the ${CARD_MARKER} insertion marker`);
    }
    const card = [
        `                <a class="card" href="./${appName}/">`,
        `                    <h2>${title}</h2>`,
        '                    <p>Scaffolded builder — describe it here.</p>',
        '                    <span class="go">Open the builder</span>',
        '                </a>',
        CARD_MARKER,
    ].join('\n');
    await writeFile(SITE_INDEX, html.split(CARD_MARKER).join(card));
    console.log(`  + ${SITE_INDEX}: landing card for ./${appName}/`);
}

async function writeAgentMemory(appName, title, port) {
    const filePath = path.join('agent_memory', `${appName}.md`);
    await writeFile(
        filePath,
        [
            `# ${title} builder`,
            '',
            'Scaffolded by `pnpm create builder`. Fill this file in as the',
            'builder grows: where the model lives, what the render pipeline promises, which REQ each',
            'suite guards, and any gotchas worth remembering.',
            '',
            `- e2e port: **${port}** (do not share; the root \`pnpm test\` serializes the suites).`,
            '- Contract: `tests/REQUIREMENTS.md` is written before the tests and stays authoritative.',
            '- Shared code comes from `@repo/*`; app→app imports are forbidden (`pnpm boundaries`).',
            '',
        ].join('\n')
    );
    console.log(`  + ${filePath}`);
}
