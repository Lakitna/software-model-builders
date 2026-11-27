/**
Fail on a CSS selector no shipped code can name.

PurgeCSS matches selector text against the content of the apps and the shared packages. All three
sheets are analysed in **one** call with the union of every app's sources, so a chrome-sheet rule that
either app uses survives — that is what makes the shared sheet safe to check once instead of once per
app.

`scripts/audit-css-declarations.json` holds one `declared` list: every unused selector the repo
tolerates, with the reason. Two kinds end up there and the reason says which — a selector PurgeCSS
structurally cannot see (an attribute set through `dataset.*`), and a rule kept on purpose. Both are
the same decision for this gate, so they are one list.

An entry that is **no longer** unused is a failure, so the list cannot quietly become a blanket
allow-list.

Usage, from the repository root: `pnpm deadcss` (exit 1 on an undeclared or stale entry, 2 on a tool
failure).
*/
import { globSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PurgeCSS } from 'purgecss';

const root = path.resolve(import.meta.dirname, '..');
const DECLARATIONS = 'scripts/audit-css-declarations.json';

const SHARED_SHEETS = [
    'packages/theme/src/tokens.css',
    'packages/styles/src/chrome/base.css',
    'packages/styles/src/chrome/color-picker.css',
    'packages/styles/src/chrome/inline-editor.css',
];

// Every builder's own sheet, discovered — a scaffolded builder is audited without editing this.
const APP_SHEETS = globSync('apps/*/src/styles.css', { cwd: root })
    .map((file) => file.split(path.sep).join('/'))
    .toSorted((left, right) => left.localeCompare(right));

const SHEETS = [...SHARED_SHEETS, ...APP_SHEETS];

// Every source whose text can name a selector, every app included.
const CONTENT_GLOBS = ['apps/*/src/**/*.ts', 'packages/*/src/**/*.ts', 'packages/*/src/*.html'];

// PurgeCSS resolves its inputs through glob, where `\` is an escape character.
function toGlobPath(relativePath) {
    return path.resolve(root, relativePath).replaceAll('\\', '/');
}

function relativeTo(file) {
    return path.relative(root, path.resolve(file)).replaceAll('\\', '/');
}

function keyOf(entry) {
    return `${entry.file}\0${entry.selector}`;
}

async function loadDeclarations() {
    const parsed = JSON.parse(await readFile(path.join(root, DECLARATIONS), 'utf8'));
    return Array.isArray(parsed.declared) ? parsed.declared : [];
}

/**
Every selector PurgeCSS removed, as `{ file, selector }`.
*/
async function findUnused() {
    const content = globSync(CONTENT_GLOBS, { cwd: root }).map((file) => toGlobPath(file));
    const results = await new PurgeCSS().purge({
        content,
        css: SHEETS.map((sheet) => toGlobPath(sheet)),
        rejected: true,
    });
    // An unresolved sheet yields no result at all, which would read as "nothing is unused".
    if (results.length !== SHEETS.length) {
        throw new Error(`expected ${SHEETS.length} analysed sheets, got ${results.length}`);
    }
    const unused = [];
    for (const result of results) {
        const file = relativeTo(result.file ?? '');
        const rejected = result.rejected ?? [];
        for (const raw of rejected) {
            unused.push({ file, selector: raw.trim() });
        }
    }
    return unused;
}

async function main() {
    const declared = await loadDeclarations();
    const unused = await findUnused();

    const declaredKeys = new Set(declared.map((entry) => keyOf(entry)));
    const undeclared = unused.filter((finding) => !declaredKeys.has(keyOf(finding)));
    const found = new Set(unused.map((finding) => keyOf(finding)));
    const stale = declared.filter((entry) => !found.has(keyOf(entry)));

    if (undeclared.length === 0 && stale.length === 0) {
        console.log(`deadcss: OK — no undeclared unused selector (${declared.length} declared).`);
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
