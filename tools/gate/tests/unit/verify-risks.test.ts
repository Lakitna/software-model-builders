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

const STATUSES = ['tested', 'partial', 'gap', 'stale', 'suspect', 'untestable'] as const;

interface RiskEntry {
    readonly id: string;
    readonly tier?: string;
    readonly kind?: string;
    readonly status?: string;
    readonly title?: string;
    readonly requirements?: string;
    readonly extraFields?: readonly string[];
}

// A minimal ledger in the real shape: derived summary table, Medium+ totals, and sections.
const ledger = (
    entries: readonly RiskEntry[],
    options: { readonly withTable?: boolean; readonly withTotals?: boolean } = {}
): string => {
    const rows = entries.map((entry) => ({
        tier: 'medium',
        kind: 'model',
        status: 'tested',
        title: 'A failure',
        requirements: DASH,
        ...entry,
    }));
    const counts = new Map<string, number>();
    for (const row of rows) {
        if (row.tier === 'low') {
            continue;
        }
        counts.set(row.status, (counts.get(row.status) ?? 0) + 1);
    }
    const totals = STATUSES.map((status) => `${String(counts.get(status) ?? 0)} ${status}`).join(
        ' · '
    );
    const table = [
        '| Risk | Tier | Kind | Status |',
        '| --- | --- | --- | --- |',
        ...rows.map((row) => `| \`${row.id}\` | ${row.tier} | ${row.kind} | ${row.status} |`),
    ].join('\n');
    const sections = rows
        .map((row) => {
            const fields = [
                `| Kind | ${row.kind} |`,
                `| Requirements | ${row.requirements} |`,
                `| Tier | ${row.tier} |`,
                `| Status | ${row.status} |`,
                ...(row.extraFields ?? []),
            ].join('\n');
            return `### ${row.id} ${DASH} ${row.title}\n\n| Field | Value |\n| --- | --- |\n${fields}\n`;
        })
        .join('\n');
    const parts = ['# Risks', ''];
    if (options.withTotals !== false) {
        parts.push(`Medium+ totals: ${totals}.`, '');
    }
    if (options.withTable !== false) {
        parts.push(table, '');
    }
    parts.push(sections);
    return parts.join('\n');
};

const tableOf = (rows: readonly string[]): string =>
    ['| Risk | Tier | Kind | Status |', '| --- | --- | --- | --- |', ...rows].join('\n');

const riskSection = (
    id: string,
    fields: {
        readonly title?: string;
        readonly tier?: string;
        readonly kind?: string;
        readonly status?: string;
        readonly requirements?: string;
    } = {}
): string => {
    const tier = fields.tier ?? 'medium';
    const kind = fields.kind ?? 'model';
    const status = fields.status ?? 'tested';
    return [
        `### ${id} ${DASH} ${fields.title ?? 'A failure'}`,
        '',
        '| Field | Value |',
        '| --- | --- |',
        `| Kind | ${kind} |`,
        `| Requirements | ${fields.requirements ?? DASH} |`,
        `| Tier | ${tier} |`,
        `| Status | ${status} |`,
    ].join('\n');
};

const base = () => ({
    'REQUIREMENTS.md': `# Requirements\n\n### REQ-01 ${DASH} A shell claim\n`,
    'RISKS.md': ledger([{ id: 'RISK-01', title: 'A shell failure', requirements: '`REQ-01`' }]),
    'apps/alpha/tests/REQUIREMENTS.md': `# Requirements\n\n### REQ-app-alpha-01 ${DASH} An alpha claim\n`,
    'apps/alpha/tests/RISKS.md': ledger([
        {
            id: 'RISK-app-alpha-01',
            title: 'An alpha failure',
            requirements: '`REQ-app-alpha-01`',
        },
    ]),
    'apps/alpha/tests/unit/alpha.test.ts': `/** RISK-app-alpha-01 ${DASH} an alpha proof */\n`,
});

