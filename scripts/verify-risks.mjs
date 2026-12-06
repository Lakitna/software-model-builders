// Requirement ids are declared once, in a REQUIREMENTS.md: `REQ-NN` is generic (the repo-root file
// only), `REQ-app-<name>-NN` and `REQ-pkg-<name>-NN` are namespaced. A test cites the `RISK` id
// that proves the requirement, never the requirement itself. Risk ids follow the same three shapes
// under `RISK`, but they are an independent sequence: a risk names the requirements it can fail, it
// never derives its suffix from one.
//
// The chain a change relies on is checked in both directions. Every declared `REQ` must be named by
// a risk's `Requirements` row — the derivation — and every `RISK` a test cites must be declared —
// the citation; a `REQ` marker in a test is an error. The row is the only requirement-to-risk
// mapping; `**Tests**` bullets are not parsed for coverage. Declaration is global: a test may cite
// a risk from another member and a row may name another member's `REQ`, as the tree already does.
//
// Correctness is not a gate input: a cited id need not be the one the file proves, and a risk's
// status is the reviewer's judgement. A test cites only a `RISK`; a `REQ` citation there is an
// error (`REQ ids are declared, not cited`).

import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const GROUPS = ['apps', 'packages'];
const SKIPPED = new Set(['__screenshots__']);
// The root `tests/` tiers are citation surfaces too, but this one file deliberately holds `REQ`
// fixture strings, so it is excluded by resolved path rather than exempting the whole workspace tier.
const CITATION_FIXTURE = path.join('tests', 'workspace', 'verify-risks.test.ts');
const ROOT_TEST_TIERS = [path.join('tests', 'site'), path.join('tests', 'workspace')];
// The tag may itself contain dashes: a scaffolded app is named after its directory
// (`test-automation-mindsets`), so `REQ-app-test-automation-mindsets-01` must be a valid id. Both
// schemes share the shape so one scan can collect either, and a `RISK` marker is never mistaken for
// a `REQ` one.
const MARKER =
    /\b(?:REQ|RISK)-(?:app|pkg)-[a-z0-9]+(?:-[a-z0-9]+)*-\d{2}\b|\b(?:REQ|RISK)-\d{2}\b/gu;
// The heading separator is U+2014 in every ledger. A Windows console best-fit-maps it to `-`, so a
// heading read off a terminal dump shows `### RISK-pkg-fonts-01 - …`; these regexes are written from
// the file, never from that output, or the fonts ledger goes unread.
const REQ_DECLARATION = /^### (?<id>REQ-[a-z0-9-]+) — /gmu;
const RISK_DECLARATION = /^### (?<id>RISK-[a-z0-9-]+) — /gmu;
const RISK_HEADING = /^### RISK-[a-z0-9-]+ — /u;

const subdirectories = async (directory) => {
    try {
        const entries = await readdir(directory, { withFileTypes: true });
        return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    } catch {
        return [];
    }
};

const testFiles = async (directory) => {
    const found = [];
    let entries;
    try {
        entries = await readdir(directory, { withFileTypes: true });
    } catch {
        return found;
    }
    for (const entry of entries) {
        const entryPath = path.join(directory, entry.name);
        if (entry.isFile() && entry.name.endsWith('.ts')) {
            found.push(entryPath);
        } else if (entry.isDirectory() && !SKIPPED.has(entry.name)) {
            found.push(...(await testFiles(entryPath)));
        }
    }
    return found;
};

/**
The root document plus every member's `tests/<fileName>`. A member directory is any directory under
`apps/` or `packages/`, whether or not the document exists; the root document is skipped when absent,
a member's missing document is a problem.
*/
const documentsNamed = async (root, fileName) => {
    const documents = [path.join(root, fileName)];
    for (const group of GROUPS) {
        const members = await subdirectories(path.join(root, group));
        for (const member of members) {
            documents.push(path.join(root, group, member, 'tests', fileName));
        }
    }
    return documents;
};

