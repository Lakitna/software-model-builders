/**
`pnpm board stats` is the read-only process report over `done/` and `tmp/gate/`: tickets per
`size:*` label with the mean gate wall-clock of the records that exist, the `## Dev lead review`
heading count as a histogram, the merge count and the members it retired, and the `FLAKY_TEST.md`
rows. A superseded member is a retired merge member, not a delivered ticket; a missing gate record is
a gap beside the mean, never a zero sample. Each case runs against a throwaway fixture root carrying
the board, the gate records and the ledger the report reads.
*/
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../../tools/board/src/cli.ts', import.meta.url));

/**
Fixture roots are removed after each test; an object keeps the hook's writes out of module state.
*/
const fixture = { roots: [] as string[] };

async function makeFixture(files: Record<string, string>): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'kanban-stats-'));
    fixture.roots.push(root);
    for (const [relativePath, content] of Object.entries(files)) {
        const absolute = path.join(root, relativePath);
        await mkdir(path.dirname(absolute), { recursive: true });
        await writeFile(absolute, content);
    }
    return root;
}

/**
A `done/` ticket with the frontmatter the query reads; `reviews` appends real `## Dev lead review`
headings and `body` carries a merge member's `## Superseded` close.
*/
function ticket(
    id: string,
    options: { labels?: string[]; reviews?: number; body?: string } = {}
): string {
    const labels = (options.labels ?? []).map((label) => `"${label}"`).join(', ');
    const lines = [
        '---',
        `id: "${id}"`,
        'status: "done"',
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-12-06T00:00:00.000Z"',
        'modified: "2026-12-06T00:00:00.000Z"',
        'completedAt: "2026-12-06T00:00:00.000Z"',
        `labels: [${labels}]`,
        'order: "a00"',
        '---',
        '',
        `# ${id}`,
        '',
    ];
    for (let index = 0; index < (options.reviews ?? 0); index += 1) {
        lines.push(`## Dev lead review - 2026-12-06T00:0${index}:00.000Z`, '', 'Verdict.', '');
    }
    if (options.body !== undefined) {
        lines.push(options.body, '');
    }
    return lines.join('\n');
}

function gateRecord(ticketId: string, gate: string, durationMs: number): string {
    return JSON.stringify(
        {
            gate,
            ticket: ticketId,
            exit: 0,
            startedAt: '2026-12-06T00:00:00.000Z',
            finishedAt: '2026-12-06T00:01:00.000Z',
            durationMs,
            tree: 'fixture',
        },
        undefined,
        2
    );
}

const FLAKE_LEDGER = [
    '# Flaky tests',
    '',
    '| Test | Engine | Spec | Round | Note |',
    '| ---- | ------ | ---- | ----- | ---- |',
    '| needs a boot | chromium | apps/a.spec.ts | 2026-12-06 | first |',
    '| needs a boot | firefox | apps/a.spec.ts | 2026-12-06 | second |',
    '| needs a boot | chromium | apps/a.spec.ts | 2026-12-06 | third |',
    '',
].join('\n');

interface SizeRow {
    size: string;
    tickets: number;
    samples: number;
    meanDurationMs: number | null;
    missingRecords: number;
}

interface Stats {
    delivered: number;
    sizes: SizeRow[];
    reviewRounds: { rounds: number; tickets: number }[];
    merges: { count: number; retiredMembers: number };
    flakes: { found: boolean; rows: number; distinct: number };
}

function isStats(value: unknown): value is Stats {
    return typeof value === 'object' && value !== null && 'sizes' in value && 'merges' in value;
}

function runStats(
    root: string,
    ...arguments_: string[]
): {
    exit: number | null;
    output: string;
} {
    const result = spawnSync(process.execPath, [SCRIPT, 'stats', '--dir', 'board', ...arguments_], {
        cwd: root,
        encoding: 'utf8',
    });
    return { exit: result.status, output: result.stdout + result.stderr };
}

