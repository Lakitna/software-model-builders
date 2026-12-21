/**
`pnpm board lint-commands` reads `## Work`, `## Read first` and `## Evidence` for the shell
traps `agent_memory/model-builders.md` records, and `lint-read-first` compares the backticked paths
and symbols in `## Work` with `## Read first`. Both are read-only advisory reports over a throwaway
fixture root, so a finding is only a non-zero exit and a line naming the ticket.
*/
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../../../../harness/dist/cli.js', import.meta.url));

const fixture = { roots: [] as string[] };

async function makeFixture(files: Record<string, string>): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'kanban-lint-'));
    fixture.roots.push(root);
    for (const [relativePath, content] of Object.entries(files)) {
        const absolute = path.join(root, relativePath);
        await mkdir(path.dirname(absolute), { recursive: true });
        await writeFile(absolute, content);
    }
    return root;
}

/**
A ticket carrying only the sections a lint reads. `status` moves it out of the live board when a
case proves the lint's scope.
*/
function ticket(
    id: string,
    sections: {
        status?: string;
        goal?: string;
        readFirst?: string;
        work?: string;
        assumptions?: string;
        evidence?: string;
        result?: string;
        review?: string;
    } = {}
): string {
    const lines = [
        '---',
        `id: "${id}"`,
        `status: "${sections.status ?? 'todo'}"`,
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-12-06T00:00:00.000Z"',
        'modified: "2026-12-06T00:00:00.000Z"',
        'completedAt: null',
        'labels: []',
        'order: "a00"',
        '---',
        '',
        `# ${id}`,
        '',
    ];
    if (sections.goal !== undefined) {
        lines.push('## Goal', '', sections.goal, '');
    }
    if (sections.readFirst !== undefined) {
        lines.push('## Read first', '', sections.readFirst, '');
    }
    if (sections.work !== undefined) {
        lines.push('## Work', '', sections.work, '');
    }
    if (sections.assumptions !== undefined) {
        lines.push('## Assumptions', '', sections.assumptions, '');
    }
    if (sections.evidence !== undefined) {
        lines.push('## Evidence', '', sections.evidence, '');
    }
    if (sections.result !== undefined) {
        lines.push('## Result', '', sections.result, '');
    }
    if (sections.review !== undefined) {
        lines.push('## Dev lead review', '', sections.review, '');
    }
    return lines.join('\n');
}

function run(root: string, flag: string, arguments_: string[] = []) {
    const command = flag.replace(/^--/u, '');
    const result = spawnSync(process.execPath, [SCRIPT, command, '--dir', 'board', ...arguments_], {
        cwd: root,
        encoding: 'utf8',
    });
    return { exit: result.status, output: result.stdout + result.stderr };
}

interface CommandFinding {
    id: string;
    section: string;
    line: number;
    pattern: string;
    suggestion: string;
}

function isCommandFinding(value: unknown): value is CommandFinding {
    return (
        typeof value === 'object' &&
        value !== null &&
        'id' in value &&
        typeof value.id === 'string' &&
        'section' in value &&
        typeof value.section === 'string' &&
        'line' in value &&
        typeof value.line === 'number' &&
        'pattern' in value &&
        typeof value.pattern === 'string' &&
        'suggestion' in value &&
        typeof value.suggestion === 'string'
    );
}

interface PremiseFinding {
    id: string;
    item: string;
    reason: string;
}

function isPremiseFinding(value: unknown): value is PremiseFinding {
    return (
        typeof value === 'object' &&
        value !== null &&
        'id' in value &&
        typeof value.id === 'string' &&
        'item' in value &&
        typeof value.item === 'string' &&
        'reason' in value &&
        typeof value.reason === 'string'
    );
}

interface ReadFirstFinding {
    id: string;
    work: string;
    missing: string;
}

