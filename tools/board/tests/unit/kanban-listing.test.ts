/**
`tools/board/src/cli.ts list` lists the live board, and `archived/` is history. A `done` ticket in `done/` and
an archived legacy close both carry `status: "done"`, so a status-only listing would present history
as the done column. `done` is therefore a folder match: `--stage done` reads `done/` alone — never a
root-level file that merely carries `status: "done"` — and skips `archived/` unless
`--include-archive` is passed, matching `--audit`. Each case runs the CLI against a throwaway
fixture root holding one ticket per location, all `status: "done"`.
*/
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

/**
 * The listing path runs the board tool's `list` command; the `cites`/`merge-candidates` half runs
 * the tool's own report commands.
 */
const LIST_SCRIPT = fileURLToPath(new URL('../../src/cli.ts', import.meta.url));

/**
 * Fixture roots are removed after each test; an object keeps the hook's writes out of module state.
 */
const fixture = { roots: [] as string[] };

async function makeFixture(files: Record<string, string>): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'kanban-listing-'));
    fixture.roots.push(root);
    for (const [relativePath, content] of Object.entries(files)) {
        const absolute = path.join(root, relativePath);
        await mkdir(path.dirname(absolute), { recursive: true });
        await writeFile(absolute, content);
    }
    return root;
}

/**
A parsed ticket with the minimum frontmatter the query reads. Every fixture file shares a status, so
only the location distinguishes the live done column from the archive.
*/
function ticket(id: string): string {
    return [
        '---',
        `id: "${id}"`,
        'status: "done"',
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-12-05T00:00:00.000Z"',
        'modified: "2026-12-05T00:00:00.000Z"',
        'completedAt: "2026-12-05T00:00:00.000Z"',
        'labels: []',
        'order: "a00"',
        '---',
        '',
        `# ${id}`,
        '',
    ].join('\n');
}

/**
A `to-plan` ticket for the merge-candidate report: its labels drive the grouping, `order` fixes
the group order, and `preconditions` writes a real `## Preconditions` section another member can be
named in.
*/
function candidate(
    id: string,
    labels: string[],
    options: { order?: string; status?: string; title?: string; preconditions?: string } = {}
): string {
    const lines = [
        '---',
        `id: "${id}"`,
        `status: "${options.status ?? 'to-plan'}"`,
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-12-05T00:00:00.000Z"',
        'modified: "2026-12-05T00:00:00.000Z"',
        'completedAt: null',
        `labels: [${labels.map((label) => `"${label}"`).join(', ')}]`,
        `order: "${options.order ?? 'a00'}"`,
        '---',
        '',
        `# ${options.title ?? id}`,
        '',
    ];
    if (options.preconditions !== undefined) {
        lines.push('## Preconditions', '', options.preconditions, '');
    }
    return lines.join('\n');
}

/**
A ticket for the `--cites` report: its body carries the citations a needle scans, and `status` and
location decide whether the query should list it.
*/
function citingTicket(
    id: string,
    body: string,
    options: { status?: string; order?: string } = {}
): string {
    return [
        '---',
        `id: "${id}"`,
        `status: "${options.status ?? 'todo'}"`,
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-12-05T00:00:00.000Z"',
        'modified: "2026-12-05T00:00:00.000Z"',
        'completedAt: null',
        'labels: []',
        `order: "${options.order ?? 'a00'}"`,
        '---',
        '',
        `# ${id}`,
        '',
        body,
        '',
    ].join('\n');
}

/**
The `--cites --json` shape: one row per matching ticket, exactly the fields the ticket names.
*/
interface CiteRow {
    id: string;
    status: string;
    title: string;
    matches: string[];
}

function isCiteRow(value: unknown): value is CiteRow {
    return typeof value === 'object' && value !== null && 'matches' in value && 'id' in value;
}

/**
The `--merge-candidates --json` shape: one row per group, exactly the fields the ticket names.
*/
interface MergeGroup {
    members: { id: string; title: string; size: string }[];
    labels: string[];
    position: string | null;
}

function isMergeGroup(value: unknown): value is MergeGroup {
    return typeof value === 'object' && value !== null && 'members' in value && 'labels' in value;
}

