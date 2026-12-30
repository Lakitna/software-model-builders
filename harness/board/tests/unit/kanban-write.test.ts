/**
The skip that keeps one stray file from blocking the board: `readAll()` in
`harness/board/src/board/write.ts` treats a `.md` with no frontmatter block as "not a ticket" and
skips it, because the listing read already does. `createTicket`'s canonical-path `existsSync` check
is still what refuses a title whose file that stray occupies.

The writer is the compiled board CLI (`harness/dist/cli.js`), built by `build:cli`, so each case
spawns it against a throwaway fixture root: a board directory holding the files under test. `readTicket`'s other filter (frontmatter without an `id`
field) is pinned here too, so the two skips cannot be confused. A later describe pins the closing
rule: both `move` and `new --status` refuse a close with no review section, and `## Wontfix` is
`done`-only.
*/
import { spawn, spawnSync } from 'node:child_process';
import { access, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../../../../harness/dist/cli.js', import.meta.url));

/**
 * Every fixture board is a scratch directory under the repository's gitignored `./tmp`, never the
 * real `.devtool/features`.
 */
const FIXTURE_ROOT = fileURLToPath(new URL('../../../../tmp', import.meta.url));

/**
 * Fixture roots are removed after each test; an object keeps the hook's writes out of module state.
 */
const fixture = { roots: [] as string[] };

async function makeFixture(files: Record<string, string>): Promise<string> {
    await mkdir(FIXTURE_ROOT, { recursive: true });
    const root = await mkdtemp(path.join(FIXTURE_ROOT, 'kanban-write-'));
    fixture.roots.push(root);
    for (const [relativePath, content] of Object.entries(files)) {
        const absolute = path.join(root, relativePath);
        await mkdir(path.dirname(absolute), { recursive: true });
        await writeFile(absolute, content);
    }
    return root;
}

/**
A minimal ticket the writer parses: an `id`, a live status and an `order` in that column.
 */
const REAL_TICKET = [
    '---',
    'id: "real-ticket"',
    'status: "to-analyze"',
    'priority: "medium"',
    'assignee: null',
    'dueDate: null',
    'created: "2026-11-26T00:00:00.000Z"',
    'modified: "2026-11-26T00:00:00.000Z"',
    'completedAt: null',
    'labels: []',
    'order: "a0"',
    '---',
    '',
    '# real-ticket',
    '',
].join('\n');

/**
 * A `.md` that is not a ticket: no `---` block, so `readTicket` must return `undefined` for it.
 */
const STRAY_NOTE = 'no frontmatter here\n';

/**
 * A backlog ticket with a chosen id and `order`, so a `place` fixture can start in a known order. With
 * `isRawOrder`, the value is written without quotes, so a case can hold a bare empty `order:` /
 * `order: null` / `order: ~` that both readers must treat as absent.
 */
function ticketWith(id: string, order: string, status = 'backlog', isRawOrder = false): string {
    return [
        '---',
        `id: "${id}"`,
        `status: "${status}"`,
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-11-26T00:00:00.000Z"',
        'modified: "2026-11-26T00:00:00.000Z"',
        'completedAt: null',
        'labels: []',
        isRawOrder ? `order: ${order}` : `order: "${order}"`,
        '---',
        '',
        `# ${id}`,
        '',
    ].join('\n');
}

/**
 * The lock the writer publishes: a live pid plus a start stamp, the shape `readBoardLock` accepts.
 */
function heldLock(pid: number): string {
    return `${JSON.stringify({ pid, startedAt: '2026-12-04T10:00:00.000Z' })}\n`;
}

/**
 * A pid the test proves dead, so a stale-lock case never depends on a live holder.
 */
function deadPid(): number {
    for (const pid of [2_147_483_647, 2_147_483_646, 999_999]) {
        try {
            process.kill(pid, 0);
        } catch {
            return pid;
        }
    }
    throw new Error('Could not find a dead pid for the stale-lock case');
}

/**
 * Spawn the writer without waiting: the held-lock cases must observe its stderr while it runs.
 */
function spawnWrite(root: string, ...arguments_: string[]) {
    const child = spawn(process.execPath, [SCRIPT, ...arguments_], {
        cwd: root,
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
        stdout += chunk;
    });
    child.stderr.on('data', (chunk: string) => {
        stderr += chunk;
    });
    const exited = new Promise<{ exit: number | null; stdout: string; stderr: string }>(
        (resolve) => {
            child.on('close', (code) => {
                resolve({ exit: code, stdout, stderr });
            });
        }
    );
    return {
        child,
        exited,
        stdout: () => stdout,
        stderr: () => stderr,
    };
}

/**
 * Read the running writer's stderr until it says it is waiting; bounded below Vitest's 5000 ms default
 * test timeout so a missing line fails on the descriptive throw, not the harness timeout.
 */
async function waitForStderr(run: { stderr: () => string }, text: string): Promise<void> {
    const deadline = Date.now() + 3000;
    while (!run.stderr().includes(text)) {
        if (Date.now() >= deadline) {
            throw new Error(
                `Timed out waiting for ${JSON.stringify(text)}. Stderr so far: ${run.stderr()}`
            );
        }
        await new Promise<void>((resolve) => {
            setTimeout(resolve, 20);
        });
    }
}

function runWrite(root: string, ...arguments_: string[]): { exit: number | null; output: string } {
    const result = spawnSync(process.execPath, [SCRIPT, ...arguments_], {
        cwd: root,
        encoding: 'utf8',
    });
    return {
        exit: result.status,
        output: result.stdout + result.stderr,
    };
}

/**
 * Run `list` against the same fixture, so a case can compare its head with the writer's.
 */
function runQuery(root: string, ...arguments_: string[]): { exit: number | null; output: string } {
    const result = spawnSync(process.execPath, [SCRIPT, 'list', 'board', ...arguments_], {
        cwd: root,
        encoding: 'utf8',
    });
    return {
        exit: result.status,
        output: result.stdout + result.stderr,
    };
}

/**
 * The one `.md` in the board whose name is not the given set. Used to read back the id `new` mints
 * without repeating `slug()` in the test.
 */
async function otherTicketFile(root: string, known: string[]): Promise<string> {
    const files = await readdir(path.join(root, 'board'));
    const matches = files.filter((file) => file.endsWith('.md') && !known.includes(file));
    expect(matches).toHaveLength(1);
    return matches[0];
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

/**
 * Reads one frontmatter line back as written, so a case can compare `completedAt` to the exact
 * serialisation the writer produced (bare `null`, or a quoted ISO stamp).
 */
function fieldOf(text: string, field: string): string | undefined {
    const match = new RegExp(`^${field}: (.*)$`, 'mu').exec(text);
    return match === null ? undefined : match[1];
}

const REVIEW_HEADING = '## Dev lead review — 2026-11-26T00:00:00.000Z';
const WONTFIX_HEADING = '## Wontfix — 2026-11-26T00:00:00.000Z';

/**
 * A ticket that may close: the body carries the Reviewer's heading, so `move … done` is allowed.
 * Omit `completedAt` for the bare unset a done ticket may carry. `section` replaces the heading, and
 * an empty string omits it, so a case can prove the writer refuses a close with nothing to record.
 */
function closeableTicket(
    id: string,
    status: string,
    completedAt?: string,
    section = REVIEW_HEADING
): string {
    const lines = [
        '---',
        `id: "${id}"`,
        `status: "${status}"`,
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-11-26T00:00:00.000Z"',
        'modified: "2026-11-26T00:00:00.000Z"',
        `completedAt: ${completedAt === undefined ? 'null' : `"${completedAt}"`}`,
        'labels: []',
        'order: "a0"',
        '---',
        '',
        `# ${id}`,
        '',
    ];
    if (section !== '') {
        lines.push(section, '');
    }
    return lines.join('\n');
}

describe('pnpm board new and move skip a .md with no frontmatter', () => {
    it('writes a new ticket while a stray note sits in the features tree', async () => {
        const root = await makeFixture({
            'board/real-ticket.md': REAL_TICKET,
            'board/notes.md': STRAY_NOTE,
        });

        const { exit, output } = runWrite(root, 'new', '--title', 'Stray probe', '--dir', 'board');

        expect(exit).toBe(0);
        expect(output).toContain('stray-probe-');
        const written = await otherTicketFile(root, ['real-ticket.md', 'notes.md']);
        expect(written).toMatch(/^stray-probe-[0-9a-f]{10}\.md$/u);
        expect(await readFile(path.join(root, 'board', written), 'utf8')).toContain(
            'status: "backlog"'
        );
        // The stray note is skipped, not rewritten or removed.
        expect(await readFile(path.join(root, 'board', 'notes.md'), 'utf8')).toBe(STRAY_NOTE);
    });

    it('moves an existing ticket while a stray note sits in the features tree', async () => {
        const root = await makeFixture({
            'board/real-ticket.md': REAL_TICKET,
            'board/notes.md': STRAY_NOTE,
        });

        const { exit } = runWrite(root, 'move', 'real-ticket', 'todo', '--dir', 'board');

        expect(exit).toBe(0);
        expect(await readFile(path.join(root, 'board', 'real-ticket.md'), 'utf8')).toContain(
            'status: "todo"'
        );
    });

    it('still skips a file with frontmatter but no id field', async () => {
        const root = await makeFixture({
            'board/anonymous.md': '---\nstatus: "backlog"\norder: "a0"\n---\n\n# Anonymous\n',
        });

        const created = runWrite(root, 'new', '--title', 'No id field', '--dir', 'board');
        expect(created.exit).toBe(0);

        // The id-less file is skipped by readAll(), so nextOrder() allocates the first backlog slot.
        const written = await otherTicketFile(root, ['anonymous.md']);
        const text = await readFile(path.join(root, 'board', written), 'utf8');
        expect(fieldOf(text, 'order')).toBe('"a0"');
    });

    it('still refuses a new ticket whose canonical path a frontmatter-less file occupies', async () => {
        const root = await makeFixture({ 'board/.keep': '' });
        const first = runWrite(root, 'new', '--title', 'Clash probe', '--dir', 'board');
        expect(first.exit).toBe(0);
        const occupied = await otherTicketFile(root, []);
        await writeFile(path.join(root, 'board', occupied), STRAY_NOTE);

        const second = runWrite(root, 'new', '--title', 'Clash probe', '--dir', 'board');

        expect(second.exit).toBe(1);
        expect(second.output).toContain('already exists');
        expect(second.output).not.toContain('has no YAML frontmatter block');
    });
});

describe('pnpm board move maintains completedAt by the previous status', () => {
    it('keeps the stamp on a done ticket relocated inside done from archived/', async () => {
        const root = await makeFixture({
            'board/archived/finished.md': closeableTicket(
                'finished',
                'done',
                '2026-11-22T10:00:00.000Z'
            ),
        });

        const { exit } = runWrite(root, 'move', 'finished', 'done', '--dir', 'board');

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'done', 'finished.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"done"');
        expect(fieldOf(text, 'completedAt')).toBe('"2026-11-22T10:00:00.000Z"');
    });

    it('stamps a review ticket that moves into done', async () => {
        const root = await makeFixture({
            'board/reviewed.md': closeableTicket('reviewed', 'review'),
        });

        const { exit } = runWrite(root, 'move', 'reviewed', 'done', '--dir', 'board');

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'done', 'reviewed.md'), 'utf8');
        expect(fieldOf(text, 'completedAt')).toMatch(/^"\d{4}-\d{2}-\d{2}T/u);
    });

    it('clears the stamp when a done ticket leaves done', async () => {
        const root = await makeFixture({
            'board/done/finished.md': closeableTicket(
                'finished',
                'done',
                '2026-11-22T10:00:00.000Z'
            ),
        });

        const { exit } = runWrite(root, 'move', 'finished', 'todo', '--dir', 'board');

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'finished.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"todo"');
        expect(fieldOf(text, 'completedAt')).toBe('null');
    });

    it('clears the stamp when a done ticket in archived/ leaves done', async () => {
        const root = await makeFixture({
            'board/archived/finished.md': closeableTicket(
                'finished',
                'done',
                '2026-11-22T10:00:00.000Z'
            ),
        });

        const { exit } = runWrite(root, 'move', 'finished', 'todo', '--dir', 'board');

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'finished.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"todo"');
        expect(fieldOf(text, 'completedAt')).toBe('null');
    });
});

