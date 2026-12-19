// Scaffold a new builder from `tools/scaffold/template-builder/`:
//
//     pnpm run create builder <name>
//
// The generated app ships the full repo pattern from its first commit: the shared tsconfig chain
// (root `oxlint` lints it), the tsdown build (3 output files + fonts), a unit + e2e harness, a
// `tests/REQUIREMENTS.md` written BEFORE the tests, an `agent_memory/` topic file, and a landing
// card in `site/index.html`. It is intentionally minimal: a title plus a list of items — fill in
// the real model, render and editor.
import { spawnSync } from 'node:child_process';
import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const TEMPLATE_DIR = path.resolve(import.meta.dirname, '../scaffold/template-builder');
const APPS_DIR = 'apps';
/**
The repo's `oxfmt` CLI, resolved from its manifest so a scaffold is formatted through the same
formatter and config the `format:check` gate runs.
*/
const require = createRequire(import.meta.url);
const OXFMT_BIN = path.join(path.dirname(require.resolve('oxfmt/package.json')), 'bin/oxfmt');
const SITE_INDEX = path.join('site', 'index.html');
const CARD_MARKER = '<!-- builders:end -->';
/**
The card text a new builder starts with. It is deliberately not a plausible sentence: `verify-build`
fails on it, so a placeholder can never reach the published site unnoticed.
*/
const CARD_PLACEHOLDER = 'TODO: one sentence describing this builder.';

/**
Placeholders the scaffolder substitutes. Anything left of this shape after substitution is a typo
in a template or a missing entry in `substitutions`.
*/
const PLACEHOLDER = /__[A-Z][A-Z\d_]*__/gu;

interface RenderedTemplate {
    content: string;
    target: string;
}

const name = process.argv
    .slice(2)
    .find((argument) => argument !== 'builder' && !argument.startsWith('--'));

if (name === undefined || !/^[a-z][a-z\d-]*$/u.test(name)) {
    console.error(
        'Usage: pnpm run create builder <name> [--dry-run]   (lowercase letters, digits and dashes)'
    );
    process.exitCode = 1;
} else {
    await scaffold(name, process.argv.includes('--dry-run'));
}