function parseStats(root: string): { exit: number | null; stats: Stats | undefined } {
    const { exit, output } = runStats(root, '--json');
    const parsed: unknown = exit === 0 ? JSON.parse(output) : undefined;
    return { exit, stats: isStats(parsed) ? parsed : undefined };
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

/**
A board with one ticket per size, a superseded pair under two umbrellas, one missing record and a
three-row flake ledger: every number the report prints has a fixture behind it.
*/
async function statsBoardFixture(): Promise<string> {
    return makeFixture({
        'board/done/delivered-1.md': ticket('delivered-1', {
            labels: ['size:s'],
            reviews: 1,
        }),
        'board/done/delivered-2.md': ticket('delivered-2', {
            labels: ['size:s'],
            reviews: 2,
        }),
        'board/done/umbrella.md': ticket('umbrella', {
            labels: ['size:m'],
            reviews: 1,
        }),
        'board/done/large.md': ticket('large', { labels: ['size:l'] }),
        'board/done/member-a.md': ticket('member-a', {
            labels: ['size:xs', 'superseded'],
            body: '## Superseded - 2026-12-06T00:00:00.000Z\n\nMerged into `umbrella`.',
        }),
        'board/done/member-b.md': ticket('member-b', {
            labels: ['size:xs', 'superseded'],
            body: '## Superseded - 2026-12-06T00:00:00.000Z\n\nMerged into `umbrella-2`.',
        }),
        'tmp/gate/delivered-1/verify.exit.json': gateRecord('delivered-1', 'verify', 1000),
        'tmp/gate/delivered-1/test.exit.json': gateRecord('delivered-1', 'test', 500),
        'tmp/gate/delivered-2/verify.exit.json': gateRecord('delivered-2', 'verify', 3000),
        'tmp/gate/umbrella/verify.exit.json': gateRecord('umbrella', 'verify', 2000),
        'FLAKY_TEST.md': FLAKE_LEDGER,
    });
}

describe('pnpm board stats (RISK-55)', () => {
    it('counts a known fixture ticket size and its records, excluding superseded members (RISK-55)', async () => {
        const root = await statsBoardFixture();

        const { exit, stats } = parseStats(root);

        expect(exit).toBe(0);
        expect(stats?.delivered).toBe(4);
        expect(stats?.sizes).toEqual([
            // eslint-disable-next-line unicorn/no-null -- the report's JSON shape uses null for a gap.
            { size: 'size:l', tickets: 1, samples: 0, meanDurationMs: null, missingRecords: 1 },
            { size: 'size:m', tickets: 1, samples: 1, meanDurationMs: 2000, missingRecords: 0 },
            { size: 'size:s', tickets: 2, samples: 2, meanDurationMs: 2250, missingRecords: 0 },
        ]);
        expect(stats?.merges).toEqual({ count: 2, retiredMembers: 2 });
    });

    it('counts the review headings of delivered tickets as a histogram (RISK-55)', async () => {
        const root = await statsBoardFixture();

        const { exit, stats } = parseStats(root);

        expect(exit).toBe(0);
        expect(stats?.reviewRounds).toEqual([
            { rounds: 0, tickets: 1 },
            { rounds: 1, tickets: 2 },
            { rounds: 2, tickets: 1 },
        ]);
    });

    it('ignores a review heading quoted in a fenced example (RISK-55)', async () => {
        const root = await makeFixture({
            'board/done/quoted.md': ticket('quoted', {
                labels: ['size:s'],
                reviews: 1,
                body: '```md\n## Dev lead review - 2026-12-06T00:00:00.000Z\n\nVerdict.\n```',
            }),
        });

        const { exit, stats } = parseStats(root);

        expect(exit).toBe(0);
        expect(stats?.reviewRounds).toEqual([{ rounds: 1, tickets: 1 }]);
    });

    it('keeps a delivered ticket that quotes the merge close in a fence (RISK-55)', async () => {
        const root = await makeFixture({
            'board/done/quoted.md': ticket('quoted', {
                labels: ['size:s'],
                reviews: 1,
                body: '```md\n## Superseded - 2026-12-06T00:00:00.000Z\n\nMerged into `umbrella`.\n```',
            }),
        });

        const { exit, stats } = parseStats(root);

        expect(exit).toBe(0);
        expect(stats?.delivered).toBe(1);
        expect(stats?.merges).toEqual({ count: 0, retiredMembers: 0 });
    });

    it('reads the umbrella from the real merge close, not a fenced example (RISK-55)', async () => {
        const root = await makeFixture({
            'board/done/member-1.md': ticket('member-1', {
                labels: ['size:xs', 'superseded'],
                body: [
                    '```md',
                    '## Superseded - 2026-12-06T00:00:00.000Z',
                    '',
                    'Merged into `fake-umbrella`.',
                    '```',
                    '',
                    '## Superseded - 2026-12-06T01:00:00.000Z',
                    '',
                    'Merged into `real-umbrella`.',
                ].join('\n'),
            }),
            'board/done/member-2.md': ticket('member-2', {
                labels: ['size:xs', 'superseded'],
                body: '## Superseded - 2026-12-06T00:00:00.000Z\n\nMerged into `real-umbrella`.',
            }),
        });

        const { exit, stats } = parseStats(root);

        expect(exit).toBe(0);
        expect(stats?.merges).toEqual({ count: 1, retiredMembers: 2 });
    });

    it('counts the flake ledger rows and the distinct test x engine pairs (RISK-55)', async () => {
        const root = await statsBoardFixture();

        const { exit, stats } = parseStats(root);

        expect(exit).toBe(0);
        expect(stats?.flakes).toEqual({ found: true, rows: 3, distinct: 2 });
    });

    it('reports a missing record as a gap, not a zero-duration sample (RISK-55)', async () => {
        const root = await makeFixture({
            'board/done/pruned.md': ticket('pruned', { labels: ['size:s'], reviews: 1 }),
        });

        const { exit, stats } = parseStats(root);

        expect(exit).toBe(0);
        expect(stats?.sizes).toEqual([
            // eslint-disable-next-line unicorn/no-null -- the report's JSON shape uses null for a gap.
            { size: 'size:s', tickets: 1, samples: 0, meanDurationMs: null, missingRecords: 1 },
        ]);
    });

    it('prints the known size, review and duration numbers for a human (RISK-55)', async () => {
        const root = await statsBoardFixture();

        const { exit, output } = runStats(root);

        expect(exit).toBe(0);
        expect(output).toContain(
            'size:s: 2 ticket(s), mean gate 2250 ms (2 ticket(s) with a record, 0 missing)'
        );
        expect(output).toContain('1: 2 ticket(s)');
        expect(output).toContain('merges: 2 umbrella(s), 2 retired member(s)');
        expect(output).toContain('flakes: 3 ledger row(s), 2 distinct test(s)');
    });

    it('refuses a combining flag in the same shape as the other own reports (RISK-55)', async () => {
        const root = await statsBoardFixture();

        const filter = runStats(root, '--stage', 'done');
        const archive = runStats(root, '--include-archive');

        expect(filter.exit).toBe(1);
        expect(filter.output).toContain('--stats does not combine with --stage');
        expect(filter.output).toContain('Usage:');
        expect(archive.exit).toBe(1);
        expect(archive.output).toContain('--stats does not combine with --include-archive');
    });

    it('refuses an unexpected positional with the usage block (RISK-55)', async () => {
        const root = await statsBoardFixture();

        const { exit, output } = runStats(root, 'extra');

        expect(exit).toBe(1);
        expect(output).toContain('Unexpected argument "extra".');
        expect(output).toContain('Usage:');
    });
});