describe('pnpm board move enforces the closing-column review rule', () => {
    it('refuses a review ticket with no review section, leaving it in place', async () => {
        const root = await makeFixture({
            'board/unreviewed.md': closeableTicket('unreviewed', 'review', undefined, ''),
        });

        const { exit, output } = runWrite(root, 'move', 'unreviewed', 'done', '--dir', 'board');

        expect(exit).toBe(1);
        expect(output).toContain('unreviewed');
        expect(output).toContain('no review section');
        const text = await readFile(path.join(root, 'board', 'unreviewed.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"review"');
        await expect(access(path.join(root, 'board', 'done', 'unreviewed.md'))).rejects.toThrow();
    });

    it('allows a Wontfix to move into done', async () => {
        const root = await makeFixture({
            'board/wontfix.md': closeableTicket('wontfix', 'review', undefined, WONTFIX_HEADING),
        });

        const { exit } = runWrite(root, 'move', 'wontfix', 'done', '--dir', 'board');

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'done', 'wontfix.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"done"');
    });

    it.each(['done', 'owner-review'])(
        'refuses a new ticket into %s with no review section, writing nothing',
        async (status) => {
            const root = await makeFixture({ 'board/.keep': '' });

            const { exit, output } = runWrite(
                root,
                'new',
                '--title',
                'Unreviewed',
                '--status',
                status,
                '--dir',
                'board'
            );

            expect(exit).toBe(1);
            expect(output).toContain('no review section');
            const files = await readdir(path.join(root, 'board'), { recursive: true });
            expect(files.filter((file) => file.endsWith('.md'))).toEqual([]);
        }
    );
});

