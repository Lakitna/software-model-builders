/**
The skip that keeps one stray file from blocking the board: `readAll()` in `kanban-write.mjs` treats a
`.md` with no frontmatter block as "not a ticket" and skips it, because `kanban-query.mjs`'s
`loadTicket` already does. `createTicket`'s canonical-path `existsSync` check is still what refuses a
title whose file that stray occupies.

The writer is a dependency-free script, so each case spawns it against a throwaway fixture root: a
board directory holding the files under test. `readTicket`'s other filter (frontmatter without an `id`
field) is pinned here too, so the two skips cannot be confused. A later describe pins the closing
rule: both `move` and `new --status` refuse a close with no review section, and `## Wontfix` is
`done`-only.
*/
import { spawnSync } from 'node:child_process';
import { access, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(
    new URL('../../.agents/skills/kanban-markdown/scripts/kanban-write.mjs', import.meta.url)
);

/**
 * Fixture roots are removed after each test; an object keeps the hook's writes out of module state.
 */
const fixture = { roots: [] as string[] };

async function makeFixture(files: Record<string, string>): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'kanban-write-'));
    fixture.roots.push(root);
    for (const [relativePath, content] of Object.entries(files)) {
        const absolute = path.join(root, relativePath);
        await mkdir(path.dirname(absolute), { recursive: true });
        await writeFile(absolute, content);
    }
    return root;
}

/**
A minimal backlog ticket the writer parses: an `id`, a live status and an `order` in that column.
 */
const REAL_TICKET = [
    '---',
    'id: "real-ticket"',
    'status: "backlog"',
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
    return new RegExp(`^${field}: (.*)$`, 'mu').exec(text)?.[1];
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

describe('kanban-write readAll skips a .md with no frontmatter', () => {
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
            'board/anonymous.md': '---\nstatus: "todo"\n---\n\n# Anonymous\n',
        });

        const created = runWrite(root, 'new', '--title', 'No id field', '--dir', 'board');
        expect(created.exit).toBe(0);

        // One readable ticket in the column: the anonymous file is not counted as a second id.
        const normalized = runWrite(root, 'normalize', '--dir', 'board');
        expect(normalized.exit).toBe(0);
        expect(normalized.output).toContain('Clean: 1 id(s), one file each.');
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

describe('kanban-write move maintains completedAt by the previous status', () => {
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

describe('kanban-write enforces the closing-column review rule', () => {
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

    it('refuses a Wontfix into owner-review, where only a review section admits', async () => {
        const root = await makeFixture({
            'board/wontfix.md': closeableTicket('wontfix', 'review', undefined, WONTFIX_HEADING),
        });

        const { exit, output } = runWrite(
            root,
            'move',
            'wontfix',
            'owner-review',
            '--dir',
            'board'
        );

        expect(exit).toBe(1);
        expect(output).toContain('wontfix');
        expect(output).toContain('no review section');
        const text = await readFile(path.join(root, 'board', 'wontfix.md'), 'utf8');
        expect(fieldOf(text, 'status')).toBe('"review"');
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
