// Requirement ids are declared once, in a REQUIREMENTS.md, and cited from the tests that prove
// them: `REQ-NN` is generic (the repo-root file only), `REQ-app-<name>-NN` and
// `REQ-pkg-<name>-NN` are namespaced.
//
// Both directions are checked. A cited id must be declared exactly once; a declared id in a package
// that owns a test tier must be cited by some test, so "is this tested?" can be answered by grep.
// Two kinds of exception are explicit below: a requirement proven outside a test, and a package that
// has no test tier at all (a recorded decision, not a gap).

import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const GROUPS = ['apps', 'packages'];
const SKIPPED = new Set(['__screenshots__']);
// The tag may itself contain dashes: a scaffolded app is named after its directory
// (`test-automation-mindsets`), so `REQ-app-test-automation-mindsets-01` must be a valid id.
const MARKER = /\bREQ-(?:app|pkg)-[a-z0-9]+(?:-[a-z0-9]+)*-\d{2}\b|\bREQ-\d{2}\b/gu;
const DECLARATION = /^### (?<id>REQ-[a-z0-9-]+) — /gmu;
const TEST_TIER_CONFIGS = ['vitest.config.ts', 'playwright.config.ts'];

/**
Requirements proven outside this member's own tests, on purpose: fonts REQ-02 is a bundling rule
enforced by `pnpm verify:dist`, and buildcfg REQ-04 (minification) is proven by `pnpm verify:dist`'s
check that the copied CSS carries no comments or line breaks and the copied HTML no optional closing
tags. buildcfg REQ-05 documents a `tsdown -w` limitation — there is nothing runtime to assert, so it
stays a recorded decision.

e2e-support's page-only suite holds proofs that need a page but no app: the page-only config shape,
the comparator's fixed-fixture proof (`REQ-pkg-e2e-07`) and the settle proof (`waitForSettled`,
`REQ-pkg-e2e-09`). The other helpers run inside the apps' suites, so the app specs that exercise
them are their proof.
*/
const PROVEN_ELSEWHERE = new Set([
    'REQ-pkg-fonts-02',
    'REQ-pkg-buildcfg-04',
    'REQ-pkg-buildcfg-05',
    // URL helpers — the apps' `boot-url.spec.ts` / `theme-style.spec.ts` hash reads.
    'REQ-pkg-e2e-02',
    // Clipboard capture — the apps' `boot-url.spec.ts` / `share-url.spec.ts` write spies.
    'REQ-pkg-e2e-03',
    // Raw pointer helpers — the apps' `curves.spec.ts` / `legend.spec.ts` / `events.spec.ts` drags
    // and `color-picker.spec.ts`'s `dragRange` call.
    'REQ-pkg-e2e-04',
    // Colour-picker entry points — the apps' `color-picker.spec.ts` / `opacity.spec.ts` / `fills.spec.ts`.
    'REQ-pkg-e2e-05',
    // Toolbar controls — the apps' `toolbar.spec.ts` / `toolbar-presets.spec.ts` preset and colour calls.
    'REQ-pkg-e2e-08',
    // Settled capture — every baseline in the apps' `visual.spec.ts` goes through `expectSettledScreenshot`.
    'REQ-pkg-e2e-10',
    // No production import — the `no-src-into-e2e-support` rule in `.dependency-cruiser.mjs`.
    'REQ-pkg-e2e-06',
]);

const declared = new Map();
const cited = new Set();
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
            cited.add(marker);
            if (!declared.has(marker)) {
                problems.push(`${file}: ${marker} is not declared in any REQUIREMENTS.md`);
            }
        }
    }
};

const hasTestTier = async (directory) => {
    for (const config of TEST_TIER_CONFIGS) {
        try {
            await access(path.join(directory, config));
            return true;
        } catch {
            // Try the next config name.
        }
    }
    return false;
};

const checkEveryDeclaredIdIsCited = async () => {
    for (const [id, document] of declared) {
        if (PROVEN_ELSEWHERE.has(id) || cited.has(id)) {
            continue;
        }
        const relative = path.relative(ROOT, document).split(path.sep).join('/');
        const owner = /^(?<group>apps|packages)\/(?<member>[^/]+)\//u.exec(relative);
        // A package with no test tier has decided to prove nothing here; that is recorded elsewhere.
        if (
            owner !== null &&
            !(await hasTestTier(path.join(ROOT, owner.groups.group, owner.groups.member)))
        ) {
            continue;
        }
        problems.push(`${document}: ${id} is declared but no test cites it`);
    }
};

/**
A member's requirements live in exactly one place: `<member>/tests/REQUIREMENTS.md`. `tam` once
carried a second copy at the app root, which this gate never read — dead weight that could silently
disagree with the tested one. Fail loudly on any stray document instead.
*/
const checkRequirementDocumentsLiveInTests = async () => {
    for (const group of GROUPS) {
        const members = await subdirectories(path.join(ROOT, group));
        for (const member of members) {
            const stray = path.join(ROOT, group, member, 'REQUIREMENTS.md');
            try {
                await access(stray);
                problems.push(
                    `${group}/${member}/REQUIREMENTS.md: requirements live in tests/REQUIREMENTS.md — this gate reads no other copy`
                );
            } catch {
                // No stray document: the expected case.
            }
        }
    }
};

await checkRequirementDocumentsLiveInTests();
await collectDeclarations();

for (const group of GROUPS) {
    const members = await subdirectories(path.join(ROOT, group));
    for (const member of members) {
        await collectCitations(path.join(ROOT, group, member, 'tests'));
    }
}

await checkEveryDeclaredIdIsCited();

if (problems.length === 0) {
    console.log(
        `Requirements: ${String(declared.size)} declared ids, ${String(cited.size)} cited, none dangling.`
    );
} else {
    for (const problem of problems) {
        console.error(problem);
    }
    console.error(`\n${String(problems.length)} requirement-link problem(s).`);
    process.exitCode = 1;
}