function isReadFirstFinding(value: unknown): value is ReadFirstFinding {
    return (
        typeof value === 'object' &&
        value !== null &&
        'id' in value &&
        typeof value.id === 'string' &&
        'work' in value &&
        typeof value.work === 'string' &&
        'missing' in value &&
        typeof value.missing === 'string'
    );
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

describe('pnpm board lint-commands (RISK-51)', () => {
    it.each([
        ['rg', 'Run `rg -n TODO src/` to search.'],
        ['pnpm', 'Run `pnpm --filter @repo/ui test -- --watch`.'],
        ['Get-Date', "Stamp it with `Get-Date -Format 'yyyy-MM-ddTHH:mm:ssZ'`."],
        ['capture', 'Capture with `pnpm verify *> ./tmp/verify.log`.'],
        ['Get-Content', 'Read it with `Get-Content ./tmp/verify.log`.'],
    ])('flags the %s trap and names its section and line', async (pattern, command) => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                work: `1. ${command}`,
                readFirst: '`agent_memory/model-builders.md`.',
            }),
        });

        const { exit, output } = run(root, '--lint-commands');

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('Work line');
        expect(output).toContain(pattern);
    });

    it('passes a Select-String or grep proof and a clean ticket', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                work: '1. Search with `Select-String -Pattern TODO src/*.ts` or the `grep` tool.',
            }),
            'board/beta-ticket.md': ticket('beta-ticket', {
                work: '1. Rename `loadTicket` in `scripts/query.mjs`.',
            }),
        });

        const { exit, output } = run(root, '--lint-commands');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('passes the corrected Get-Content/Set-Content encoding form it recommends', async () => {
        // RISK-51: the suggestion must not itself be a finding.
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                work: '1. Read it with `Get-Content -Encoding utf8 ./tmp/verify.log`, then write with `Set-Content -Encoding utf8 ./tmp/out.log`.',
            }),
        });

        const { exit, output } = run(root, '--lint-commands');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('flags a root vitest run of a member spec in Work', async () => {
        // RISK-51: the root project collects tests/workspace only, so a member spec runs nothing.
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                work: '1. Run `pnpm exec vitest run tools/gate/tests/unit/gate.test.ts`.',
            }),
        });

        const { exit, output } = run(root, '--lint-commands');

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('pnpm exec vitest run <member path>');
    });

    it('passes the same line in Evidence', async () => {
        // RISK-51: Evidence may quote the broken form as its reproduction, and the corrected
        // `pnpm --filter … exec vitest` form in Work is not a finding.
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                work: '1. Run `pnpm --filter @repo/harness-board exec vitest run tests/unit/model.test.ts`.',
                evidence: '- `pnpm exec vitest run tools/gate/tests/unit/gate.test.ts` — exit 1.',
            }),
        });

        const { exit, output } = run(root, '--lint-commands');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('still reads Work after a fenced heading', async () => {
        // RISK-51: a fenced `## ` is an example, not the end of the section.
        const work = [
            '1. Read the sample.',
            '',
            '```md',
            '## Example',
            '```',
            '',
            '2. Then run `rg -n TODO src/`.',
        ].join('\n');
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', { work }),
        });

        const { exit, output } = run(root, '--lint-commands');

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('rg');
    });

    it('does not flag a blockquote or a prose comparison as a redirect', async () => {
        // RISK-51: the `>` trap is a redirect target, not any `>` in prose.
        const work = [
            '1. > The output looks like this.',
            '',
            '2. Keep the count > 5 before writing.',
            '',
            '3. Capture with `pnpm verify *> ./tmp/verify.log`.',
        ].join('\n');
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', { work }),
        });

        const { exit, output } = run(root, '--lint-commands', ['--json']);
        const parsed: unknown = JSON.parse(output);
        const rows = Array.isArray(parsed) ? parsed.filter((entry) => isCommandFinding(entry)) : [];

        expect(exit).toBe(1);
        expect(rows).toHaveLength(1);
        expect(rows[0].pattern).toBe('*>/ >');
    });

    it('emits one row per finding as JSON and exits 1', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                work: '1. Run `rg -n TODO src/`.',
            }),
        });

        const { exit, output } = run(root, '--lint-commands', ['--json']);
        const parsed: unknown = JSON.parse(output);
        const rows = Array.isArray(parsed) ? parsed.filter((entry) => isCommandFinding(entry)) : [];

        expect(exit).toBe(1);
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ id: 'alpha-ticket', section: 'Work', pattern: 'rg ' });
        expect(rows[0].line).toBe(7);
        expect(rows[0].suggestion).not.toBe('');
    });

    it('ignores a done/ or archived/ ticket', async () => {
        const root = await makeFixture({
            'board/done/closed-ticket.md': ticket('closed-ticket', {
                status: 'done',
                work: '1. Run `rg -n TODO src/`.',
            }),
            'board/archived/old-ticket.md': ticket('old-ticket', {
                status: 'done',
                work: '1. Run `rg -n TODO src/`.',
            }),
        });

        const { exit, output } = run(root, '--lint-commands');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });
});