const collectDeclarations = async (root, fileName, declaration, label) => {
    const declared = new Map();
    const problems = [];
    const documents = await documentsNamed(root, fileName);
    const [rootDocument] = documents;
    for (const document of documents) {
        let text;
        try {
            text = await readFile(document, 'utf8');
        } catch {
            if (document !== rootDocument) {
                problems.push(
                    `${document}: missing; every app and package carries a tests/${fileName}`
                );
            }
            continue;
        }
        const ids = text
            .matchAll(declaration)
            .map((match) => match.groups.id)
            .toArray();
        if (ids.length === 0) {
            problems.push(`${document}: no '### ${label}-… — ' declaration`);
        }
        for (const id of ids) {
            const existing = declared.get(id);
            if (existing !== undefined) {
                problems.push(`${document}: ${id} is already declared in ${existing}`);
                continue;
            }
            declared.set(id, document);
        }
    }
    return { declared, problems };
};

export const collectRequirements = (root) =>
    collectDeclarations(root, 'REQUIREMENTS.md', REQ_DECLARATION, 'REQ');

export const collectRisks = (root) =>
    collectDeclarations(root, 'RISKS.md', RISK_DECLARATION, 'RISK');

// A table boundary is an unescaped `|`. An escaped `\|` is content (agent_memory/tests.md, "A
// literal `|` in a ledger table cell must be escaped `\|`"), so a `|` preceded by an odd number of
// backslashes does not close a cell. The escaped pipe stays in its cell's text.
const splitCells = (line) => {
    const cells = [];
    let cell = '';
    let backslashes = 0;
    for (const character of line) {
        if (character === '\\') {
            backslashes += 1;
            cell += character;
            continue;
        }
        if (character === '|' && backslashes % 2 === 0) {
            cells.push(cell);
            cell = '';
            backslashes = 0;
            continue;
        }
        backslashes = 0;
        cell += character;
    }
    cells.push(cell);
    return cells;
};

const unescapedPipes = (line) => splitCells(line).length - 1;

/**
Walk every ledger entry and read its `Requirements` row. A `### RISK-… — ` heading opens an entry,
the first table row whose first cell is `Requirements` contributes every `REQ` marker in its value
cell, and any other `### ` heading closes it. A `—` row contributes nothing.

Every field-table row is also checked against the table header's boundary count: an unescaped `|` in
any value splits the row into more cells than the two-column header, so a row whose count differs
from the first table line's is a problem naming the document, the risk id and the line. The scan no
longer stops at the `Requirements` row, or a split `Mutation`/`Red if` row after it would go unseen.
*/
export const collectRiskedRequirements = async (root) => {
    const risked = new Set();
    const problems = [];
    const documents = await documentsNamed(root, 'RISKS.md');
    for (const document of documents) {
        let text;
        try {
            text = await readFile(document, 'utf8');
        } catch {
            continue;
        }
        let isOpen = false;
        let riskId = 'RISK-…';
        let headerPipes;
        let hasRequirementsRow;
        const lines = text.split('\n');
        for (const [index, line] of lines.entries()) {
            if (line.startsWith('### ')) {
                isOpen = RISK_HEADING.test(line);
                const heading = /^### (?<id>RISK-[a-z0-9-]+) — /u.exec(line);
                riskId = heading?.groups?.id ?? 'RISK-…';
                headerPipes = undefined;
                hasRequirementsRow = false;
                continue;
            }
            if (!isOpen || !line.trimStart().startsWith('|')) {
                continue;
            }
            const pipes = unescapedPipes(line);
            if (headerPipes === undefined) {
                headerPipes = pipes;
                continue;
            }
            if (pipes !== headerPipes) {
                problems.push(
                    String.raw`${document}:${String(index + 1)}: ${riskId}: a field row has ${String(pipes)} cell boundaries where the header has ${String(headerPipes)}; an unescaped '|' in a value splits the table, so escape it as \|`
                );
            }
            const cells = splitCells(line);
            if (hasRequirementsRow || cells.length < 3 || cells[1].trim() !== 'Requirements') {
                continue;
            }
            hasRequirementsRow = true;
            const markers = cells[2].matchAll(MARKER).toArray();
            for (const [marker] of markers) {
                if (marker.startsWith('REQ-')) {
                    risked.add(marker);
                }
            }
        }
    }
    return { risked, problems };
};

