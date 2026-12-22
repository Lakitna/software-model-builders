// Requirement ids are declared once, in a REQUIREMENTS.md: `REQ-NN` is generic (the repo-root file
// only), `REQ-app-<name>-NN`, `REQ-harness-<name>-NN`, `REQ-pkg-<name>-NN` and `REQ-tool-<name>-NN` are namespaced. A test cites
// the `RISK` id that proves the requirement, never the requirement itself. Risk ids follow the same shapes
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

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isRequirementId, MARKER } from './ids';
import {
    GROUPS,
    SKIPPED,
    checkEveryRequirementIsRisked,
    checkStrayDocuments,
    collectRequirements,
    collectRiskedRequirements,
    collectRisks,
    subdirectories,
} from './verify-risks-ledger';
import { checkRiskLedgerSummaries } from './verify-risks-summary';

export {
    checkEveryRequirementIsRisked,
    checkStrayDocuments,
    collectRequirements,
    collectRiskedRequirements,
    collectRisks,
} from './verify-risks-ledger';
export { checkRiskLedgerSummaries } from './verify-risks-summary';

// The built entry runs from `harness/dist/`, two levels under the checkout root; the same folder
// holds `check-result.js` when tsdown inlines this module into it.
const ROOT = fileURLToPath(new URL('../..', import.meta.url));
// The root `tests/` tiers are citation surfaces too, but this one file deliberately holds `REQ`
// fixture strings, so it is excluded by resolved path rather than exempting a whole tier. The file
// moved to the harness tier with the gate; the exclusion moved with it.
const CITATION_FIXTURE = path.join('harness', 'gate', 'tests', 'unit', 'verify-risks.test.ts');

/**
Every root `tests/<tier>` directory is a citation surface; discovered rather than named, so the
engine carries no product tier path.
*/
const rootTestTiers = async (root: string): Promise<string[]> => {
    try {
        const entries = await readdir(path.join(root, 'tests'), { withFileTypes: true });
        return entries
            .filter((entry) => entry.isDirectory() && !SKIPPED.has(entry.name))
            .map((entry) => path.join('tests', entry.name));
    } catch {
        return [];
    }
};

const testFiles = async (directory: string): Promise<string[]> => {
    const found: string[] = [];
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

const scanCitations = async (
    file: string,
    declared: Map<string, string>
): Promise<{ problems: string[] }> => {
    const problems: string[] = [];
    const text = await readFile(file, 'utf8');
    for (const [marker] of text.matchAll(MARKER)) {
        if (isRequirementId(marker)) {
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

export const collectCitations = async (
    root: string,
    declared: Map<string, string>
): Promise<{ problems: string[] }> => {
    const problems: string[] = [];
    const excluded = path.resolve(root, CITATION_FIXTURE);
    const scanTier = async (directory: string): Promise<void> => {
        const files = await testFiles(directory);
        for (const file of files) {
            if (path.resolve(file) === excluded) {
                continue;
            }
            const found = await scanCitations(file, declared);
            problems.push(...found.problems);
        }
    };
    for (const group of GROUPS) {
        const members = await subdirectories(path.join(root, group));
        for (const member of members) {
            await scanTier(path.join(root, group, member, 'tests'));
        }
    }
    for (const tier of await rootTestTiers(root)) {
        await scanTier(path.join(root, tier));
    }
    return { problems };
};

interface Report {
    readonly problems: string[];
    readonly requirementCount: number;
    readonly riskCount: number;
}

const inspect = async (root: string): Promise<Report> => {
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
        ...(await checkRiskLedgerSummaries(root)),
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
export const checkRequirements = async (root: string): Promise<string[]> => {
    const { problems } = await inspect(root);
    return problems;
};

const main = async (): Promise<void> => {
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

// A module import must not run the gate; only the entry point does. `check-result` imports this
// module (`check-result/collect.ts`), and a self-contained build inlines it into `check-result.js`,
// where `import.meta.url` equals that entry — so an identity guard would fire this `main()` there.
// The guard names the entry file instead.
const ENTRY_NAMES = new Set(['verify-risks.js', 'verify-risks.ts']);
const entry = process.argv.at(1);
if (entry !== undefined && ENTRY_NAMES.has(path.basename(entry))) {
    await main();
}