/**
`backlog` is the owner's intent column: `move` refuses every exit from it with no CLI bypass, so a
refused move leaves the ticket unchanged in place. Moves within other columns, and a move to
`backlog` itself, stay allowed. RISK-60.
*/
describe('pnpm board move refuses every backlog exit', () => {
    it('refuses a move from backlog to to-analyze and leaves the ticket in place (RISK-60)', async () => {
        const root = await makeFixture({
            'board/shelved.md': ticketWith('shelved', 'a0'),
        });

        const { exit, output } = runWrite(root, 'move', 'shelved', 'to-analyze', '--dir', 'board');

        expect(exit).toBe(1);
        expect(output).toContain('shelved');
        expect(output).toContain('backlog');
        expect(output).toContain('owner');
        const text = await readFile(path.join(root, 'board', 'shelved.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"backlog"');
        expect(fieldOf(text, 'modified')).toBe('"2026-11-26T00:00:00.000Z"');
    });

    it('refuses a move from backlog to todo, the Planner promotion path (RISK-60)', async () => {
        const root = await makeFixture({
            'board/shelved.md': ticketWith('shelved', 'a0'),
        });

        const { exit, output } = runWrite(root, 'move', 'shelved', 'todo', '--dir', 'board');

        expect(exit).toBe(1);
        expect(output).toContain('backlog');
        const text = await readFile(path.join(root, 'board', 'shelved.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"backlog"');
    });

    it('refuses a move from backlog to done with a review heading (RISK-60)', async () => {
        const root = await makeFixture({
            'board/shelved.md': closeableTicket('shelved', 'backlog'),
        });

        const { exit, output } = runWrite(root, 'move', 'shelved', 'done', '--dir', 'board');

        expect(exit).toBe(1);
        expect(output).toContain('backlog');
        expect(output).not.toContain('no review section');
        const text = await readFile(path.join(root, 'board', 'shelved.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"backlog"');
        await expect(access(path.join(root, 'board', 'done', 'shelved.md'))).rejects.toThrow();
    });

    it('allows a move between non-owner columns (RISK-60)', async () => {
        const root = await makeFixture({
            'board/flowing.md': mergeFixtureTicket('flowing', 'to-analyze', 'a01', ['size:s']),
        });

        const { exit } = runWrite(root, 'move', 'flowing', 'to-plan', '--dir', 'board');

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'flowing.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"to-plan"');
    });

    it('allows a move to backlog on a backlog ticket (RISK-60)', async () => {
        const root = await makeFixture({
            'board/shelved.md': ticketWith('shelved', 'a0'),
        });

        const { exit } = runWrite(root, 'move', 'shelved', 'backlog', '--dir', 'board');

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'shelved.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"backlog"');
    });
});

/**
 * `new` and `place` read the column and then write it, so the per-board `.write.lock` has to serialise
 * the whole allocate-and-write region. The held-lock cases observe the "waiting" line rather than
 * betting on a wall-clock race, and the concurrent cases guard both distinct `order` allocation and
 * the duplicate-title clash that must see the first filing inside the lock. RISK-18.
 */
describe('pnpm board new serialises order allocation through the board lock', () => {
    const WAITING_LINE = 'waiting for the board lock held by pid';

    it('waits for a held lock before writing a new ticket', async () => {
        const root = await makeFixture({ 'board/.keep': '' });
        const lock = path.join(root, 'board', '.write.lock');
        await writeFile(lock, heldLock(process.pid));

        const run = spawnWrite(root, 'new', '--title', 'Blocked filing', '--dir', 'board');
        try {
            await waitForStderr(run, WAITING_LINE);
            // While the lock is held the writer has not written its ticket.
            const heldFiles = await readdir(path.join(root, 'board'));
            expect(heldFiles.filter((file) => file.endsWith('.md'))).toEqual([]);

            await rm(lock);
            const result = await run.exited;
            expect(result.exit).toBe(0);
            const written = await otherTicketFile(root, []);
            expect(await readFile(path.join(root, 'board', written), 'utf8')).toContain(
                'order: "a0"'
            );
        } finally {
            run.child.kill();
        }
    });

    it('waits for the same lock before renumbering a placed column', async () => {
        const root = await makeFixture({
            'board/first-ticket.md': ticketWith('first-ticket', 'a2'),
            'board/second-ticket.md': ticketWith('second-ticket', 'a1'),
        });
        const lock = path.join(root, 'board', '.write.lock');
        await writeFile(lock, heldLock(process.pid));

        const run = spawnWrite(root, 'place', 'first-ticket', '--bottom', '--dir', 'board');
        try {
            await waitForStderr(run, WAITING_LINE);
            // Held: the column is untouched.
            const heldFirst = await readFile(path.join(root, 'board', 'first-ticket.md'), 'utf8');
            expect(fieldOf(heldFirst, 'order')).toBe('"a2"');

            await rm(lock);
            const result = await run.exited;
            expect(result.exit).toBe(0);
            const placedFirst = await readFile(path.join(root, 'board', 'first-ticket.md'), 'utf8');
            const placedSecond = await readFile(
                path.join(root, 'board', 'second-ticket.md'),
                'utf8'
            );
            expect(fieldOf(placedFirst, 'order')).toBe('"a01"');
            expect(fieldOf(placedSecond, 'order')).toBe('"a00"');
        } finally {
            run.child.kill();
        }
    });

    it('does not undo a move made while a place waits for the lock', async () => {
        const root = await makeFixture({
            'board/first-ticket.md': ticketWith('first-ticket', 'a0', 'todo'),
            'board/second-ticket.md': ticketWith('second-ticket', 'a1'),
        });
        const lock = path.join(root, 'board', '.write.lock');
        await writeFile(lock, heldLock(process.pid));

        const run = spawnWrite(root, 'place', 'first-ticket', '--bottom', '--dir', 'board');
        try {
            await waitForStderr(run, WAITING_LINE);
            // `move` takes no board lock, so it lands while `place` is waiting.
            const moved = runWrite(root, 'move', 'first-ticket', 'in-progress', '--dir', 'board');
            expect(moved.exit).toBe(0);

            await rm(lock);
            const result = await run.exited;
            expect(result.exit).toBe(0);
            // The waited `place` must re-read the ticket; a pre-wait snapshot wrote `todo` back.
            const placedFirst = await readFile(path.join(root, 'board', 'first-ticket.md'), 'utf8');
            expect(fieldOf(placedFirst, 'status')).toBe('"in-progress"');
        } finally {
            run.child.kill();
        }
    });

    it('releases the lock when a write inside it is refused', async () => {
        const root = await makeFixture({ 'board/.keep': '' });

        const run = runWrite(
            root,
            'new',
            '--title',
            'Unreviewed lock probe',
            '--status',
            'done',
            '--dir',
            'board'
        );

        // The refusal happens inside the lock (assertReviewable), so only the exit listener releases.
        expect(run.exit).toBe(1);
        expect(run.output).toContain('no review section');
        await expect(access(path.join(root, 'board', '.write.lock'))).rejects.toThrow();
    });

    it('recovers a lock left by a dead process', async () => {
        const root = await makeFixture({ 'board/.keep': '' });
        await writeFile(path.join(root, 'board', '.write.lock'), heldLock(deadPid()));

        const result = await spawnWrite(root, 'new', '--title', 'After a crash', '--dir', 'board')
            .exited;

        expect(result.exit).toBe(0);
        const written = await otherTicketFile(root, []);
        expect(await readFile(path.join(root, 'board', written), 'utf8')).toContain(
            'status: "backlog"'
        );
    });

    it('gives two concurrent filings distinct ascending orders', async () => {
        const root = await makeFixture({ 'board/.keep': '' });

        const first = spawnWrite(root, 'new', '--title', 'Concurrent one', '--dir', 'board');
        const second = spawnWrite(root, 'new', '--title', 'Concurrent two', '--dir', 'board');
        const [firstResult, secondResult] = await Promise.all([first.exited, second.exited]);

        expect(firstResult.exit).toBe(0);
        expect(secondResult.exit).toBe(0);
        const board = await readdir(path.join(root, 'board'));
        const files = board.filter((file) => file.endsWith('.md'));
        expect(files).toHaveLength(2);
        const orders: string[] = [];
        for (const file of files) {
            const text = await readFile(path.join(root, 'board', file), 'utf8');
            orders.push(fieldOf(text, 'order') ?? '');
        }
        // Distinct, and exactly the two keys a fresh column allocates in sequence.
        expect(orders.toSorted((left, right) => left.localeCompare(right))).toEqual([
            '"a0"',
            '"a1"',
        ]);
    });

    it('refuses a concurrent duplicate title instead of overwriting the first', async () => {
        const root = await makeFixture({ 'board/.keep': '' });
        const lock = path.join(root, 'board', '.write.lock');
        await writeFile(lock, heldLock(process.pid));

        // Both filings are paused at the same point while the lock is held; only a clash check
        // inside the lock can see the first one's file before the second one writes.
        const first = spawnWrite(root, 'new', '--title', 'Same title', '--dir', 'board');
        const second = spawnWrite(root, 'new', '--title', 'Same title', '--dir', 'board');
        try {
            await waitForStderr(first, WAITING_LINE);
            await waitForStderr(second, WAITING_LINE);

            await rm(lock);
            const results = await Promise.all([first.exited, second.exited]);
            const refusals = results.filter((result) => result.exit !== 0);

            expect(results.filter((result) => result.exit === 0)).toHaveLength(1);
            expect(refusals).toHaveLength(1);
            expect(refusals[0].exit).toBe(1);

            const board = await readdir(path.join(root, 'board'));
            const files = board.filter((file) => file.endsWith('.md'));
            expect(files).toHaveLength(1);
            const id = path.basename(files[0], '.md');
            expect(refusals[0].stderr).toContain(`id "${id}"`);
            expect(refusals[0].stderr).toContain('already exists');
        } finally {
            first.child.kill();
            second.child.kill();
        }
    });
});

/**
A ticket the merge fixtures parameterise: status, order, labels (the `size:*` one included) and an
optional body section such as a `Preconditions` list. RISK-harness-board-21–RISK-harness-board-33.
*/
function mergeFixtureTicket(
    id: string,
    status: string,
    order: string,
    labels: string[],
    body = ''
): string {
    return [
        '---',
        `id: "${id}"`,
        `status: "${status}"`,
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-11-26T00:00:00.000Z"',
        'modified: "2026-11-26T00:00:00.000Z"',
        'completedAt: null',
        `labels: [${labels.map((label) => JSON.stringify(label)).join(', ')}]`,
        `order: "${order}"`,
        '---',
        '',
        `# ${id}`,
        '',
        ...(body === '' ? [] : [body, '']),
    ].join('\n');
}

/**
Every `.md` byte under `board/`, keyed by its relative path, so a refused merge can be proven to have
written nothing at all. RISK-harness-board-30.
*/
async function boardSnapshot(root: string): Promise<Record<string, string>> {
    const directory = path.join(root, 'board');
    const entries = await readdir(directory, { recursive: true });
    const snapshot: Record<string, string> = {};
    for (const entry of entries) {
        if (typeof entry !== 'string' || !entry.endsWith('.md')) {
            continue;
        }
        snapshot[entry.split(path.sep).join('/')] = await readFile(
            path.join(directory, entry),
            'utf8'
        );
    }
    return snapshot;
}

/**
The body after the frontmatter, so a case can prove a command left it exactly as written. RISK-harness-board-33.
*/
function bodyOf(text: string): string {
    return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/u, '');
}