describe('pnpm board lint-read-first (RISK-52)', () => {
    it('flags a Work file absent from Read first, naming both', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                readFirst: '`src/other.ts` — the sibling.',
                work: '1. Change `src/missing.ts` to read the flag.',
            }),
        });

        const { exit, output } = run(root, '--lint-read-first');

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('src/missing.ts');
        expect(output).toContain('Read first');
    });

    it('passes a symbol in a file Read first already names', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                readFirst: '`src/known.ts` — the module.',
                work: '1. `src/known.ts` — update `parseArguments`.',
            }),
        });

        const { exit } = run(root, '--lint-read-first');

        expect(exit).toBe(0);
    });

    it('exempts a test path only when the step names a file Read first gives', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                readFirst: '`src/foo.ts` — the source.',
                work: '1. Fix `src/foo.ts`; proving test `tests/workspace/foo.test.ts`.',
            }),
            'board/beta-ticket.md': ticket('beta-ticket', {
                readFirst: '`agent_memory/tests.md` — the rule.',
                work: '1. Add a case to `tests/workspace/new.test.ts`.',
            }),
        });

        const { exit, output } = run(root, '--lint-read-first');

        // RISK-52: the first step's test is proved by a file it names; the second has none.
        expect(exit).toBe(1);
        expect(output).toContain('tests/workspace/new.test.ts');
        expect(output).not.toContain('tests/workspace/foo.test.ts');
    });

    it('reads Read first after a fenced heading', async () => {
        // RISK-52: a fenced `## ` is an example, not the end of the section.
        const readFirst = ['```md', '## Sample', '```', '', '`src/known.ts` — the module.'].join(
            '\n'
        );
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                readFirst,
                work: '1. Change `src/known.ts`.',
            }),
        });

        const { exit } = run(root, '--lint-read-first');

        expect(exit).toBe(0);
    });

    it('keeps an indented bullet in its parent step', async () => {
        // RISK-52: a nested bullet continues the step, so it sees the parent's named file.
        const work = ['1. Change `src/foo.ts`:', '   - rename `parseArguments`.'].join('\n');
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                readFirst: '`src/foo.ts` — the source.',
                work,
            }),
        });

        const { exit } = run(root, '--lint-read-first');

        expect(exit).toBe(0);
    });

    it.each([['RISK-52'], ['Mutation'], ['*.config.ts']])(
        'stays silent for the %s span',
        async (span) => {
            // RISK-52: a ledger id, a prose word and a glob are not Work reading.
            const root = await makeFixture({
                'board/alpha-ticket.md': ticket('alpha-ticket', {
                    readFirst: '`src/known.ts` — the module.',
                    work: `1. See \`${span}\` before writing the change.`,
                }),
            });

            const { exit } = run(root, '--lint-read-first');

            expect(exit).toBe(0);
        }
    );

    it('flags a symbol with no file named in Read first', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                readFirst: '`agent_memory/model-builders.md` — the rules.',
                work: '1. Fix `treeFingerprint` in the checker.',
            }),
        });

        const { exit, output } = run(root, '--lint-read-first');

        expect(exit).toBe(1);
        expect(output).toContain('treeFingerprint');
    });

    it('emits { id, work, missing } as JSON and exits 1', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                work: '1. Change `src/missing.ts`.',
            }),
        });

        const { exit, output } = run(root, '--lint-read-first', ['--json']);
        const parsed: unknown = JSON.parse(output);
        const rows = Array.isArray(parsed)
            ? parsed.filter((entry) => isReadFirstFinding(entry))
            : [];

        expect(exit).toBe(1);
        expect(rows).toHaveLength(1);
        expect(rows[0].id).toBe('alpha-ticket');
        expect(rows[0].work).toContain('src/missing.ts');
        expect(rows[0].missing).toBe('src/missing.ts');
    });

    it('passes a clean ticket', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                readFirst: '`src/known.ts` — the module.',
                work: '1. `src/known.ts` — update `parseArguments`.',
            }),
        });

        const { exit, output } = run(root, '--lint-read-first');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('refuses a combining flag in the same shape as the other reports', async () => {
        const root = await makeFixture({});

        const commands = run(root, '--lint-commands', ['--audit']);
        const readFirst = run(root, '--lint-read-first', ['--stage', 'todo']);

        expect(commands.exit).toBe(1);
        expect(commands.output).toContain('--audit does not combine with --lint-commands');
        expect(readFirst.exit).toBe(1);
        expect(readFirst.output).toContain('--lint-read-first does not combine with --stage');
    });
});

