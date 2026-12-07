/**
A cross-check of the requirement-to-risk chain in `tools/gate/src/verify-risks.ts`. The gate proves
three directions over the real tree, so each half needs a tree it may shape: a declared `REQ` no
risk's `Requirements` row names, a cited `RISK` no ledger declares, a test citing a declared `REQ`
(tests cite risks, not requirements), a stray ledger, and the cases that must *not* fail (a `—` row,
a risk with no test, a member ledger naming a root `REQ`).

The fixture is one `mkdtemp` root; each case writes its own sub-tree through `writeTree`, so the
readers take the root as an argument and share nothing between cases. The heading separator is the
em dash U+2014 the real ledgers carry; a fixture written with ` - ` would pass a gate that the real
tree fails.
*/
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { checkRequirements } from '../../src/verify-risks';

const fixture = { root: '' };

const DASH = '—';

const base = () => ({
    'REQUIREMENTS.md': `# Requirements\n\n### REQ-01 ${DASH} A shell claim\n`,
    'RISKS.md': `# Risks\n\n### RISK-01 ${DASH} A shell failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-01\` |\n`,
    'apps/alpha/tests/REQUIREMENTS.md': `# Requirements\n\n### REQ-app-alpha-01 ${DASH} An alpha claim\n`,
    'apps/alpha/tests/RISKS.md': `# Risks\n\n### RISK-app-alpha-01 ${DASH} An alpha failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-app-alpha-01\` |\n`,
    'apps/alpha/tests/unit/alpha.test.ts': `/** RISK-app-alpha-01 ${DASH} an alpha proof */\n`,
});

const betaLedgers = () => ({
    'apps/beta/tests/REQUIREMENTS.md': `# Requirements\n\n### REQ-app-beta-01 ${DASH} A beta claim\n`,
    'apps/beta/tests/RISKS.md': `# Risks\n\n### RISK-app-beta-01 ${DASH} A beta failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-app-beta-01\` |\n`,
});

const writeTree = async (files: Record<string, string>) => {
    const root = await mkdtemp(path.join(fixture.root, 'case-'));
    for (const [relative, content] of Object.entries(files)) {
        const target = path.join(root, relative);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, content);
    }
    return root;
};

const rootFile = (root: string, name: string): string => path.join(root, name);

beforeAll(async () => {
    fixture.root = await mkdtemp(path.join(tmpdir(), 'verify-risks-'));
});

afterAll(async () => {
    await rm(fixture.root, { recursive: true, force: true });
});