/**
The Planner's merge, which must place the umbrella and retire every member in one lock and refuse
before the first write when any member or the umbrella fails its check. RISK-harness-board-21–RISK-harness-board-33.
*/
describe('pnpm board merge retires a group into its umbrella (RISK-harness-board-32 / RISK-harness-board-33)', () => {
    const UMBRELLA = 'merge-umbrella';
    const MEMBER_ONE = 'merge-member-one';
    const MEMBER_TWO = 'merge-member-two';

    function mergeBoard(overrides: Record<string, string> = {}): Record<string, string> {
        const board: Record<string, string> = {
            'board/existing-todo.md': mergeFixtureTicket('existing-todo', 'todo', 'a00', []),
            'board/merge-umbrella.md': mergeFixtureTicket(UMBRELLA, 'todo', 'a05', [
                'tooling',
                'risk:root-22',
                'test-gap',
                'size:m',
            ]),
            'board/merge-member-one.md': mergeFixtureTicket(MEMBER_ONE, 'to-plan', 'a01', [
                'bug',
                'risk:root-22',
                'size:s',
            ]),
            'board/merge-member-two.md': mergeFixtureTicket(MEMBER_TWO, 'to-plan', 'a02', [
                'area',
                'size:xs',
            ]),
        };
        return Object.assign(board, overrides);
    }

    it('merges a group into its umbrella, retiring every member', async () => {
        // RISK-harness-board-32 / RISK-harness-board-33: the umbrella takes the earliest member's position and each member closes in done/.
        const root = await makeFixture(mergeBoard());
        const originalUmbrella = await readFile(
            path.join(root, 'board', 'merge-umbrella.md'),
            'utf8'
        );

        const { exit, output } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        expect(output).toContain('placed at 2 of 2');
        const umbrella = await readFile(path.join(root, 'board', 'merge-umbrella.md'), 'utf8');
        // The earliest member's order was a01, and the umbrella now sits there.
        expect(fieldOf(umbrella, 'order')).toBe('"a01"');
        expect(fieldOf(umbrella, 'status')).toBe('"todo"');
        // The Planner's umbrella body and labels are untouched.
        expect(bodyOf(umbrella)).toBe(bodyOf(originalUmbrella));
        expect(fieldOf(umbrella, 'labels')).toBe(fieldOf(originalUmbrella, 'labels'));
        expect(fieldOf(umbrella, 'labels')).toContain('risk:root-22');
        expect(fieldOf(umbrella, 'labels')).toContain('test-gap');

        for (const member of [MEMBER_ONE, MEMBER_TWO]) {
            const text = await readFile(path.join(root, 'board', 'done', `${member}.md`), 'utf8');
            expect(fieldOf(text, 'status')).toBe('"done"');
            expect(fieldOf(text, 'completedAt')).toMatch(/^"\d{4}-\d{2}-\d{2}T/u);
            expect(text).toContain('## Superseded — ');
            expect(text).toContain(`Merged into \`${UMBRELLA}\``);
            expect(fieldOf(text, 'labels')).toContain('superseded');
            await expect(access(path.join(root, 'board', `${member}.md`))).rejects.toThrow();
        }
        // Every other label survives beside `superseded`.
        const memberOne = await readFile(
            path.join(root, 'board', 'done', `${MEMBER_ONE}.md`),
            'utf8'
        );
        const memberTwo = await readFile(
            path.join(root, 'board', 'done', `${MEMBER_TWO}.md`),
            'utf8'
        );
        expect(fieldOf(memberOne, 'labels')).toContain('risk:root-22');
        expect(fieldOf(memberOne, 'labels')).toContain('size:s');
        expect(fieldOf(memberTwo, 'labels')).toContain('area');
    });

    it('keeps a comma-bearing label when it retires the member (RISK-harness-board-34)', async () => {
        // RISK-harness-board-34: the retirement's label write stays canonical, so `["a,b"]` survives.
        const root = await makeFixture(
            mergeBoard({
                'board/merge-member-one.md': mergeFixtureTicket(MEMBER_ONE, 'to-plan', 'a01', [
                    'area:board',
                    'a,b',
                    'size:xs',
                ]),
            })
        );

        const { exit } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        const retired = await readFile(
            path.join(root, 'board', 'done', `${MEMBER_ONE}.md`),
            'utf8'
        );
        expect(fieldOf(retired, 'labels')).toBe('["area:board", "a,b", "size:xs", "superseded"]');
        expect(fieldOf(retired, 'labels')).toContain('"a,b"');
    });

    it('refuses a member that is in-progress, writing nothing (RISK-28)', async () => {
        // RISK-harness-board-21: a refusal happens before any file is written.
        const root = await makeFixture(
            mergeBoard({
                'board/merge-member-two.md': mergeFixtureTicket(MEMBER_TWO, 'in-progress', 'a02', [
                    'area',
                    'size:xs',
                ]),
            })
        );
        const before = await boardSnapshot(root);

        const { exit, output } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('not to-plan or todo');
        expect(await boardSnapshot(root)).toEqual(before);
    });

    it('refuses a member that is in review, writing nothing (RISK-28)', async () => {
        // RISK-harness-board-21: only to-plan and todo may be retired into the umbrella.
        const root = await makeFixture(
            mergeBoard({
                'board/merge-member-two.md': mergeFixtureTicket(MEMBER_TWO, 'review', 'a02', [
                    'area',
                    'size:xs',
                ]),
            })
        );
        const before = await boardSnapshot(root);

        const { exit, output } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('not to-plan or todo');
        expect(await boardSnapshot(root)).toEqual(before);
    });

    it('refuses a to-analyze merge member (RISK-28)', async () => {
        // RISK-28: to-analyze is intake only, so it is not a merge member until it reaches to-plan.
        const root = await makeFixture(
            mergeBoard({
                'board/merge-member-two.md': mergeFixtureTicket(MEMBER_TWO, 'to-analyze', 'a02', [
                    'area',
                    'size:xs',
                ]),
            })
        );
        const before = await boardSnapshot(root);

        const { exit, output } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('not to-plan or todo');
        expect(await boardSnapshot(root)).toEqual(before);
    });

    it('merges a todo member that is not the head, retiring it (RISK-28)', async () => {
        // RISK-28: a non-head todo ticket merges; the head case is covered separately below.
        const root = await makeFixture(
            mergeBoard({
                'board/merge-member-two.md': mergeFixtureTicket(MEMBER_TWO, 'todo', 'a02', [
                    'area',
                    'size:xs',
                ]),
            })
        );

        const { exit } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        const memberTwo = await readFile(
            path.join(root, 'board', 'done', `${MEMBER_TWO}.md`),
            'utf8'
        );
        expect(memberTwo).toContain('## Superseded');
        expect(fieldOf(memberTwo, 'status')).toBe('"done"');
    });

    it('merges a todo member that is the head of todo, retiring it (RISK-28)', async () => {
        // RISK-28: the Planner runs before the Developer, so the head is unclaimed and may merge.
        const root = await makeFixture(
            mergeBoard({
                'board/merge-member-two.md': mergeFixtureTicket(MEMBER_TWO, 'todo', 'a00', [
                    'area',
                    'size:xs',
                ]),
                'board/existing-todo.md': mergeFixtureTicket('existing-todo', 'todo', 'a10', []),
            })
        );

        const { exit } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        const memberTwo = await readFile(
            path.join(root, 'board', 'done', `${MEMBER_TWO}.md`),
            'utf8'
        );
        expect(memberTwo).toContain('## Superseded');
        expect(fieldOf(memberTwo, 'status')).toBe('"done"');
    });

    it('refuses a member sized m, writing nothing', async () => {
        // RISK-harness-board-21: only size:xs or size:s may be retired into the umbrella.
        const root = await makeFixture(
            mergeBoard({
                'board/merge-member-two.md': mergeFixtureTicket(MEMBER_TWO, 'to-plan', 'a02', [
                    'area',
                    'size:m',
                ]),
            })
        );
        const before = await boardSnapshot(root);

        const { exit, output } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('size:xs or size:s');
        expect(await boardSnapshot(root)).toEqual(before);
    });

    it('refuses an umbrella that is not size:m, writing nothing', async () => {
        // RISK-harness-board-22: an umbrella with any other size label is refused.
        const root = await makeFixture(
            mergeBoard({
                'board/merge-umbrella.md': mergeFixtureTicket(UMBRELLA, 'todo', 'a05', [
                    'tooling',
                    'size:s',
                ]),
            })
        );
        const before = await boardSnapshot(root);

        const { exit, output } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('equal to size:m');
        expect(await boardSnapshot(root)).toEqual(before);
    });

    it("refuses a member named in another ticket's Preconditions, writing nothing", async () => {
        // RISK-harness-board-23: merging a member another ticket is blocked on would strand that ticket.
        const root = await makeFixture(
            mergeBoard({
                'board/blocker.md': mergeFixtureTicket(
                    'blocker',
                    'todo',
                    'a10',
                    [],
                    `## Preconditions\n\n- \`${MEMBER_TWO}\`\n`
                ),
            })
        );
        const before = await boardSnapshot(root);

        const { exit, output } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('Preconditions of "blocker"');
        expect(await boardSnapshot(root)).toEqual(before);
    });

    it('refuses a duplicate member, writing nothing', async () => {
        // RISK-harness-board-24: a repeated member would be retired twice.
        const root = await makeFixture(mergeBoard());
        const before = await boardSnapshot(root);

        const { exit, output } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_ONE,
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('more than once');
        expect(await boardSnapshot(root)).toEqual(before);
    });

    it('refuses a member whose done/ target already exists, writing nothing', async () => {
        // RISK-harness-board-26 / RISK-harness-board-30: a stray done/<member>.md that readAll() hides must be
        // refused before the umbrella is renumbered, not by commit() after the first write.
        const root = await makeFixture(
            mergeBoard({ 'board/done/merge-member-two.md': STRAY_NOTE })
        );
        const before = await boardSnapshot(root);

        const { exit, output } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('already exists');
        // The reader hides a no-frontmatter stray (readAll skips it), so the remedy must name
        // removing or renaming the file rather than a command that reports the board clean.
        expect(output).toContain('Remove or rename');
        expect(await boardSnapshot(root)).toEqual(before);
    });

    it('merges a member already sitting at its own done/ file, writing it in place', async () => {
        // RISK-harness-board-27: a crash between commit()'s write and rename leaves a to-plan member in done/;
        // commit() writes that member in place, so the merge must retire it rather than refuse.
        const board = mergeBoard();
        delete board['board/merge-member-two.md'];
        const root = await makeFixture(
            Object.assign(board, {
                'board/done/merge-member-two.md': mergeFixtureTicket(MEMBER_TWO, 'to-plan', 'a02', [
                    'area',
                    'size:xs',
                ]),
            })
        );

        const { exit } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        const umbrella = await readFile(path.join(root, 'board', 'merge-umbrella.md'), 'utf8');
        expect(fieldOf(umbrella, 'order')).toBe('"a01"');
        const memberTwo = await readFile(
            path.join(root, 'board', 'done', `${MEMBER_TWO}.md`),
            'utf8'
        );
        expect(memberTwo).toContain('## Superseded');
        expect(fieldOf(memberTwo, 'status')).toBe('"done"');
        await expect(
            access(path.join(root, 'board', 'done', `${MEMBER_ONE}.md`))
        ).resolves.toBeUndefined();
    });

    it('merges when a member is named only inside a fenced Preconditions example', async () => {
        // RISK-harness-board-28: a fenced example is not a dependency, so it must not refuse the merge.
        const root = await makeFixture(
            mergeBoard({
                'board/blocker.md': mergeFixtureTicket(
                    'blocker',
                    'todo',
                    'a10',
                    [],
                    `## Preconditions\n\n\`\`\`\n- \`${MEMBER_TWO}\`\n\`\`\`\n`
                ),
            })
        );

        const { exit } = runWrite(
            root,
            'merge',
            UMBRELLA,
            MEMBER_ONE,
            MEMBER_TWO,
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        const umbrella = await readFile(path.join(root, 'board', 'merge-umbrella.md'), 'utf8');
        expect(fieldOf(umbrella, 'order')).toBe('"a01"');
        await expect(
            access(path.join(root, 'board', 'done', `${MEMBER_TWO}.md`))
        ).resolves.toBeUndefined();
    });

    it('waits for a held lock before merging', async () => {
        // RISK-harness-board-29: the placement and every retirement run inside one withBoardLock.
        const root = await makeFixture(mergeBoard());
        const lock = path.join(root, 'board', '.write.lock');
        await writeFile(lock, heldLock(process.pid));

        const run = spawnWrite(root, 'merge', UMBRELLA, MEMBER_ONE, MEMBER_TWO, '--dir', 'board');
        try {
            await waitForStderr(run, 'waiting for the board lock held by pid');
            // Held: the umbrella has not moved and no member is retired.
            const heldUmbrella = await readFile(
                path.join(root, 'board', 'merge-umbrella.md'),
                'utf8'
            );
            expect(fieldOf(heldUmbrella, 'order')).toBe('"a05"');
            await expect(access(path.join(root, 'board', 'done'))).rejects.toThrow();

            await rm(lock);
            const result = await run.exited;
            expect(result.exit).toBe(0);
            const mergedUmbrella = await readFile(
                path.join(root, 'board', 'merge-umbrella.md'),
                'utf8'
            );
            expect(fieldOf(mergedUmbrella, 'order')).toBe('"a01"');
            await expect(
                access(path.join(root, 'board', 'done', `${MEMBER_ONE}.md`))
            ).resolves.toBeUndefined();
        } finally {
            run.child.kill();
        }
    });
});

/**
`to-plan` is the analyzed queue: a `move` or `new` into it refuses unless the ticket carries exactly
one `size:*` label. The guard judges the resulting label set (so a `move --labels` is judged by its
replacement), and leaving `to-plan` is unguarded. RISK-28.
*/
describe('pnpm board move guards the to-plan size (RISK-28)', () => {
    it('refuses a move to to-plan without one size label (RISK-28)', async () => {
        const root = await makeFixture({
            'board/unsized.md': mergeFixtureTicket('unsized', 'to-analyze', 'a01', ['area:canvas']),
        });

        const { exit, output } = runWrite(root, 'move', 'unsized', 'to-plan', '--dir', 'board');

        expect(exit).toBe(1);
        expect(output).toContain('exactly one size:*');
        const text = await readFile(path.join(root, 'board', 'unsized.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"to-analyze"');
    });

    it('moves to to-plan with one size label and keeps its order (RISK-28)', async () => {
        const root = await makeFixture({
            'board/sized.md': mergeFixtureTicket('sized', 'to-analyze', 'a07', [
                'area:canvas',
                'size:m',
            ]),
        });

        const { exit } = runWrite(root, 'move', 'sized', 'to-plan', '--dir', 'board');

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'sized.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"to-plan"');
        expect(fieldOf(text, 'order')).toBe('"a07"');
    });

    it('refuses a move to to-plan with two size labels (RISK-28)', async () => {
        const root = await makeFixture({
            'board/two-sizes.md': mergeFixtureTicket('two-sizes', 'to-analyze', 'a01', [
                'size:s',
                'size:l',
            ]),
        });

        const { exit, output } = runWrite(root, 'move', 'two-sizes', 'to-plan', '--dir', 'board');

        expect(exit).toBe(1);
        expect(output).toContain('exactly one size:*');
    });

    it('refuses a new ticket in to-plan without one size label (RISK-28)', async () => {
        const root = await makeFixture({ 'board/.keep': '' });

        const { exit, output } = runWrite(
            root,
            'new',
            '--title',
            'Unsized plan',
            '--status',
            'to-plan',
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('exactly one size:*');
        const files = await readdir(path.join(root, 'board'), { recursive: true });
        expect(files.filter((file) => file.endsWith('.md'))).toEqual([]);
    });

    it('creates a new ticket in to-plan with a size label (RISK-28)', async () => {
        const root = await makeFixture({ 'board/.keep': '' });

        const { exit } = runWrite(
            root,
            'new',
            '--title',
            'Sized plan',
            '--status',
            'to-plan',
            '--labels',
            'size:s',
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        const written = await otherTicketFile(root, []);
        const text = await readFile(path.join(root, 'board', written), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"to-plan"');
        expect(fieldOf(text, 'labels')).toContain('size:s');
    });

    it('moves out of to-plan without rechecking the size (RISK-28)', async () => {
        const root = await makeFixture({
            'board/leaving.md': mergeFixtureTicket('leaving', 'to-plan', 'a01', ['size:s']),
        });

        const { exit } = runWrite(
            root,
            'move',
            'leaving',
            'todo',
            '--labels',
            'area:canvas',
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'leaving.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"todo"');
        expect(fieldOf(text, 'labels')).not.toContain('size:');
    });
});

/**
A ticket whose spec needs a new direct third-party package (`dep-review`) enters `to-plan`, merges
or appears in `merge-candidates` only after the dependency-auditor signs it off (`dep-signoff`); the
audit reports a live `to-plan` or `todo` bypass. RISK-harness-board-52.
*/
describe('pnpm board dependency sign-off guards (RISK-harness-board-52)', () => {
    it('refuses a move into to-plan with dep-review and no dep-signoff (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/unsigned-dep.md': mergeFixtureTicket('unsigned-dep', 'to-analyze', 'a01', [
                'size:m',
                'dep-review',
            ]),
        });

        const { exit, output } = runWrite(
            root,
            'move',
            'unsigned-dep',
            'to-plan',
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('unsigned-dep');
        expect(output).toContain('missing dep-signoff');
        expect(output).toContain('dependency-auditor');
        expect(output).toContain('to-analyze');
        const text = await readFile(path.join(root, 'board', 'unsigned-dep.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"to-analyze"');
    });

    it('moves into to-plan when move --labels adds dep-signoff (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/unsigned-dep.md': mergeFixtureTicket('unsigned-dep', 'to-analyze', 'a01', [
                'size:m',
                'dep-review',
            ]),
        });

        const { exit } = runWrite(
            root,
            'move',
            'unsigned-dep',
            'to-plan',
            '--labels',
            'size:m,dep-review,dep-signoff',
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'unsigned-dep.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"to-plan"');
        expect(fieldOf(text, 'labels')).toContain('dep-signoff');
    });

    it('refuses new --status to-plan with dep-review and no dep-signoff, writing nothing (RISK-harness-board-52)', async () => {
        const root = await makeFixture({ 'board/.keep': '' });

        const { exit, output } = runWrite(
            root,
            'new',
            '--title',
            'Unsigned dependency',
            '--status',
            'to-plan',
            '--labels',
            'size:m,dep-review',
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('missing dep-signoff');
        expect(output).toContain('dependency-auditor');
        const files = await readdir(path.join(root, 'board'), { recursive: true });
        expect(files.filter((file) => file.endsWith('.md'))).toEqual([]);
    });

    it('accepts new --status to-plan with both dep-review and dep-signoff (RISK-harness-board-52)', async () => {
        const root = await makeFixture({ 'board/.keep': '' });

        const { exit } = runWrite(
            root,
            'new',
            '--title',
            'Signed dependency',
            '--status',
            'to-plan',
            '--labels',
            'size:m,dep-review,dep-signoff',
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        const written = await otherTicketFile(root, []);
        const text = await readFile(path.join(root, 'board', written), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"to-plan"');
        expect(fieldOf(text, 'labels')).toContain('dep-review');
        expect(fieldOf(text, 'labels')).toContain('dep-signoff');
    });

    it('leaves a to-plan move with neither dependency label unaffected (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/plain.md': mergeFixtureTicket('plain', 'to-analyze', 'a01', ['size:s']),
        });

        const { exit } = runWrite(root, 'move', 'plain', 'to-plan', '--dir', 'board');

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'plain.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"to-plan"');
    });

    it('leaves a to-plan move carrying both dep-review and dep-signoff unaffected (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/signed.md': mergeFixtureTicket('signed', 'to-analyze', 'a01', [
                'size:s',
                'dep-review',
                'dep-signoff',
            ]),
        });

        const { exit } = runWrite(root, 'move', 'signed', 'to-plan', '--dir', 'board');

        expect(exit).toBe(0);
        const text = await readFile(path.join(root, 'board', 'signed.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"to-plan"');
    });

    it('refuses a merge with an unsigned dep-review member, leaving the board bytes unchanged (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/merge-umbrella.md': mergeFixtureTicket('merge-umbrella', 'todo', 'a05', [
                'tooling',
                'size:m',
            ]),
            'board/merge-member-one.md': mergeFixtureTicket('merge-member-one', 'to-plan', 'a01', [
                'bug',
                'size:s',
                'dep-review',
            ]),
            'board/merge-member-two.md': mergeFixtureTicket('merge-member-two', 'to-plan', 'a02', [
                'area',
                'size:xs',
            ]),
        });
        const before = await boardSnapshot(root);

        const { exit, output } = runWrite(
            root,
            'merge',
            'merge-umbrella',
            'merge-member-one',
            'merge-member-two',
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('merge-member-one');
        expect(output).toContain('missing dep-signoff');
        expect(output).toContain('dependency-auditor');
        expect(await boardSnapshot(root)).toEqual(before);
    });

    it('refuses a merge with an unsigned dep-review umbrella, leaving the board bytes unchanged (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/merge-umbrella.md': mergeFixtureTicket('merge-umbrella', 'todo', 'a05', [
                'tooling',
                'size:m',
                'dep-review',
            ]),
            'board/merge-member-one.md': mergeFixtureTicket('merge-member-one', 'to-plan', 'a01', [
                'bug',
                'size:s',
            ]),
            'board/merge-member-two.md': mergeFixtureTicket('merge-member-two', 'to-plan', 'a02', [
                'area',
                'size:xs',
            ]),
        });
        const before = await boardSnapshot(root);

        const { exit, output } = runWrite(
            root,
            'merge',
            'merge-umbrella',
            'merge-member-one',
            'merge-member-two',
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('merge-umbrella');
        expect(output).toContain('missing dep-signoff');
        expect(output).toContain('dependency-auditor');
        expect(await boardSnapshot(root)).toEqual(before);
    });

    it('excludes an unsigned dep-review ticket from merge-candidates and includes the signed one (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/unsigned-dep.md': mergeFixtureTicket('unsigned-dep', 'to-plan', 'a01', [
                'area-unsigned',
                'size:xs',
                'dep-review',
            ]),
            'board/unsigned-peer.md': mergeFixtureTicket('unsigned-peer', 'to-plan', 'a02', [
                'area-unsigned',
                'size:s',
                'dep-review',
            ]),
            'board/signed-dep.md': mergeFixtureTicket('signed-dep', 'to-plan', 'a03', [
                'area-signed',
                'size:s',
                'dep-review',
                'dep-signoff',
            ]),
            'board/signed-peer.md': mergeFixtureTicket('signed-peer', 'to-plan', 'a04', [
                'area-signed',
                'size:xs',
                'dep-review',
                'dep-signoff',
            ]),
        });

        const { exit, output } = runWrite(root, 'merge-candidates', '--dir', 'board');

        expect(exit).toBe(0);
        expect(output).toContain('signed-dep');
        expect(output).toContain('signed-peer');
        expect(output).not.toContain('unsigned-dep');
        expect(output).not.toContain('unsigned-peer');
    });
});