function runCandidates(root: string): {
    exit: number | null;
    groups: MergeGroup[];
    output: string;
} {
    const { exit, output } = runReport(root, '--merge-candidates', '--json');
    let groups: MergeGroup[] = [];
    if (exit === 0) {
        const parsed: unknown = JSON.parse(output);
        groups = Array.isArray(parsed) ? parsed.filter(isMergeGroup) : [];
    }
    return { exit, groups, output };
}

/**
A parsed JSON row is a ticket when it carries a string `id`; the query's shape otherwise is not this
test's concern, so the guard keeps `JSON.parse`'s `any` out of the assertion.
*/
function isTicket(value: unknown): value is { id: string } {
    return (
        typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string'
    );
}

/**
 * The read-only reports run the board tool's own commands. The fixtures pass their features
 * directory as `--dir board`.
 */
function runReport(root: string, ...arguments_: string[]): { exit: number | null; output: string } {
    const [first, ...rest] = arguments_;
    const command = first.replace(/^--/u, '');
    const result = spawnSync(process.execPath, [LIST_SCRIPT, command, '--dir', 'board', ...rest], {
        cwd: root,
        encoding: 'utf8',
    });
    return {
        exit: result.status,
        output: result.stdout + result.stderr,
    };
}

/**
 * The listing path now runs `tools/board`'s `list` command. The fixtures still pass their features
 * directory as the first positional (`board`).
 */
function runList(root: string, ...arguments_: string[]): { exit: number | null; output: string } {
    const result = spawnSync(process.execPath, [LIST_SCRIPT, 'list', 'board', ...arguments_], {
        cwd: root,
        encoding: 'utf8',
    });
    return {
        exit: result.status,
        output: result.stdout + result.stderr,
    };
}