describe('verify:risks', { timeout: 20_000 }, () => {
    it('a declared REQ no Requirements row names fails', async () => {
        const root = await writeTree({
            ...base(),
            'REQUIREMENTS.md': `# Requirements\n\n### REQ-01 ${DASH} A shell claim\n\n### REQ-02 ${DASH} An unrisked claim\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('REQ-02');
        expect(problems[0]).toContain(rootFile(root, 'REQUIREMENTS.md'));
    });

    it('a risk naming the REQ passes', async () => {
        const root = await writeTree({
            ...base(),
            'REQUIREMENTS.md': `# Requirements\n\n### REQ-01 ${DASH} A shell claim\n\n### REQ-02 ${DASH} A risked claim\n`,
            'RISKS.md': `# Risks\n\n### RISK-01 ${DASH} A shell failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-01\`, \`REQ-02\` |\n`,
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('a `—` row names no REQ', async () => {
        const root = await writeTree({
            ...base(),
            'REQUIREMENTS.md': `# Requirements\n\n### REQ-01 ${DASH} A shell claim\n\n### REQ-02 ${DASH} A riskless claim\n`,
            'RISKS.md': `# Risks\n\n### RISK-01 ${DASH} A shell failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-01\` |\n\n### RISK-02 ${DASH} A second shell failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | ${DASH} |\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('REQ-02');
    });

    it('an undeclared RISK citation fails, naming the file and the id', async () => {
        const root = await writeTree({
            ...base(),
            'apps/alpha/tests/unit/alpha.test.ts': `/** RISK-app-alpha-01 ${DASH} an alpha proof, RISK-99 */\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('RISK-99');
        expect(problems[0]).toContain('alpha.test.ts');
    });

    it('an undeclared RISK cited in a `tests/site` spec fails, naming the file', async () => {
        const root = await writeTree({
            ...base(),
            'tests/site/site.test.ts': `/** RISK-99 ${DASH} a site proof */\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('RISK-99 is not declared');
        expect(problems[0]).toContain('site.test.ts');
    });

    it('an undeclared RISK cited in a `tests/workspace` spec fails, naming the file', async () => {
        const root = await writeTree({
            ...base(),
            'tests/workspace/probe.test.ts': `/** RISK-99 ${DASH} a workspace proof */\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('RISK-99 is not declared');
        expect(problems[0]).toContain('probe.test.ts');
    });

    it('an undeclared RISK cited in a `tools/<tool>/tests` spec fails, naming the file', async () => {
        const root = await writeTree({
            ...base(),
            'tools/gate/tests/unit/probe.test.ts': `/** RISK-99 ${DASH} a tool proof */\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('RISK-99 is not declared');
        expect(problems[0]).toContain('probe.test.ts');
    });

    it('a tools citation of a declared RISK passes and needs no tool ledger', async () => {
        const root = await writeTree({
            ...base(),
            'tools/gate/tests/unit/probe.test.ts': `/** RISK-01 ${DASH} a tool proof */\n`,
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('a member with no ledger fails, naming both missing documents', async () => {
        const root = await writeTree({
            ...base(),
            'apps/beta/tests/unit/beta.test.ts': `/** a beta proof with no ledger */\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(2);
        expect(problems).toContainEqual(
            expect.stringContaining(rootFile(root, 'apps/beta/tests/REQUIREMENTS.md'))
        );
        expect(problems).toContainEqual(
            expect.stringContaining(rootFile(root, 'apps/beta/tests/RISKS.md'))
        );
    });

    it('a test citing a declared REQ fails, because tests cite risks', async () => {
        const root = await writeTree({
            ...base(),
            'apps/alpha/tests/unit/alpha.test.ts': `/** REQ-app-alpha-01 ${DASH} an alpha proof */\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('alpha.test.ts');
        expect(problems[0]).toContain(
            'REQ ids are declared, not cited; cite the RISK id that proves it'
        );
    });

    it('a test citing a declared RISK passes', async () => {
        const root = await writeTree(base());

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('a declared risk with no citing test passes', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': `# Risks\n\n### RISK-01 ${DASH} A gap with no proving test\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-01\` |\n| Status | gap |\n`,
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('a REQ named only by a member ledger passes', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': `# Risks\n\n### RISK-01 ${DASH} A shell failure with no requirement\n\n| Field | Value |\n| --- | --- |\n| Requirements | ${DASH} |\n`,
            'apps/alpha/tests/RISKS.md': `# Risks\n\n### RISK-app-alpha-01 ${DASH} An alpha failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-app-alpha-01\`, \`REQ-01\` |\n`,
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('a stray `<member>/REQUIREMENTS.md` fails', async () => {
        const root = await writeTree({
            ...base(),
            ...betaLedgers(),
            'apps/beta/REQUIREMENTS.md': `# Requirements\n\n### REQ-app-beta-01 ${DASH} A stray claim\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('apps/beta/REQUIREMENTS.md');
        expect(problems[0]).toContain('live in tests/REQUIREMENTS.md');
    });

    it('a stray `<member>/RISKS.md` fails', async () => {
        const root = await writeTree({
            ...base(),
            ...betaLedgers(),
            'apps/beta/RISKS.md': `# Risks\n\n### RISK-app-beta-01 ${DASH} A stray failure\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('apps/beta/RISKS.md');
        expect(problems[0]).toContain('live in tests/RISKS.md');
    });

    it('an unescaped pipe in a field row fails, the escaped form passes', async () => {
        const split = await writeTree({
            ...base(),
            'RISKS.md': `# Risks\n\n### RISK-01 ${DASH} A shell failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-01\` |\n| Mutation | return a || b here |\n`,
        });
        const escaped = await writeTree({
            ...base(),
            'RISKS.md': `# Risks\n\n### RISK-01 ${DASH} A shell failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-01\` |\n| Mutation | return a \\|\\| b here |\n`,
        });

        const problems = await checkRequirements(split);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(`${rootFile(split, 'RISKS.md')}:8: RISK-01:`);
        expect(problems[0]).toContain('unescaped');

        await expect(checkRequirements(escaped)).resolves.toStrictEqual([]);
    });

    it('a Requirements value with an escaped pipe keeps every REQ after it', async () => {
        const root = await writeTree({
            ...base(),
            'REQUIREMENTS.md': `# Requirements\n\n### REQ-01 ${DASH} A shell claim\n\n### REQ-02 ${DASH} An escaped-pipe claim\n`,
            'RISKS.md': `# Risks\n\n### RISK-01 ${DASH} A shell failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-01\` \\| \`REQ-02\` |\n`,
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('an escaped backslash leaves the pipe a boundary, an escaped pipe does not', async () => {
        const evenBackslashes = await writeTree({
            ...base(),
            'RISKS.md': `# Risks\n\n### RISK-01 ${DASH} A shell failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-01\` |\n| Mutation | return a \\\\| b here |\n`,
        });
        const oddBackslashes = await writeTree({
            ...base(),
            'RISKS.md': `# Risks\n\n### RISK-01 ${DASH} A shell failure\n\n| Field | Value |\n| --- | --- |\n| Requirements | \`REQ-01\` |\n| Mutation | return a \\\\\\| b here |\n`,
        });

        const problems = await checkRequirements(evenBackslashes);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(`${rootFile(evenBackslashes, 'RISKS.md')}:8: RISK-01:`);
        expect(problems[0]).toContain('unescaped');

        await expect(checkRequirements(oddBackslashes)).resolves.toStrictEqual([]);
    });
});