const betaLedgers = () => ({
    'apps/beta/tests/REQUIREMENTS.md': `# Requirements\n\n### REQ-app-beta-01 ${DASH} A beta claim\n`,
    'apps/beta/tests/RISKS.md': ledger([
        {
            id: 'RISK-app-beta-01',
            title: 'A beta failure',
            requirements: '`REQ-app-beta-01`',
        },
    ]),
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
            'RISKS.md': ledger([
                { id: 'RISK-01', title: 'A shell failure', requirements: '`REQ-01`, `REQ-02`' },
            ]),
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('a `—` row names no REQ', async () => {
        const root = await writeTree({
            ...base(),
            'REQUIREMENTS.md': `# Requirements\n\n### REQ-01 ${DASH} A shell claim\n\n### REQ-02 ${DASH} A riskless claim\n`,
            'RISKS.md': ledger([
                { id: 'RISK-01', title: 'A shell failure', requirements: '`REQ-01`' },
                { id: 'RISK-10', title: 'A second shell failure' },
            ]),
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
            'tools/gate/tests/REQUIREMENTS.md': `# Requirements\n\n### REQ-tool-gate-01 ${DASH} A gate claim\n`,
            'tools/gate/tests/RISKS.md': ledger([
                {
                    id: 'RISK-tool-gate-01',
                    title: 'A gate failure',
                    requirements: '`REQ-tool-gate-01`',
                },
            ]),
            'tools/gate/tests/unit/probe.test.ts': `/** RISK-99 ${DASH} a tool proof */\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('RISK-99 is not declared');
        expect(problems[0]).toContain('probe.test.ts');
    });

    it('reads a tool ledger and passes when its risk is cited', async () => {
        const root = await writeTree({
            ...base(),
            'tools/gamma/tests/REQUIREMENTS.md': `# Requirements\n\n### REQ-tool-gamma-01 ${DASH} A gamma claim\n`,
            'tools/gamma/tests/RISKS.md': ledger([
                {
                    id: 'RISK-tool-gamma-01',
                    title: 'A gamma failure',
                    requirements: '`REQ-tool-gamma-01`',
                },
            ]),
            'tools/gamma/tests/unit/gamma.test.ts': `/** RISK-tool-gamma-01 ${DASH} a gamma proof */\n`,
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('a stray tool root ledger fails, naming the tests/ path', async () => {
        const root = await writeTree({
            ...base(),
            'tools/gamma/tests/REQUIREMENTS.md': `# Requirements\n\n### REQ-tool-gamma-01 ${DASH} A gamma claim\n`,
            'tools/gamma/tests/RISKS.md': ledger([
                {
                    id: 'RISK-tool-gamma-01',
                    title: 'A gamma failure',
                    requirements: '`REQ-tool-gamma-01`',
                },
            ]),
            'tools/gamma/REQUIREMENTS.md': `# Requirements\n\n### REQ-tool-gamma-02 ${DASH} A stray claim\n`,
            'tools/gamma/RISKS.md': `# Risks\n\n### RISK-tool-gamma-02 ${DASH} A stray failure\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(2);
        expect(problems).toContainEqual(expect.stringContaining('tools/gamma/REQUIREMENTS.md'));
        expect(problems).toContainEqual(expect.stringContaining('live in tests/REQUIREMENTS.md'));
        expect(problems).toContainEqual(expect.stringContaining('tools/gamma/RISKS.md'));
        expect(problems).toContainEqual(expect.stringContaining('live in tests/RISKS.md'));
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

    it('a tool with no ledger fails, naming both missing documents', async () => {
        const root = await writeTree({
            ...base(),
            'tools/gamma/src/probe.ts': `export const probe = 1;\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(2);
        expect(problems).toContainEqual(
            expect.stringContaining(rootFile(root, 'tools/gamma/tests/REQUIREMENTS.md'))
        );
        expect(problems).toContainEqual(
            expect.stringContaining(rootFile(root, 'tools/gamma/tests/RISKS.md'))
        );
    });

    it('a tool with only a requirements document fails, naming the risks document', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': ledger([
                {
                    id: 'RISK-01',
                    title: 'A shell failure',
                    requirements: '`REQ-01`, `REQ-tool-gamma-01`',
                },
            ]),
            'tools/gamma/tests/REQUIREMENTS.md': `# Requirements\n\n### REQ-tool-gamma-01 ${DASH} A gamma claim\n`,
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'tools/gamma/tests/RISKS.md'));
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
            'RISKS.md': ledger([
                {
                    id: 'RISK-01',
                    title: 'A gap with no proving test',
                    status: 'gap',
                    requirements: '`REQ-01`',
                },
            ]),
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('a REQ named only by a member ledger passes', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': ledger([{ id: 'RISK-01', title: 'A shell failure with no requirement' }]),
            'apps/alpha/tests/RISKS.md': ledger([
                {
                    id: 'RISK-app-alpha-01',
                    title: 'An alpha failure',
                    requirements: '`REQ-app-alpha-01`, `REQ-01`',
                },
            ]),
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
            'RISKS.md': ledger([
                {
                    id: 'RISK-01',
                    title: 'A shell failure',
                    requirements: '`REQ-01`',
                    extraFields: ['| Mutation | return a || b here |'],
                },
            ]),
        });
        const escaped = await writeTree({
            ...base(),
            'RISKS.md': ledger([
                {
                    id: 'RISK-01',
                    title: 'A shell failure',
                    requirements: '`REQ-01`',
                    extraFields: [String.raw`| Mutation | return a \|\| b here |`],
                },
            ]),
        });

        const problems = await checkRequirements(split);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(`${rootFile(split, 'RISKS.md')}:17: RISK-01:`);
        expect(problems[0]).toContain('unescaped');

        await expect(checkRequirements(escaped)).resolves.toStrictEqual([]);
    });

    it('a Requirements value with an escaped pipe keeps every REQ after it', async () => {
        const root = await writeTree({
            ...base(),
            'REQUIREMENTS.md': `# Requirements\n\n### REQ-01 ${DASH} A shell claim\n\n### REQ-02 ${DASH} An escaped-pipe claim\n`,
            'RISKS.md': ledger([
                {
                    id: 'RISK-01',
                    title: 'A shell failure',
                    requirements: '`REQ-01` \\| `REQ-02`',
                },
            ]),
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('an escaped backslash leaves the pipe a boundary, an escaped pipe does not', async () => {
        const evenBackslashes = await writeTree({
            ...base(),
            'RISKS.md': ledger([
                {
                    id: 'RISK-01',
                    title: 'A shell failure',
                    requirements: '`REQ-01`',
                    extraFields: [String.raw`| Mutation | return a \\| b here |`],
                },
            ]),
        });
        const oddBackslashes = await writeTree({
            ...base(),
            'RISKS.md': ledger([
                {
                    id: 'RISK-01',
                    title: 'A shell failure',
                    requirements: '`REQ-01`',
                    extraFields: [String.raw`| Mutation | return a \\\| b here |`],
                },
            ]),
        });

        const problems = await checkRequirements(evenBackslashes);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(`${rootFile(evenBackslashes, 'RISKS.md')}:17: RISK-01:`);
        expect(problems[0]).toContain('unescaped');

        await expect(checkRequirements(oddBackslashes)).resolves.toStrictEqual([]);
    });

    it('a heading with no summary-table row fails, naming the id', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': [
                '# Risks',
                '',
                'Medium+ totals: 1 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.',
                '',
                tableOf(['| `RISK-01` | medium | model | tested |']),
                '',
                riskSection('RISK-01', { requirements: '`REQ-01`' }),
                '',
                riskSection('RISK-02', { title: 'A hidden failure' }),
                '',
            ].join('\n'),
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'RISKS.md'));
        expect(problems[0]).toContain('RISK-02');
        expect(problems[0]).toContain('summary-table row');
    });

    it('a summary-table row with no heading fails, naming the id', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': [
                '# Risks',
                '',
                'Medium+ totals: 2 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.',
                '',
                tableOf([
                    '| `RISK-01` | medium | model | tested |',
                    '| `RISK-02` | medium | model | tested |',
                ]),
                '',
                riskSection('RISK-01', { requirements: '`REQ-01`' }),
                '',
            ].join('\n'),
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'RISKS.md'));
        expect(problems[0]).toContain('RISK-02');
        expect(problems[0]).toContain('section heading');
    });

    it('a Tier mismatch between the table and its section fails, naming the field and id', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': [
                '# Risks',
                '',
                'Medium+ totals: 1 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.',
                '',
                tableOf(['| `RISK-01` | high | model | tested |']),
                '',
                riskSection('RISK-01', { tier: 'medium', requirements: '`REQ-01`' }),
                '',
            ].join('\n'),
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'RISKS.md'));
        expect(problems[0]).toContain('RISK-01');
        expect(problems[0]).toContain('Tier');
    });

    it('a Kind mismatch between the table and its section fails, naming the field and id', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': [
                '# Risks',
                '',
                'Medium+ totals: 1 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.',
                '',
                tableOf(['| `RISK-01` | medium | render | tested |']),
                '',
                riskSection('RISK-01', { kind: 'model', requirements: '`REQ-01`' }),
                '',
            ].join('\n'),
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'RISKS.md'));
        expect(problems[0]).toContain('RISK-01');
        expect(problems[0]).toContain('Kind');
    });

    it('a Status mismatch between the table and its section fails, naming the field and id', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': [
                '# Risks',
                '',
                'Medium+ totals: 1 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.',
                '',
                tableOf(['| `RISK-01` | medium | model | tested |']),
                '',
                riskSection('RISK-01', { status: 'gap', requirements: '`REQ-01`' }),
                '',
            ].join('\n'),
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'RISKS.md'));
        expect(problems[0]).toContain('RISK-01');
        expect(problems[0]).toContain('Status');
    });

    it('a Medium+ totals count that disagrees with the table fails, naming the field and file', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': [
                '# Risks',
                '',
                'Medium+ totals: 0 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.',
                '',
                tableOf(['| `RISK-01` | medium | model | tested |']),
                '',
                riskSection('RISK-01', { requirements: '`REQ-01`' }),
                '',
            ].join('\n'),
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'RISKS.md'));
        expect(problems[0]).toContain('Medium+ totals');
        expect(problems[0]).toContain('tested');
    });

    it('an overcounted Medium+ totals line fails, naming the field and file', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': [
                '# Risks',
                '',
                'Medium+ totals: 2 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.',
                '',
                tableOf(['| `RISK-01` | medium | model | tested |']),
                '',
                riskSection('RISK-01', { requirements: '`REQ-01`' }),
                '',
            ].join('\n'),
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'RISKS.md'));
        expect(problems[0]).toContain(
            "Medium+ totals line says 2 tested, but the table's non-low rows count 1"
        );
    });

    it('a section missing a Status field row fails, naming the file, id and field', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': [
                '# Risks',
                '',
                'Medium+ totals: 1 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.',
                '',
                tableOf(['| `RISK-01` | medium | model | tested |']),
                '',
                `### RISK-01 ${DASH} A shell failure`,
                '',
                '| Field | Value |',
                '| --- | --- |',
                '| Kind | model |',
                '| Requirements | `REQ-01` |',
                '| Tier | medium |',
                '',
            ].join('\n'),
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'RISKS.md'));
        expect(problems[0]).toContain('RISK-01');
        expect(problems[0]).toContain('Status');
    });

    it('a ledger missing its summary table fails, naming the file', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': ledger(
                [{ id: 'RISK-01', title: 'A shell failure', requirements: '`REQ-01`' }],
                { withTable: false }
            ),
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'RISKS.md'));
        expect(problems[0]).toContain('summary table');
    });

    it('a ledger missing its Medium+ totals line fails, naming the file', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': ledger(
                [{ id: 'RISK-01', title: 'A shell failure', requirements: '`REQ-01`' }],
                { withTotals: false }
            ),
        });

        const problems = await checkRequirements(root);

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain(rootFile(root, 'RISKS.md'));
        expect(problems[0]).toContain('Medium+ totals');
    });

    it('a valid ledger with low, partial, tested and gap rows stays green', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': ledger([
                { id: 'RISK-01', requirements: '`REQ-01`' },
                { id: 'RISK-02', tier: 'high', status: 'partial' },
                { id: 'RISK-03', status: 'gap' },
                { id: 'RISK-04', tier: 'low', status: 'low_risk' },
            ]),
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });

    it('the one-low-row zero-tested ledger shape stays green', async () => {
        const root = await writeTree({
            ...base(),
            'RISKS.md': ledger([
                {
                    id: 'RISK-01',
                    tier: 'low',
                    status: 'low_risk',
                    requirements: '`REQ-01`',
                },
            ]),
        });

        await expect(checkRequirements(root)).resolves.toStrictEqual([]);
    });
});