const scanCitations = async (file, declared) => {
    const problems = [];
    const text = await readFile(file, 'utf8');
    for (const [marker] of text.matchAll(MARKER)) {
        if (marker.startsWith('REQ-')) {
            problems.push(
                `${file}: ${marker}: REQ ids are declared, not cited; cite the RISK id that proves it`
            );
            continue;
        }
        if (!declared.has(marker)) {
            problems.push(`${file}: ${marker} is not declared in any REQUIREMENTS.md or RISKS.md`);
        }
    }
    return { problems };
};

export const collectCitations = async (root, declared) => {
    const problems = [];
    for (const group of GROUPS) {
        const members = await subdirectories(path.join(root, group));
        for (const member of members) {
            const files = await testFiles(path.join(root, group, member, 'tests'));
            for (const file of files) {
                const found = await scanCitations(file, declared);
                problems.push(...found.problems);
            }
        }
    }
    const excluded = path.resolve(root, CITATION_FIXTURE);
    for (const tier of ROOT_TEST_TIERS) {
        const files = await testFiles(path.join(root, tier));
        for (const file of files) {
            if (path.resolve(file) === excluded) {
                continue;
            }
            const found = await scanCitations(file, declared);
            problems.push(...found.problems);
        }
    }
    return { problems };
};

export const checkEveryRequirementIsRisked = (declared, risked) => {
    const problems = [];
    for (const [id, document] of declared) {
        if (risked.has(id)) {
            continue;
        }
        problems.push(
            `${document}: ${id} is declared but no risk names it in its Requirements row`
        );
    }
    return problems;
};

/**
A member's requirements live in exactly one place: `<member>/tests/REQUIREMENTS.md`, and its risks
in `<member>/tests/RISKS.md`. `tam` once carried a second copy at the app root, which this gate never
read — dead weight that could silently disagree with the tested one. Fail loudly on any stray
document instead.
*/
const strayProblems = async (root, group, member) => {
    const problems = [];
    for (const fileName of ['REQUIREMENTS.md', 'RISKS.md']) {
        const stray = path.join(root, group, member, fileName);
        try {
            await access(stray);
        } catch {
            // No stray document: the expected case.
            continue;
        }
        const kind = fileName === 'REQUIREMENTS.md' ? 'requirements' : 'risks';
        problems.push(
            `${group}/${member}/${fileName}: ${kind} live in tests/${fileName} — this gate reads no other copy`
        );
    }
    return problems;
};

export const checkStrayDocuments = async (root) => {
    const problems = [];
    for (const group of GROUPS) {
        const members = await subdirectories(path.join(root, group));
        for (const member of members) {
            const found = await strayProblems(root, group, member);
            problems.push(...found);
        }
    }
    return problems;
};

const inspect = async (root) => {
    const problems = [...(await checkStrayDocuments(root))];
    const requirements = await collectRequirements(root);
    const risks = await collectRisks(root);
    problems.push(...requirements.problems, ...risks.problems);
    const declared = new Map([...requirements.declared, ...risks.declared]);
    const citations = await collectCitations(root, declared);
    const { risked, problems: ledgerProblems } = await collectRiskedRequirements(root);
    problems.push(
        ...citations.problems,
        ...ledgerProblems,
        ...checkEveryRequirementIsRisked(requirements.declared, risked)
    );
    return {
        problems,
        requirementCount: requirements.declared.size,
        riskCount: risks.declared.size,
    };
};

/**
The whole chain in the old order: stray documents, declarations, citations, then the coverage
direction. Every reader takes the root and returns its data, so a fixture tree never shares state
with the real one.
*/
export const checkRequirements = async (root) => {
    const { problems } = await inspect(root);
    return problems;
};

const main = async () => {
    const { problems, requirementCount, riskCount } = await inspect(ROOT);
    if (problems.length === 0) {
        console.log(
            `Requirements: ${String(requirementCount)} declared and risked, ${String(riskCount)} risks declared, none dangling.`
        );
        return;
    }
    for (const problem of problems) {
        console.error(problem);
    }
    console.error(`\n${String(problems.length)} requirement-risk-chain problem(s).`);
    process.exitCode = 1;
};

// A module import must not run the gate; only the entry point does.
if (process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url) {
    await main();
}
