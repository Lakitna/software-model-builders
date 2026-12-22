/**
Fail on a CSS selector no shipped code can name.

PurgeCSS matches selector text against the content of the apps and the shared packages. All three
sheets are analysed in **one** call with the union of every app's sources, so a chrome-sheet rule that
either app uses survives — that is what makes the shared sheet safe to check once instead of once per
app.

`tools/css-audit/audit-css-declarations.json` holds one `declared` list: every unused selector the repo
tolerates, with the reason. Two kinds end up there and the reason says which — a selector PurgeCSS
structurally cannot see (an attribute set through `dataset.*`), and a rule kept on purpose. Both are
the same decision for this gate, so they are one list.

An entry that is **no longer** unused is a failure, so the list cannot quietly become a blanket
allow-list.

Usage, from the repository root: `pnpm deadcss` (exit 1 on an undeclared or stale entry, 2 on a tool
failure).
*/
import { existsSync, globSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PurgeCSS } from 'purgecss';

// The source sits in `tools/css-audit/src/` and the built bundle in `tools/dist/`; walking up to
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
// The declarations stay beside the source of truth at the package root, resolved from the checkout
// root so both the source tree and the built `tools/dist/` entry find the one file.
const DECLARATIONS = path.join(root, 'tools', 'css-audit', 'audit-css-declarations.json');

const SHARED_SHEETS = [
    'packages/theme/src/tokens.css',
    // Discovered so a new chrome sheet is audited without editing this: the audit order is not
    // load order (PurgeCSS does not read it), so sorting the set is fine.
    ...globSync('packages/styles/src/chrome/*.css', { cwd: root })
        .map((file) => file.split(path.sep).join('/'))
        .toSorted((left, right) => left.localeCompare(right)),
];

// Every builder's own sheet, discovered — a scaffolded builder is audited without editing this.
const APP_SHEETS = globSync('apps/*/src/styles.css', { cwd: root })
    .map((file) => file.split(path.sep).join('/'))
    .toSorted((left, right) => left.localeCompare(right));

const SHEETS = [...SHARED_SHEETS, ...APP_SHEETS];

// Every source whose text can name a selector, every app, package and tool included.
const CONTENT_GLOBS = [
    'apps/*/src/**/*.ts',
    'packages/*/src/**/*.ts',
    'packages/*/src/*.html',
    'tools/*/src/**/*.ts',
];

interface Declaration {
    readonly file: string;
    readonly selector: string;
    readonly reason?: string;
}

interface SelectorEntry {
    readonly file: string;
    readonly selector: string;
}

// PurgeCSS resolves its inputs through glob, where `\` is an escape character.
function toGlobPath(relativePath: string): string {
    return path.resolve(root, relativePath).replaceAll('\\', '/');
}

function relativeTo(file: string): string {
    return path.relative(root, path.resolve(file)).replaceAll('\\', '/');
}

function keyOf(entry: SelectorEntry): string {
    return `${entry.file}\0${entry.selector}`;
}

function isDeclaration(value: unknown): value is Declaration {
    return (
        typeof value === 'object' &&
        value !== null &&
        'file' in value &&
        'selector' in value &&
        typeof value.file === 'string' &&
        typeof value.selector === 'string'
    );
}

async function loadDeclarations(): Promise<Declaration[]> {
    const parsed: unknown = JSON.parse(await readFile(DECLARATIONS, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null || !('declared' in parsed)) {
        return [];
    }
    const { declared } = parsed;
    return Array.isArray(declared) ? declared.filter((entry) => isDeclaration(entry)) : [];
}

/**
Every selector PurgeCSS removed, as `{ file, selector }`.
*/
async function findUnused(): Promise<SelectorEntry[]> {
    const content = globSync(CONTENT_GLOBS, { cwd: root }).map((file) => toGlobPath(file));
    const results = await new PurgeCSS().purge({
        content,
        css: SHEETS.map((sheet) => toGlobPath(sheet)),
        rejected: true,
    });
    // An unresolved sheet yields no result at all, which would read as "nothing is unused".
    if (results.length !== SHEETS.length) {
        throw new Error(
            `expected ${String(SHEETS.length)} analysed sheets, got ${String(results.length)}`
        );
    }
    const unused: SelectorEntry[] = [];
    for (const result of results) {
        const file = relativeTo(result.file ?? '');
        const rejected = result.rejected ?? [];
        for (const raw of rejected) {
            unused.push({ file, selector: raw.trim() });
        }
    }
    return unused;
}

async function main(): Promise<number> {
    const declared = await loadDeclarations();
    const unused = await findUnused();

    const declaredKeys = new Set(declared.map((entry) => keyOf(entry)));
    const undeclared = unused.filter((finding) => !declaredKeys.has(keyOf(finding)));
    const found = new Set(unused.map((finding) => keyOf(finding)));
    const stale = declared.filter((entry) => !found.has(keyOf(entry)));

    if (undeclared.length === 0 && stale.length === 0) {
        console.log(
            `deadcss: OK — no undeclared unused selector (${String(declared.length)} declared).`
        );
        return 0;
    }

    console.error('\ndeadcss: the stylesheets do not match the declarations:\n');
    for (const { file, selector } of undeclared) {
        console.error(`  ✗ ${file} → ${selector} is unused and undeclared.`);
        console.error(`    Delete the rule, or declare it in ${DECLARATIONS}.`);
    }
    for (const entry of stale) {
        console.error(
            `  ✗ ${entry.file} → ${entry.selector} is no longer unused — remove its declaration.`
        );
    }
    return 1;
}

try {
    process.exitCode = await main();
} catch (error) {
    console.error('deadcss: the audit could not run:', error);
    process.exitCode = 2;
}