async function scaffold(appName: string, isDryRun: boolean): Promise<void> {
    const appDirectory = path.join(APPS_DIR, appName);
    if (await hasPath(appDirectory)) {
        console.error(`${appDirectory} already exists — pick another name.`);
        process.exitCode = 1;
        return;
    }

    const port = await nextFreePort();
    const title = toTitle(appName);
    const substitutions: Record<string, string> = {
        __APP_NAME__: appName,
        __APP_TITLE_LOWER__: title.toLowerCase(),
        __APP_TITLE__: title,
        __BUNDLE_NAME__: `model-${appName}`,
        __PACKAGE_NAME__: `@repo/app-${appName}`,
        __PORT__: String(port),
        __DATE__: new Date().toISOString().slice(0, 10),
    };

    // Render every template into memory first: a template that does not render cleanly must fail
    // before anything is written, so a broken scaffold can never land in `apps/`.
    const rendered: RenderedTemplate[] = [];
    const problems: string[] = [];
    const templateFiles = await listTemplateFiles(TEMPLATE_DIR);
    for (const relativePath of templateFiles) {
        const source = path.join(TEMPLATE_DIR, relativePath);
        const targetRelative = relativePath
            .replace(/\.tmpl$/u, '')
            .split('__APP_NAME__')
            .join(appName);
        let content = await readFile(source, 'utf8');
        const tokens = new Set(content.match(PLACEHOLDER));
        for (const token of tokens) {
            if (!Object.hasOwn(substitutions, token)) {
                problems.push(`${targetRelative}: unknown placeholder ${token}`);
            }
        }
        for (const [placeholder, value] of Object.entries(substitutions)) {
            content = content.split(placeholder).join(value);
        }
        // Format with the same oxfmt the repo's gate uses: a scaffold must be born
        // `format:check` clean, and the parser follows from the target file name. `formatTemplate`
        // runs the CLI from this working directory so it reads the repo's `.oxfmtrc.json`.
        const absoluteTarget = path.join(appDirectory, targetRelative);
        try {
            content = formatTemplate(absoluteTarget, content);
        } catch (error) {
            problems.push(`${targetRelative}: ${errorMessage(error)}`);
        }
        collectProblems(targetRelative, content, problems);
        rendered.push({ content, target: absoluteTarget });
    }

    if (problems.length > 0) {
        console.error('The template does not render cleanly:');
        for (const problem of problems) {
            console.error(`  ! ${problem}`);
        }
        process.exitCode = 1;
        return;
    }

    if (isDryRun) {
        console.log(`Dry run: would scaffold apps/${appName} (e2e port ${port})`);
        for (const file of rendered) {
            console.log(`  = ${path.relative(process.cwd(), file.target)}`);
        }
        console.log(`  = ${SITE_INDEX}: landing card for ./${appName}/`);
        console.log(`  = agent_memory/${appName}.md`);
        return;
    }

    // Validate the landing-card slot before the first write: a missing page or marker must fail
    // here, before any template lands, or a retry would refuse the half-written `apps/<name>/`.
    await readLandingCardSlot(appName);

    for (const file of rendered) {
        await mkdir(path.dirname(file.target), { recursive: true });
        await writeFile(file.target, file.content);
        console.log(`  + ${path.relative(process.cwd(), file.target)}`);
    }

    await addLandingCard(appName, title);
    await writeAgentMemory(appName, title, port);

    console.log(
        [
            '',
            `Scaffolded apps/${appName} (e2e port ${port}). Next:`,
            '  1. pnpm install',
            '  2. read/replace tests/REQUIREMENTS.md and tests/RISKS.md — the requirement is the contract, written before the test that cites its risk',
            `  3. pnpm --filter @repo/app-${appName} test`,
            '  4. pnpm build && pnpm verify:dist',
            '',
            `Before step 4: replace the card text in ${SITE_INDEX} — it is the placeholder`,
            `"${CARD_PLACEHOLDER}", and \`verify:dist\` fails while it is still there.`,
        ].join('\n')
    );
}

async function hasPath(target: string): Promise<boolean> {
    try {
        await access(target);
        return true;
    } catch {
        return false;
    }
}

