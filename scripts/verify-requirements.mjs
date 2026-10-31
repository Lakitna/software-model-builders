// Requirement ids are declared once, in a REQUIREMENTS.md, and cited from the tests that prove
// them: `REQ-NN` is generic (the repo-root file only), `REQ-app-<name>-NN` and
// `REQ-pkg-<name>-NN` are namespaced. Nothing enforced that pairing, so a marker could quietly
// point at an id that had been moved or deleted.
//
// This checks one direction only: every cited id must be declared exactly once. The reverse is
// legitimate — the config packages have no tests — and checking it would push provenance prose
// back into the docs.

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const GROUPS = ['apps', 'packages'];
const SKIPPED = new Set(['__screenshots__']);
const MARKER = /\bREQ-(?:app|pkg)-[a-z0-9]+-\d{2}\b|\bREQ-\d{2}\b/gu;
const DECLARATION = /^### (?<id>REQ-[a-z0-9-]+) — /gmu;

const declared = new Map();
const problems = [];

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

const declare = (id, document) => {
    const existing = declared.get(id);
    if (existing !== undefined) {
        problems.push(`${document}: ${id} is already declared in ${existing}`);
        return;
    }
    declared.set(id, document);
};

const collectDeclarations = async () => {
    const documents = [path.join(ROOT, 'REQUIREMENTS.md')];
    for (const group of GROUPS) {
        const members = await subdirectories(path.join(ROOT, group));
        for (const member of members) {
            documents.push(path.join(ROOT, group, member, 'tests', 'REQUIREMENTS.md'));
        }
    }

    for (const document of documents) {
        let text;
        try {
            text = await readFile(document, 'utf8');
        } catch {
            continue;
        }
        const ids = text
            .matchAll(DECLARATION)
            .map((match) => match.groups.id)
            .toArray();
        if (ids.length === 0) {
            problems.push(`${document}: no '### REQ-… — ' declaration`);
        }
        for (const id of ids) {
            declare(id, document);
        }
    }
};

const collectCitations = async (directory) => {
    const files = await testFiles(directory);
    for (const file of files) {
        const text = await readFile(file, 'utf8');
        for (const [marker] of text.matchAll(MARKER)) {
            if (!declared.has(marker)) {
                problems.push(`${file}: ${marker} is not declared in any REQUIREMENTS.md`);
            }
        }
    }
};

await collectDeclarations();

for (const group of GROUPS) {
    const members = await subdirectories(path.join(ROOT, group));
    for (const member of members) {
        await collectCitations(path.join(ROOT, group, member, 'tests'));
    }
}

if (problems.length === 0) {
    console.log(`Requirements: ${String(declared.size)} declared ids, every cited id resolves.`);
} else {
    for (const problem of problems) {
        console.error(problem);
    }
    console.error(`\n${String(problems.length)} requirement-link problem(s).`);
    process.exitCode = 1;
}
