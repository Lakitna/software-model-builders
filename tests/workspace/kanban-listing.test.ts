/**
`kanban-query.mjs` lists the live board, and `archived/` is history. A `done` ticket in `done/` and
an archived legacy close both carry `status: "done"`, so a status-only listing would present history
as the done column. The listing therefore reads `done/` alone and skips `archived/` unless
`--include-archive` is passed, matching `--audit`. Each case runs the script against a throwaway
fixture root holding one ticket in each folder, both `status: "done"`.
*/
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(
    new URL('../../.agents/skills/kanban-markdown/scripts/kanban-query.mjs', import.meta.url)
);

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
A parsed ticket with the minimum frontmatter the query reads. Both fixture files share a status, so
only the folder distinguishes the live done column from the archive.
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
A parsed JSON row is a ticket when it carries a string `id`; the query's shape otherwise is not this
test's concern, so the guard keeps `JSON.parse`'s `any` out of the assertion.
*/
function isTicket(value: unknown): value is { id: string } {
    return (
        typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string'
    );
}

function runQuery(root: string, ...arguments_: string[]): { exit: number | null; output: string } {
    const result = spawnSync(process.execPath, [SCRIPT, 'board', ...arguments_], {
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

describe('kanban-query listing archive scope', () => {
    it('--stage done lists only the done/ ticket', async () => {
        const root = await doneAndArchivedFixture();

        const { exit, output } = runQuery(root, '--stage', 'done');

        expect(exit).toBe(0);
        expect(output).toContain('live-close');
        expect(output).not.toContain('archived-close');
        expect(output).toContain('done - 1 ticket(s)');
    });

    it('--stage done --include-archive also lists the archived/ ticket', async () => {
        const root = await doneAndArchivedFixture();

        const { exit, output } = runQuery(root, '--stage', 'done', '--include-archive');

        expect(exit).toBe(0);
        expect(output).toContain('live-close');
        expect(output).toContain('archived-close');
        expect(output).toContain('done - 2 ticket(s)');
    });

    it('the unfiltered listing skips archived/ unless --include-archive is passed', async () => {
        const root = await doneAndArchivedFixture();

        const defaultListing = runQuery(root);
        const inclusive = runQuery(root, '--include-archive');

        expect(defaultListing.exit).toBe(0);
        expect(defaultListing.output).not.toContain('archived-close');
        expect(inclusive.exit).toBe(0);
        expect(inclusive.output).toContain('archived-close');
    });

    it('--stage done --json omits the archived/ ticket', async () => {
        const root = await doneAndArchivedFixture();

        const { exit, output } = runQuery(root, '--stage', 'done', '--json');
        const parsed: unknown = JSON.parse(output);
        const ids = Array.isArray(parsed)
            ? parsed.map((item: unknown) => (isTicket(item) ? item.id : ''))
            : [];

        expect(exit).toBe(0);
        expect(ids).toEqual(['live-close']);
    });
});