async function doneAndArchivedFixture(): Promise<string> {
    return makeFixture({
        'board/done/live-close.md': ticket('live-close'),
        'board/archived/archived-close.md': ticket('archived-close'),
    });
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

describe('pnpm board list archive scope', () => {
    it('--stage done lists only the done/ ticket', async () => {
        const root = await doneAndArchivedFixture();

        const { exit, output } = runList(root, '--stage', 'done');

        expect(exit).toBe(0);
        expect(output).toContain('live-close');
        expect(output).not.toContain('archived-close');
        expect(output).toContain('done - 1 ticket(s)');
    });

    it('--stage done --include-archive also lists the archived/ ticket', async () => {
        const root = await doneAndArchivedFixture();

        const { exit, output } = runList(root, '--stage', 'done', '--include-archive');

        expect(exit).toBe(0);
        expect(output).toContain('live-close');
        expect(output).toContain('archived-close');
        expect(output).toContain('done - 2 ticket(s)');
    });

    it('the unfiltered listing skips archived/ unless --include-archive is passed', async () => {
        const root = await doneAndArchivedFixture();

        const defaultListing = runList(root);
        const inclusive = runList(root, '--include-archive');

        expect(defaultListing.exit).toBe(0);
        expect(defaultListing.output).toContain('any stage (live board)');
        expect(defaultListing.output).not.toContain('archived-close');
        expect(inclusive.exit).toBe(0);
        expect(inclusive.output).toContain('any stage (with archive)');
        expect(inclusive.output).not.toContain('any stage (live board)');
        expect(inclusive.output).toContain('archived-close');
    });

    it('--stage done --json omits the archived/ ticket', async () => {
        const root = await doneAndArchivedFixture();

        const { exit, output } = runList(root, '--stage', 'done', '--json');
        const parsed: unknown = JSON.parse(output);
        const ids = Array.isArray(parsed)
            ? parsed.map((item: unknown) => (isTicket(item) ? item.id : ''))
            : [];

        expect(exit).toBe(0);
        expect(ids).toEqual(['live-close']);
    });

    it('--stage done excludes a root-level status: done file, with or without --include-archive', async () => {
        const root = await makeFixture({
            'board/done/live-close.md': ticket('live-close'),
            'board/archived/archived-close.md': ticket('archived-close'),
            'board/misfiled-close.md': ticket('misfiled-close'),
        });

        const liveOnly = runList(root, '--stage', 'done');
        const inclusive = runList(root, '--stage', 'done', '--include-archive');

        expect(liveOnly.exit).toBe(0);
        expect(liveOnly.output).toContain('live-close');
        expect(liveOnly.output).not.toContain('misfiled-close');
        expect(liveOnly.output).toContain('done - 1 ticket(s)');
        expect(inclusive.exit).toBe(0);
        expect(inclusive.output).toContain('live-close');
        expect(inclusive.output).toContain('archived-close');
        expect(inclusive.output).not.toContain('misfiled-close');
        expect(inclusive.output).toContain('done - 2 ticket(s)');
    });
});

/**
 * `loadTicket()` returns a row for any document with frontmatter, even one carrying no `id` and no
 * heading, and prints its path in place of the id and `(none)` in place of the title. The board
 * `list` must do the same, so a stray frontmatter document is not silently dropped from the column
 * and its row is not rendered with an `undefined` title.
 */
describe('kanban-listing no-id', () => {
    it('lists a frontmatter document with no id', async () => {
        const root = await makeFixture({
            'board/no-id.md': [
                '---',
                'status: "todo"',
                'priority: "medium"',
                'labels: []',
                'order: "a00"',
                '---',
                '',
            ].join('\n'),
        });

        const listed = runList(root, '--stage', 'todo');

        expect(listed.exit).toBe(0);
        expect(listed.output).toContain('no-id.md');
        expect(listed.output).toContain('title: (none)');
    });
});

/**
`to-plan` is a real column between analysis and todo: `--stage to-plan` lists a ticket carrying it,
and the merge-candidate report treats it exactly like a `todo` one. RISK-28.
*/
describe('pnpm board list lists the to-plan column (RISK-28)', () => {
    it('lists a to-plan ticket', async () => {
        const root = await makeFixture({
            'board/planned.md': candidate('planned', ['area:canvas', 'size:s'], {
                status: 'to-plan',
            }),
        });

        const { exit, output } = runList(root, '--stage', 'to-plan');

        expect(exit).toBe(0);
        expect(output).toContain('planned');
        expect(output).toContain('to-plan');
    });
});

/**
`--merge-candidates` groups the live `to-plan` and `todo` columns by area labels and lists the
union `risk:*`/`test-gap` labels an umbrella would carry. It is advisory and never writes; the cases
pin the machine-checkable subset only.
*/
describe('pnpm board merge-candidates (RISK-28)', () => {
    it('groups two sub-m todo tickets that share an area (RISK-28)', async () => {
        const root = await makeFixture({
            'board/alpha.md': candidate('alpha', ['area:canvas', 'size:xs'], {
                order: 'a01',
                status: 'todo',
            }),
            'board/beta.md': candidate('beta', ['area:canvas', 'size:s'], {
                order: 'a02',
                status: 'todo',
            }),
        });

        const { exit, groups } = runCandidates(root);

        expect(exit).toBe(0);
        expect(groups).toHaveLength(1);
        expect(groups[0].members.map((member) => member.id)).toEqual(['alpha', 'beta']);
    });

    it('groups a to-plan ticket with a todo ticket that share an area (RISK-28)', async () => {
        const root = await makeFixture({
            'board/alpha.md': candidate('alpha', ['area:canvas', 'size:xs'], { order: 'a01' }),
            'board/beta.md': candidate('beta', ['area:canvas', 'size:s'], {
                order: 'a02',
                status: 'todo',
            }),
        });

        const { exit, groups } = runCandidates(root);

        expect(exit).toBe(0);
        expect(groups).toHaveLength(1);
        expect(groups[0].members.map((member) => member.id)).toEqual(['alpha', 'beta']);
    });

    it('does not report an in-progress pair (RISK-28)', async () => {
        const root = await makeFixture({
            'board/alpha.md': candidate('alpha', ['area:canvas', 'size:xs'], {
                order: 'a01',
                status: 'in-progress',
            }),
            'board/beta.md': candidate('beta', ['area:canvas', 'size:s'], {
                order: 'a02',
                status: 'in-progress',
            }),
        });

        const { exit, groups } = runCandidates(root);

        expect(exit).toBe(0);
        expect(groups).toEqual([]);
    });

    it('does not report a to-analyze pair (RISK-28)', async () => {
        const root = await makeFixture({
            'board/alpha.md': candidate('alpha', ['area:canvas', 'size:xs'], {
                order: 'a01',
                status: 'to-analyze',
            }),
            'board/beta.md': candidate('beta', ['area:canvas', 'size:s'], {
                order: 'a02',
                status: 'to-analyze',
            }),
        });

        const { exit, groups } = runCandidates(root);

        expect(exit).toBe(0);
        expect(groups).toEqual([]);
    });

    it('groups two sub-m tickets that share an area and lists the union risk and test-gap labels (RISK-28)', async () => {
        const root = await makeFixture({
            'board/alpha-one.md': candidate(
                'alpha-one',
                ['area:canvas', 'size:xs', 'risk:app-a-01'],
                { order: 'a01' }
            ),
            'board/alpha-two.md': candidate(
                'alpha-two',
                ['area:canvas', 'size:s', 'risk:app-a-02', 'test-gap'],
                { order: 'a02' }
            ),
        });

        const { exit, groups } = runCandidates(root);

        expect(exit).toBe(0);
        expect(groups).toHaveLength(1);
        expect(groups[0].members.map((member) => member.id)).toEqual(['alpha-one', 'alpha-two']);
        expect(groups[0].members.map((member) => member.size)).toEqual(['size:xs', 'size:s']);
        expect(groups[0].labels).toEqual(['risk:app-a-01', 'risk:app-a-02', 'test-gap']);
        expect(groups[0].position).toBe('a01');
    });

    it('excludes a member sized m from the group (RISK-28)', async () => {
        const root = await makeFixture({
            'board/alpha.md': candidate('alpha', ['area:canvas', 'size:xs'], { order: 'a01' }),
            'board/beta.md': candidate('beta', ['area:canvas', 'size:s'], { order: 'a02' }),
            'board/gamma.md': candidate('gamma', ['area:canvas', 'size:m'], { order: 'a03' }),
        });

        const { exit, groups } = runCandidates(root);

        expect(exit).toBe(0);
        expect(groups).toHaveLength(1);
        expect(groups[0].members.map((member) => member.id)).toEqual(['alpha', 'beta']);
    });

    it('excludes a member named in another ticket\u{2019}s Preconditions (RISK-28)', async () => {
        const root = await makeFixture({
            'board/alpha.md': candidate('alpha', ['area:canvas', 'size:xs'], { order: 'a01' }),
            'board/beta.md': candidate('beta', ['area:canvas', 'size:xs'], { order: 'a02' }),
            'board/gamma.md': candidate('gamma', ['area:canvas', 'size:xs'], { order: 'a03' }),
            'board/consumer.md': candidate('consumer', ['area:other', 'size:m'], {
                status: 'todo',
                preconditions: '- `beta` must land first.',
            }),
        });

        const { exit, groups } = runCandidates(root);

        expect(exit).toBe(0);
        expect(groups).toHaveLength(1);
        expect(groups[0].members.map((member) => member.id)).toEqual(['alpha', 'gamma']);
    });

    it('does not report a lone sub-m ticket (RISK-28)', async () => {
        const root = await makeFixture({
            'board/alpha.md': candidate('alpha', ['area:canvas', 'size:xs']),
            'board/beta.md': candidate('beta', ['area:plot', 'size:s']),
        });

        const { exit, groups } = runCandidates(root);
        const text = runReport(root, '--merge-candidates');

        expect(exit).toBe(0);
        expect(groups).toEqual([]);
        expect(text.output).toContain('No merge candidate group');
    });

    it('lists the pair in the text report and omits the barred member (RISK-28)', async () => {
        const root = await makeFixture({
            'board/alpha.md': candidate('alpha', ['area:canvas', 'size:xs'], { order: 'a01' }),
            'board/beta.md': candidate('beta', ['area:canvas', 'size:s'], { order: 'a02' }),
            'board/gamma.md': candidate('gamma', ['area:canvas', 'size:xs'], { order: 'a03' }),
            'board/blocker.md': candidate('blocker', ['area:other', 'size:m'], {
                status: 'todo',
                preconditions: '- `alpha` must land first.',
            }),
        });

        const { exit, output } = runReport(root, '--merge-candidates');

        expect(exit).toBe(0);
        expect(output).toContain('beta');
        expect(output).toContain('gamma');
        expect(output).not.toContain('alpha');
        expect(output).toContain('1 merge candidate group(s)');
    });

    it('refuses a combining filter or --include-archive in the same shape as --audit (RISK-28)', async () => {
        const root = await makeFixture({
            'board/alpha.md': candidate('alpha', ['area:canvas', 'size:xs']),
        });

        const filter = runReport(root, '--merge-candidates', '--stage', 'to-plan');
        const archive = runReport(root, '--merge-candidates', '--include-archive');

        expect(filter.exit).toBe(1);
        expect(filter.output).toContain('--merge-candidates does not combine with --stage');
        expect(archive.exit).toBe(1);
        expect(archive.output).toContain(
            '--merge-candidates does not combine with --include-archive'
        );
    });
});

/**
`--cites` is the Code Reviewer's downstream index: it lists every ticket whose body names a file
fragment or symbol, case-insensitively, over the live board including `done/`. `archived/` follows
the listing's rule, and a needle with no match is an empty result, not a failure.
*/
describe('pnpm board cites (RISK-26)', () => {
    it('finds a ticket citing foo.ts:12 by the filename fragment --cites foo.ts (RISK-26)', async () => {
        const root = await makeFixture({
            'board/alpha.md': citingTicket('alpha', 'Cites `foo.ts:12` in loadTicket().'),
            'board/beta.md': citingTicket('beta', 'Cites `bar.ts:7` only.'),
        });

        const { exit, output } = runReport(root, '--cites', 'foo.ts');

        expect(exit).toBe(0);
        expect(output).toContain('alpha');
        expect(output).not.toContain('beta');
        expect(output).toContain('foo.ts');
    });

    it('finds a ticket by a symbol-only citation (RISK-26)', async () => {
        const root = await makeFixture({
            'board/alpha.md': citingTicket('alpha', 'The body names loadTicket only, no path.'),
            'board/beta.md': citingTicket('beta', 'The body names something else.'),
        });

        const { exit, output } = runReport(root, '--cites', 'loadTicket');

        expect(exit).toBe(0);
        expect(output).toContain('alpha');
        expect(output).not.toContain('beta');
    });

    it('matches a needle case-insensitively (RISK-26)', async () => {
        // RISK-26: dropping `.toLowerCase()` from `citedTickets` must red this case.
        const root = await makeFixture({
            'board/alpha.md': citingTicket('alpha', 'Cites `FOO.TS:12` in LOADTICKET().'),
            'board/beta.md': citingTicket('beta', 'Cites `bar.ts:7` only.'),
        });

        const { exit, output } = runReport(root, '--cites', 'foo.ts');

        expect(exit).toBe(0);
        expect(output).toContain('alpha');
        expect(output).not.toContain('beta');
    });

    it('matches an uppercase needle against a lowercase body (RISK-26)', async () => {
        // RISK-26: dropping the needle `.toLowerCase()` in `citedTickets` must red this case.
        const root = await makeFixture({
            'board/alpha.md': citingTicket('alpha', 'Cites `foo.ts:12` in loadTicket().'),
            'board/beta.md': citingTicket('beta', 'Cites `bar.ts:7` only.'),
        });

        const { exit, output } = runReport(root, '--cites', 'FOO.TS');

        expect(exit).toBe(0);
        expect(output).toContain('alpha');
        expect(output).not.toContain('beta');
    });

    it('finds a done/ ticket (RISK-26)', async () => {
        const root = await makeFixture({
            'board/done/closed.md': citingTicket('closed', 'Cites `foo.ts:12`.', {
                status: 'done',
            }),
        });

        const { exit, output } = runReport(root, '--cites', 'foo.ts');

        expect(exit).toBe(0);
        expect(output).toContain('closed');
        expect(output).toContain('(done)');
    });

    it('hides an archived/ ticket by default and shows it with --include-archive (RISK-26)', async () => {
        const root = await makeFixture({
            'board/todo-ticket.md': citingTicket('todo-ticket', 'Cites `foo.ts:12`.'),
            'board/archived/old-ticket.md': citingTicket('old-ticket', 'Cites `foo.ts:12`.', {
                status: 'done',
            }),
        });

        const defaultQuery = runReport(root, '--cites', 'foo.ts');
        const inclusive = runReport(root, '--cites', 'foo.ts', '--include-archive');

        expect(defaultQuery.exit).toBe(0);
        expect(defaultQuery.output).toContain('todo-ticket');
        expect(defaultQuery.output).not.toContain('old-ticket');
        expect(inclusive.exit).toBe(0);
        expect(inclusive.output).toContain('todo-ticket');
        expect(inclusive.output).toContain('old-ticket');
    });

    it('prints the empty result and exits 0 for a needle with no match (RISK-26)', async () => {
        const root = await makeFixture({
            'board/alpha.md': citingTicket('alpha', 'Cites `foo.ts:12`.'),
        });

        const { exit, output } = runReport(root, '--cites', 'nothing-cites-this');

        expect(exit).toBe(0);
        expect(output).toContain('No ticket cites nothing-cites-this.');
    });

    it('emits the matching rows as a JSON array (RISK-26)', async () => {
        const root = await makeFixture({
            'board/alpha.md': citingTicket('alpha', 'Cites `foo.ts:12` in loadTicket().'),
        });

        const { exit, output } = runReport(root, 'cites', 'foo.ts', 'loadTicket', '--json');
        const parsed: unknown = JSON.parse(output);
        const rows = Array.isArray(parsed) ? parsed.filter(isCiteRow) : [];

        expect(exit).toBe(0);
        expect(rows).toHaveLength(1);
        expect(rows[0].id).toBe('alpha');
        expect(rows[0].status).toBe('todo');
        expect(rows[0].title).toBe('alpha');
        expect(rows[0].matches).toEqual(['foo.ts', 'loadTicket']);
    });

    it('refuses a listing filter or --audit in the same shape as the own-report reports (RISK-26)', async () => {
        const root = await makeFixture({
            'board/alpha.md': citingTicket('alpha', 'Cites `foo.ts:12`.'),
        });

        const filter = runReport(root, '--cites', 'foo.ts', '--stage', 'todo');
        const audit = runReport(root, '--cites', 'foo.ts', '--audit');
        const merge = runReport(root, '--cites', 'foo.ts', '--merge-candidates');

        expect(filter.exit).toBe(1);
        expect(filter.output).toContain('--cites does not combine with --stage');
        expect(audit.exit).toBe(1);
        expect(audit.output).toContain('--cites does not combine with --audit');
        expect(merge.exit).toBe(1);
        expect(merge.output).toContain('--cites does not combine with --merge-candidates');
    });
});

/**
`--stage todo --limit 1` is the queue head, read with the shared `compareOrder`, so a numeric key the
extension can write and a fixed-width key with both cases are read the way the writer renumbers them.
RISK-tool-board-06.
*/
describe('pnpm board list --stage todo --limit 1 orders keys like the queue (RISK-tool-board-06)', () => {
    it('names order "2" before order "10" as the head (RISK-tool-board-06)', async () => {
        const root = await makeFixture({
            'board/order-ten.md': candidate('order-ten', [], { status: 'todo', order: '10' }),
            'board/order-two.md': candidate('order-two', [], { status: 'todo', order: '2' }),
        });

        const { exit, output } = runList(root, '--stage', 'todo', '--limit', '1');

        expect(exit).toBe(0);
        expect(output).toContain('order-two');
        expect(output).not.toContain('order-ten');
    });

    it('names order "a0A" before order "a0a" as the head (RISK-tool-board-06)', async () => {
        const root = await makeFixture({
            'board/order-lower.md': candidate('order-lower', [], { status: 'todo', order: 'a0a' }),
            'board/order-upper.md': candidate('order-upper', [], { status: 'todo', order: 'a0A' }),
        });

        const { exit, output } = runList(root, '--stage', 'todo', '--limit', '1');

        expect(exit).toBe(0);
        expect(output).toContain('order-upper');
        expect(output).not.toContain('order-lower');
    });
});