async function listTemplateFiles(directory: string, prefix = ''): Promise<string[]> {
    const entries = await readdir(path.join(directory, prefix), { withFileTypes: true });
    const files: string[] = [];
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

async function nextFreePort(): Promise<number> {
    const appNames = await readdir(APPS_DIR);
    let highest = 8099;
    for (const appName of appNames) {
        const config = await readIfExists(path.join(APPS_DIR, appName, 'playwright.config.ts'));
        if (config === undefined) {
            continue;
        }
        // Each app declares its port exactly once, inside `defineBrowserTestConfig({ port })`.
        // (Parsing instead for `const PORT = …` silently found nothing once the apps adopted the
        // shared factory — every scaffold then got the same port.)
        for (const match of config.matchAll(/\bport:\s*(?<port>\d{2,5})/gu)) {
            const port = match.groups === undefined ? undefined : match.groups.port;
            if (port !== undefined) {
                highest = Math.max(highest, Number(port));
            }
        }
    }
    return highest + 1;
}

/**
Reject a rendered template before it can be written: an unresolved placeholder or a JSON file that
no longer parses is a broken app, and both are invisible until `pnpm install` much later.
*/
function collectProblems(relativePath: string, content: string, problems: string[]): void {
    const leftover = content.match(PLACEHOLDER);
    if (leftover !== null) {
        problems.push(`${relativePath}: unresolved ${[...new Set(leftover)].join(', ')}`);
    }
    if (relativePath === 'package.json') {
        // Only this one is strict JSON; the tsconfigs are JSONC (they carry comments), and a broken
        // one is caught by the typecheck that follows a scaffold.
        try {
            JSON.parse(content);
        } catch (error) {
            problems.push(`${relativePath}: ${errorMessage(error)}`);
        }
    }
}

async function readIfExists(filePath: string): Promise<string | undefined> {
    try {
        return await readFile(filePath, 'utf8');
    } catch {
        // The path does not exist — the caller treats that as `false`.
    }
}

function toTitle(appName: string): string {
    return appName
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

async function addLandingCard(appName: string, title: string): Promise<void> {
    const slot = await readLandingCardSlot(appName);
    if (slot === undefined) {
        return;
    }
    // Replace the marker *line*, indentation included, so the card lands at the markup's own
    // nesting instead of drifting one level right on every scaffold.
    const lines = slot.html.split('\n');
    const markerLine = lines[slot.markerIndex];
    const indent = markerLine.slice(0, markerLine.indexOf(CARD_MARKER));
    lines.splice(
        slot.markerIndex,
        1,
        `${indent}<a class="card" href="./${appName}/">`,
        `${indent}    <h2>${title}</h2>`,
        `${indent}    <p>${CARD_PLACEHOLDER}</p>`,
        `${indent}    <span class="go">Open the builder</span>`,
        `${indent}</a>`,
        `${indent}${CARD_MARKER}`
    );
    await writeFile(SITE_INDEX, lines.join('\n'));
    console.log(`  + ${SITE_INDEX}: landing card for ./${appName}/`);
}

/**
Read `site/index.html` and locate its landing-card slot. Returns `undefined` when the card for
`appName` is already present, so both callers skip silently. Throws when the page lacks the
`<!-- builders:end -->` marker. The scaffold calls it before the write loop and `addLandingCard`
reuses it, so one implementation owns the read and the guard.
*/
async function readLandingCardSlot(
    appName: string
): Promise<{ html: string; markerIndex: number } | undefined> {
    const html = await readFile(SITE_INDEX, 'utf8');
    if (html.includes(`./${appName}/`)) {
        return undefined;
    }
    const markerIndex = html.split('\n').findIndex((line) => line.includes(CARD_MARKER));
    if (markerIndex === -1) {
        throw new Error(`${SITE_INDEX} is missing the ${CARD_MARKER} insertion marker`);
    }
    return { html, markerIndex };
}

async function writeAgentMemory(appName: string, title: string, port: number): Promise<void> {
    const filePath = path.join('agent_memory', `${appName}.md`);
    const content = [
        `# ${title} builder`,
        '',
        'Scaffolded by `pnpm run create builder`. Fill this file in as the',
        'builder grows: where the model lives, what the render pipeline promises, which RISK each',
        'suite cites and which requirement its row names, and any gotchas worth remembering.',
        '',
        `- e2e port: **${port}** (do not share; the root \`pnpm test\` serializes the suites).`,
        '- Contract: `tests/REQUIREMENTS.md` is written before the tests and stays authoritative.',
        '- Ledger: `tests/RISKS.md` declares one risk per requirement; each test cites its risk id.',
        '- Shared code comes from `@repo/*`; app→app imports are forbidden (`pnpm boundaries`).',
        '',
    ].join('\n');
    // The scaffold must be born `format:check` clean: `proseWrap: always` re-wraps these lines, so
    // a hand-wrapped paragraph is not clean and neither is one long line.
    await writeFile(filePath, formatTemplate(filePath, content));
    console.log(`  + ${filePath}`);
}

/**
Format one rendered scaffold file through the repo's oxfmt CLI in stdin mode, run from the current
working directory so it resolves the repo's `.oxfmtrc.json` and its overrides exactly as
`format:check` does. A malformed config or unparsable source exits non-zero and throws, leaving
`scaffold()` to fail before writing anything.
*/
function formatTemplate(filePath: string, content: string): string {
    const result = spawnSync(
        process.execPath,
        [OXFMT_BIN, '--stdin-filepath', filePath.split(path.sep).join('/')],
        { input: content, encoding: 'utf8' }
    );
    if (result.status !== 0) {
        throw new Error(result.stderr.trim() || `oxfmt exited with ${String(result.status)}`);
    }
    return result.stdout;
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}