/**
The writer sorts a column with the same `compareOrder` the query reads with, so a numeric key the
extension can write and the fixed-width `keyOf` output with both cases land where `--stage todo
--limit 1` says they are. A present-but-empty `order` (`''`, `null`, `~`) is dropped by both readers,
so it sorts last; `~` needs a move read-back because it sorts last either way. RISK-harness-board-11,
RISK-harness-board-12, RISK-harness-board-13 and RISK-harness-board-14.
*/
describe('pnpm board place orders keys like the queue (RISK-harness-board-11 / RISK-harness-board-12 / RISK-harness-board-13 / RISK-harness-board-14)', () => {
    const ORDER_FIELDS = 'order';

    it('renumbers a placed column with order "2" before order "10" (RISK-harness-board-12)', async () => {
        const root = await makeFixture({
            'board/order-six.md': ticketWith('order-six', '6'),
            'board/order-ten.md': ticketWith('order-ten', '10'),
            'board/order-two.md': ticketWith('order-two', '2'),
        });

        const { exit } = runWrite(root, 'place', 'order-six', '--bottom', '--dir', 'board');

        expect(exit).toBe(0);
        // Numeric order is 2, 6, 10, so the bottom placement leaves order-two at the head.
        const two = await readFile(path.join(root, 'board', 'order-two.md'), 'utf8');
        const ten = await readFile(path.join(root, 'board', 'order-ten.md'), 'utf8');
        expect(fieldOf(two, ORDER_FIELDS)).toBe('"a00"');
        expect(fieldOf(ten, ORDER_FIELDS)).toBe('"a01"');
    });

    it('renumbers a placed column with order "a0A" before order "a0a" (RISK-harness-board-13)', async () => {
        const root = await makeFixture({
            'board/order-upper.md': ticketWith('order-upper', 'a0A'),
            'board/order-middle.md': ticketWith('order-middle', 'a0B'),
            'board/order-lower.md': ticketWith('order-lower', 'a0a'),
        });

        const { exit } = runWrite(root, 'place', 'order-upper', '--bottom', '--dir', 'board');

        expect(exit).toBe(0);
        // Code-unit order is a0A, a0B, a0a, so the middle ticket takes the head.
        const middle = await readFile(path.join(root, 'board', 'order-middle.md'), 'utf8');
        const lower = await readFile(path.join(root, 'board', 'order-lower.md'), 'utf8');
        expect(fieldOf(middle, ORDER_FIELDS)).toBe('"a00"');
        expect(fieldOf(lower, ORDER_FIELDS)).toBe('"a01"');
    });

    it('allocates the key after the numeric maximum (RISK-harness-board-12)', async () => {
        const root = await makeFixture({
            'board/order-two.md': ticketWith('order-two', '2'),
            'board/order-ten.md': ticketWith('order-ten', '10'),
        });

        const { exit } = runWrite(root, 'new', '--title', 'After numeric max', '--dir', 'board');

        expect(exit).toBe(0);
        const written = await otherTicketFile(root, ['order-two.md', 'order-ten.md']);
        const text = await readFile(path.join(root, 'board', written), 'utf8');
        expect(fieldOf(text, ORDER_FIELDS)).toBe('"11"');
    });

    it('allocates the key after the fixed-width maximum (RISK-harness-board-13)', async () => {
        const root = await makeFixture({
            'board/order-upper.md': ticketWith('order-upper', 'a0A'),
            'board/order-lower.md': ticketWith('order-lower', 'a0a'),
        });

        const { exit } = runWrite(root, 'new', '--title', 'After fixed max', '--dir', 'board');

        expect(exit).toBe(0);
        const written = await otherTicketFile(root, ['order-upper.md', 'order-lower.md']);
        const text = await readFile(path.join(root, 'board', written), 'utf8');
        expect(fieldOf(text, ORDER_FIELDS)).toBe('"a0b"');
    });

    it('places a merged umbrella with order "2" before order "10" (RISK-harness-board-12)', async () => {
        const root = await makeFixture({
            'board/umbrella.md': mergeFixtureTicket('umbrella', 'todo', 'a05', ['size:m']),
            'board/member-one.md': mergeFixtureTicket('member-one', 'to-plan', 'a0C', ['size:s']),
            'board/member-two.md': mergeFixtureTicket('member-two', 'to-plan', 'a0D', ['size:s']),
            'board/order-ten.md': mergeFixtureTicket('order-ten', 'todo', '10', []),
            'board/order-two.md': mergeFixtureTicket('order-two', 'todo', '2', []),
        });

        const { exit } = runWrite(
            root,
            'merge',
            'umbrella',
            'member-one',
            'member-two',
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        // Numeric order is 2, 10, a05, so the merge leaves order-two at the head.
        const two = await readFile(path.join(root, 'board', 'order-two.md'), 'utf8');
        const ten = await readFile(path.join(root, 'board', 'order-ten.md'), 'utf8');
        expect(fieldOf(two, ORDER_FIELDS)).toBe('"a00"');
        expect(fieldOf(ten, ORDER_FIELDS)).toBe('"a01"');
    });

    it('places a merged umbrella with order "a0A" before order "a0a" (RISK-harness-board-13)', async () => {
        const root = await makeFixture({
            'board/umbrella.md': mergeFixtureTicket('umbrella', 'todo', 'a05', ['size:m']),
            'board/member-one.md': mergeFixtureTicket('member-one', 'to-plan', 'a0C', ['size:s']),
            'board/member-two.md': mergeFixtureTicket('member-two', 'to-plan', 'a0D', ['size:s']),
            'board/order-upper.md': mergeFixtureTicket('order-upper', 'todo', 'a0A', []),
            'board/order-lower.md': mergeFixtureTicket('order-lower', 'todo', 'a0a', []),
        });

        const { exit } = runWrite(
            root,
            'merge',
            'umbrella',
            'member-one',
            'member-two',
            '--dir',
            'board'
        );

        expect(exit).toBe(0);
        // Code-unit order is a05, a0A, a0a, so the merge leaves order-upper at the head.
        const upper = await readFile(path.join(root, 'board', 'order-upper.md'), 'utf8');
        const lower = await readFile(path.join(root, 'board', 'order-lower.md'), 'utf8');
        expect(fieldOf(upper, ORDER_FIELDS)).toBe('"a00"');
        expect(fieldOf(lower, ORDER_FIELDS)).toBe('"a02"');
    });

    it.each(['', 'null'])(
        'renumbers a present-but-empty order %j last, where --stage --limit 1 names the head (RISK-harness-board-11 / RISK-harness-board-14)',
        async (orderLine) => {
            const root = await makeFixture({
                'board/empty-order.md': ticketWith('empty-order', orderLine, 'todo', true),
                'board/normal-order.md': ticketWith('normal-order', 'z00', 'todo'),
                'board/third-order.md': ticketWith('third-order', 'z01', 'todo'),
            });

            const before = runQuery(root, '--stage', 'todo', '--limit', '1');
            expect(before.exit).toBe(0);
            expect(before.output).toContain('normal-order');

            const { exit } = runWrite(root, 'place', 'third-order', '--bottom', '--dir', 'board');
            expect(exit).toBe(0);

            // Both readers drop the present-but-empty key, so `compareOrder` sorts it last: the
            // renumber keeps normal-order at the head and the query still names it.
            const empty = await readFile(path.join(root, 'board', 'empty-order.md'), 'utf8');
            const normal = await readFile(path.join(root, 'board', 'normal-order.md'), 'utf8');
            expect(fieldOf(normal, ORDER_FIELDS)).toBe('"a00"');
            expect(fieldOf(empty, ORDER_FIELDS)).toBe('"a01"');

            const after = runQuery(root, '--stage', 'todo', '--limit', '1');
            expect(after.exit).toBe(0);
            expect(after.output).toContain('normal-order');
            expect(after.output).not.toContain('empty-order');
        }
    );

    it('drops a present-but-empty order "~" on a move, where --stage --limit 1 names the head (RISK-harness-board-11)', async () => {
        const root = await makeFixture({
            'board/empty-order.md': ticketWith('empty-order', '~', 'todo', true),
            'board/normal-order.md': ticketWith('normal-order', 'z00', 'todo'),
        });

        const before = runQuery(root, '--stage', 'todo', '--limit', '1');
        expect(before.exit).toBe(0);
        expect(before.output).toContain('normal-order');

        const { exit } = runWrite(root, 'move', 'empty-order', 'todo', '--dir', 'board');
        expect(exit).toBe(0);

        // Guarded, the bare `~` is dropped, so the re-serialised ticket carries no `order:` line at
        // all; guardless it would round-trip as `order: "~"` and sort last all the same.
        const empty = await readFile(path.join(root, 'board', 'empty-order.md'), 'utf8');
        expect(fieldOf(empty, ORDER_FIELDS)).toBeUndefined();

        const after = runQuery(root, '--stage', 'todo', '--limit', '1');
        expect(after.exit).toBe(0);
        expect(after.output).toContain('normal-order');
        expect(after.output).not.toContain('empty-order');
    });
});