describe('pnpm board lint-premises (RISK-65)', () => {
    it('flags a pasted board count in Goal, naming the ticket and the line', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                goal: '3 tickets in `to-plan` are waiting for review.',
            }),
        });

        const { exit, output } = run(root, '--lint-premises');

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('3 tickets in `to-plan`');
    });

    it('emits { id, item, reason } as JSON and exits 1', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                goal: '3 tickets in `to-plan` are waiting.',
            }),
        });

        const { exit, output } = run(root, '--lint-premises', ['--json']);
        const parsed: unknown = JSON.parse(output);
        const rows = Array.isArray(parsed) ? parsed.filter((entry) => isPremiseFinding(entry)) : [];

        expect(exit).toBe(1);
        expect(rows).toHaveLength(1);
        expect(rows[0].id).toBe('alpha-ticket');
        expect(rows[0].item).toContain('3 tickets in `to-plan`');
        expect(rows[0].reason).not.toBe('');
    });

    it('passes a ticket that points at a ticket id and the policy', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                goal: 'The premise is `board-a-ticket-body-18a0ae2ade` and `agent_memory/model-builders.md` § "A board snapshot is not a ticket premise".',
            }),
        });

        const { exit, output } = run(root, '--lint-premises');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('ignores a done ticket carrying a count', async () => {
        const root = await makeFixture({
            'board/done/closed-ticket.md': ticket('closed-ticket', {
                status: 'done',
                goal: '3 tickets in `to-plan` were waiting.',
            }),
        });

        const { exit, output } = run(root, '--lint-premises');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('skips a count inside a fenced block', async () => {
        const goal = ['See the example:', '', '```md', '3 tickets in `to-plan`', '```'].join('\n');
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', { goal }),
        });

        const { exit, output } = run(root, '--lint-premises');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('flags a column with a nearby numeral without a ticket count', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                goal: 'The `todo` column holds 3 items.',
            }),
        });

        const { exit, output } = run(root, '--lint-premises');

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('board column with a nearby numeral');
    });

    it('flags a ticket-count phrase without a board column', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                goal: 'I counted 4 tickets.',
            }),
        });

        const { exit, output } = run(root, '--lint-premises');

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('board-count phrase');
    });

    it('passes a ticket id pointer even when it carries a count', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                goal: 'See `board-a-ticket-body-18a0ae2ade`: 3 tickets in `to-plan` were waiting.',
            }),
        });

        const { exit, output } = run(root, '--lint-premises');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('ignores an archived ticket carrying a count', async () => {
        const root = await makeFixture({
            'board/archived/old-ticket.md': ticket('old-ticket', {
                status: 'done',
                goal: '3 tickets in `to-plan` were waiting.',
            }),
        });

        const { exit, output } = run(root, '--lint-premises');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('leaves Result and review lines with counts or RISK ids clean', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', {
                goal: 'The premise is `agent_memory/model-builders.md`.',
                result: '`RISK-65` sits near `todo`; 3 tickets in `to-plan` were listed.',
                review: '## Dev lead review — 2026-12-14T22:22:00.000Z\n\n- 5 cards in `review`.',
            }),
        });

        const { exit, output } = run(root, '--lint-premises');

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('refuses a combining report flag in the shared matrix', async () => {
        const root = await makeFixture({});

        const checklist = run(root, '--lint-premises', ['--lint-checklist']);
        const stage = run(root, '--lint-premises', ['--stage', 'todo']);

        expect(checklist.exit).toBe(1);
        expect(checklist.output).toContain(
            '--lint-checklist does not combine with --lint-premises'
        );
        expect(stage.exit).toBe(1);
        expect(stage.output).toContain('--lint-premises does not combine with --stage');
    });
});
