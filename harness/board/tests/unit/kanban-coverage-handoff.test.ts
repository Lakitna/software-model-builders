/**
 * `pnpm board coverage-handoff` on the compiled CLI: the open record and label, the
 * open/list/resolve surface, the one-open invariant, the id sequence, resolution history,
 * fenced-example scanning and the origin ticket's canonical-path guard. RISK-harness-board-45.
 */
import { spawnSync } from 'node:child_process';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../../../../harness/dist/cli.js', import.meta.url));
const FIXTURE_ROOT = fileURLToPath(new URL('../../../../tmp', import.meta.url));
const fixture = { roots: [] as string[] };

async function makeFixture(files: Record<string, string>): Promise<string> {
    await mkdir(FIXTURE_ROOT, { recursive: true });
    const root = await mkdtemp(path.join(FIXTURE_ROOT, 'kanban-coverage-handoff-'));
    fixture.roots.push(root);
    for (const [relativePath, content] of Object.entries(files)) {
        const absolute = path.join(root, relativePath);
        await mkdir(path.dirname(absolute), { recursive: true });
        await writeFile(absolute, content);
    }
    return root;
}

function ticket(
    id: string,
    options: { labels?: string[]; body?: string; status?: string } = {}
): string {
    const labels = options.labels ?? ['size:m', 'board'];
    const lines = [
        '---',
        `id: "${id}"`,
        `status: "${options.status ?? 'todo'}"`,
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-12-08T00:00:00.000Z"',
        'modified: "2026-12-08T00:00:00.000Z"',
        'completedAt: null',
        `labels: [${labels.map((label) => `"${label}"`).join(', ')}]`,
        'order: "a0"',
        '---',
        '',
        `# ${id}`,
        '',
        options.body ?? '## Goal\n\nKeep this body.\n\n## Preconditions\n\nNone.\n',
    ];
    return lines.join('\n');
}

function run(
    root: string,
    ...arguments_: string[]
): {
    exit: number | null;
    stdout: string;
    stderr: string;
    output: string;
} {
    const result = spawnSync(process.execPath, [SCRIPT, ...arguments_], {
        cwd: root,
        encoding: 'utf8',
    });
    return {
        exit: result.status,
        stdout: result.stdout,
        stderr: result.stderr,
        output: result.stdout + result.stderr,
    };
}

function openArguments(
    id = 'origin-ticket',
    overrides: Record<string, string | undefined> = {}
): string[] {
    const values: Record<string, string | undefined> = {
        tree: 'tree-abc123',
        review: 'review-7',
        subject: 'RISK-harness-board-45',
        spec: 'harness/board/tests/RISKS.md',
        case: 'refuses a second open coverage handoff, a missing field and an unknown ticket',
        claim: 'A coverage handoff is recorded on its origin ticket',
        ask: 'Record the ledger row',
        blocking: 'blocks the close',
        evidence:
            'pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-coverage-handoff.test.ts',
    };
    for (const [key, value] of Object.entries(overrides)) {
        values[key] = value;
    }
    const arguments_: string[] = ['coverage-handoff', 'open', id];
    for (const key of [
        'tree',
        'review',
        'subject',
        'spec',
        'case',
        'claim',
        'ask',
        'blocking',
        'evidence',
    ]) {
        const value = values[key];
        if (value !== undefined) {
            arguments_.push(`--${key}`, value);
        }
    }
    arguments_.push('--dir', 'board');
    return arguments_;
}

function resolveArguments(
    ticketId: string,
    coverageHandoffId: string,
    overrides: Record<string, string | undefined> = {}
): string[] {
    const values: Record<string, string | undefined> = {
        outcome: 'Ledger row applied',
        rows: 'RISK-harness-board-45 tested',
        tickets: 'none',
        evidence: 'vitest kanban-coverage-handoff.test.ts exits 0',
    };
    for (const [key, value] of Object.entries(overrides)) {
        values[key] = value;
    }
    const arguments_: string[] = ['coverage-handoff', 'resolve', ticketId, coverageHandoffId];
    for (const key of ['outcome', 'rows', 'tickets', 'evidence']) {
        const value = values[key];
        if (value !== undefined) {
            arguments_.push(`--${key}`, value);
        }
    }
    arguments_.push('--dir', 'board');
    return arguments_;
}

function countOf(text: string, needle: string): number {
    return text.split(needle).length - 1;
}

function isCoverageHandoffRow(value: unknown): value is Record<string, string> {
    return typeof value === 'object' && value !== null && 'id' in value && 'status' in value;
}

function parseRows(output: string): Record<string, string>[] {
    const parsed: unknown = JSON.parse(output);
    return Array.isArray(parsed) ? parsed.filter((entry) => isCoverageHandoffRow(entry)) : [];
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

describe('pnpm board coverage-handoff (RISK-harness-board-45)', () => {
    it('opens a coverage handoff with the required record, adds the label once and preserves the rest of the ticket', async () => {
        const root = await makeFixture({ 'board/origin-ticket.md': ticket('origin-ticket') });

        const result = run(root, ...openArguments());

        expect(result.exit).toBe(0);
        const written = await readFile(path.join(root, 'board', 'origin-ticket.md'), 'utf8');
        expect(written).toContain('## Coverage handoff');
        expect(written).toContain('### Coverage handoff CH1 — open');
        expect(written).toContain('- origin: origin-ticket');
        expect(written).toMatch(/^- created: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/mu);
        expect(written).toContain('- tree: tree-abc123');
        expect(written).toContain('- review: review-7');
        expect(written).toContain('- subject: RISK-harness-board-45');
        expect(written).toContain('- spec: harness/board/tests/RISKS.md');
        expect(written).toContain(
            '- case: refuses a second open coverage handoff, a missing field and an unknown ticket'
        );
        expect(written).toContain('- claim: A coverage handoff is recorded on its origin ticket');
        expect(written).toContain('- ask: Record the ledger row');
        expect(written).toContain('- blocking: blocks the close');
        expect(written).toContain(
            '- evidence: pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-coverage-handoff.test.ts'
        );
        expect(written).toContain('labels: ["size:m", "board", "coverage-handoff"]');
        expect(countOf(written, '"coverage-handoff"')).toBe(1);
        expect(written).not.toContain('modified: "2026-12-08T00:00:00.000Z"');
        expect(written).toContain('status: "todo"');
        expect(written).toContain('order: "a0"');
        expect(written).toContain('priority: "medium"');
        expect(written).toContain('## Goal\n\nKeep this body.\n\n## Preconditions\n\nNone.\n');
    });

    it('refuses a second open coverage handoff, a missing field and an unknown ticket', async () => {
        const root = await makeFixture({ 'board/origin-ticket.md': ticket('origin-ticket') });
        const file = path.join(root, 'board', 'origin-ticket.md');
        const initial = await readFile(file, 'utf8');

        const missingField = run(root, ...openArguments('origin-ticket', { subject: undefined }));
        expect(missingField.exit).toBe(1);
        expect(missingField.stderr).toContain('error:');
        expect(await readFile(file, 'utf8')).toBe(initial);

        expect(run(root, ...openArguments()).exit).toBe(0);
        const before = await readFile(file, 'utf8');

        const second = run(root, ...openArguments());
        expect(second.exit).toBe(1);
        expect(second.stderr).toContain('error:');
        expect(await readFile(file, 'utf8')).toBe(before);

        const unknownTicket = run(root, ...openArguments('missing-ticket'));
        expect(unknownTicket.exit).toBe(1);
        expect(unknownTicket.stderr).toContain('error:');
        expect(await readFile(file, 'utf8')).toBe(before);
    });

    it('lists open coverage handoffs as text and JSON, and hides resolved history until asked', async () => {
        const root = await makeFixture({
            'board/ticket-a.md': ticket('ticket-a'),
            'board/ticket-b.md': ticket('ticket-b'),
            'board/archived/old-ticket.md': ticket('old-ticket', {
                status: 'done',
                body:
                    '## Coverage handoff\n\n' +
                    '### Coverage handoff CH1 — open\n\n' +
                    '- origin: old-ticket\n' +
                    '- created: 2026-12-08T00:00:00.000Z\n' +
                    '- tree: old-tree\n' +
                    '- review: old-review\n' +
                    '- subject: Archived subject\n' +
                    '- spec: old-spec\n' +
                    '- case: old case\n' +
                    '- claim: old claim\n' +
                    '- ask: old ask\n' +
                    '- blocking: none\n' +
                    '- evidence: old evidence\n',
            }),
        });
        expect(run(root, ...openArguments('ticket-a', { subject: 'Subject A' })).exit).toBe(0);
        expect(run(root, ...openArguments('ticket-b', { subject: 'Subject B' })).exit).toBe(0);
        expect(run(root, ...resolveArguments('ticket-b', 'CH1')).exit).toBe(0);

        const text = run(root, 'coverage-handoff', 'list', '--dir', 'board');
        expect(text.exit).toBe(0);
        expect(text.stdout).toContain('CH1  ticket-a  open  Subject A');
        expect(text.stdout).not.toContain('ticket-b');
        expect(text.stdout).not.toContain('old-ticket');

        const json = run(root, 'coverage-handoff', 'list', '--json', '--dir', 'board');
        expect(json.exit).toBe(0);
        const openRows = parseRows(json.stdout);
        expect(openRows).toHaveLength(1);
        expect(Object.keys(openRows[0])).toEqual([
            'id',
            'origin',
            'status',
            'created',
            'tree',
            'review',
            'subject',
            'spec',
            'case',
            'claim',
            'ask',
            'blocking',
            'evidence',
        ]);
        expect(openRows[0]).toMatchObject({
            id: 'CH1',
            origin: 'ticket-a',
            status: 'open',
            tree: 'tree-abc123',
            review: 'review-7',
            subject: 'Subject A',
            spec: 'harness/board/tests/RISKS.md',
            case: 'refuses a second open coverage handoff, a missing field and an unknown ticket',
            claim: 'A coverage handoff is recorded on its origin ticket',
            ask: 'Record the ledger row',
            blocking: 'blocks the close',
            evidence:
                'pnpm --filter @repo/harness-board exec vitest run tests/unit/kanban-coverage-handoff.test.ts',
        });

        const history = run(root, 'coverage-handoff', 'list', '--history', '--dir', 'board');
        expect(history.exit).toBe(0);
        expect(history.stdout).toContain('CH1  ticket-a  open  Subject A');
        expect(history.stdout).toContain('CH1  ticket-b  resolved  Subject B');
        expect(history.stdout).not.toContain('old-ticket');

        const historyJson = run(
            root,
            'coverage-handoff',
            'list',
            '--json',
            '--history',
            '--dir',
            'board'
        );
        expect(historyJson.exit).toBe(0);
        const historyRows = parseRows(historyJson.stdout);
        expect(historyRows).toHaveLength(2);
        const resolved = historyRows.find((row) => row.origin === 'ticket-b');
        expect(Object.keys(resolved ?? {})).toEqual([
            'id',
            'origin',
            'status',
            'created',
            'tree',
            'review',
            'subject',
            'spec',
            'case',
            'claim',
            'ask',
            'blocking',
            'evidence',
            'outcome',
            'rows',
            'tickets',
            'resolutionEvidence',
            'resolved',
        ]);
        expect(resolved).toMatchObject({
            status: 'resolved',
            outcome: 'Ledger row applied',
            rows: 'RISK-harness-board-45 tested',
            tickets: 'none',
            resolutionEvidence: 'vitest kanban-coverage-handoff.test.ts exits 0',
        });

        const origin = run(
            root,
            'coverage-handoff',
            'list',
            '--history',
            '--origin',
            'ticket-b',
            '--dir',
            'board'
        );
        expect(origin.exit).toBe(0);
        expect(origin.stdout).toContain('CH1  ticket-b  resolved  Subject B');
        expect(origin.stdout).not.toContain('ticket-a');
    });

    it('resolves an open coverage handoff with the outcome, rows, tickets and evidence, removes the label and keeps the record', async () => {
        const root = await makeFixture({ 'board/origin-ticket.md': ticket('origin-ticket') });
        expect(run(root, ...openArguments()).exit).toBe(0);

        const result = run(root, ...resolveArguments('origin-ticket', 'CH1'));

        expect(result.exit).toBe(0);
        const written = await readFile(path.join(root, 'board', 'origin-ticket.md'), 'utf8');
        expect(written).toContain('### Coverage handoff CH1 — resolved');
        expect(written).not.toContain('### Coverage handoff CH1 — open');
        expect(written).toContain('- outcome: Ledger row applied');
        expect(written).toContain('- rows: RISK-harness-board-45 tested');
        expect(written).toContain('- tickets: none');
        expect(written).toContain(
            '- resolution evidence: vitest kanban-coverage-handoff.test.ts exits 0'
        );
        expect(written).toMatch(/^- resolved: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/mu);
        expect(written.indexOf('- evidence:')).toBeLessThan(written.indexOf('- outcome:'));
        expect(written).toContain('- origin: origin-ticket');
        expect(written).toContain('- tree: tree-abc123');
        expect(written).toContain('- subject: RISK-harness-board-45');
        expect(written).toContain('labels: ["size:m", "board"]');
        expect(written).not.toContain('"coverage-handoff"');
        expect(written).toContain('status: "todo"');
        expect(written).toContain('order: "a0"');
        expect(written).toContain('## Goal\n\nKeep this body.\n\n## Preconditions\n\nNone.\n');
    });

    it('allows a new coverage-handoff id after a resolution and refuses an unknown, missing or double resolution', async () => {
        const root = await makeFixture({ 'board/origin-ticket.md': ticket('origin-ticket') });
        const file = path.join(root, 'board', 'origin-ticket.md');
        expect(run(root, ...openArguments()).exit).toBe(0);
        expect(run(root, ...resolveArguments('origin-ticket', 'CH1')).exit).toBe(0);
        expect(run(root, ...openArguments('origin-ticket', { blocking: 'none' })).exit).toBe(0);
        const opened = await readFile(file, 'utf8');
        expect(opened).toContain('### Coverage handoff CH1 — resolved');
        expect(opened).toContain('### Coverage handoff CH2 — open');
        expect(opened).toContain('- blocking: none');

        const unknown = run(root, ...resolveArguments('origin-ticket', 'CH9'));
        expect(unknown.exit).toBe(1);
        expect(unknown.stderr).toContain('error:');
        expect(await readFile(file, 'utf8')).toBe(opened);

        const malformed = run(root, ...resolveArguments('origin-ticket', 'X1'));
        expect(malformed.exit).toBe(1);
        expect(malformed.stderr).toContain('error:');
        expect(await readFile(file, 'utf8')).toBe(opened);

        const missing = run(
            root,
            ...resolveArguments('origin-ticket', 'CH2', { outcome: undefined })
        );
        expect(missing.exit).toBe(1);
        expect(missing.stderr).toContain('error:');
        expect(await readFile(file, 'utf8')).toBe(opened);

        expect(run(root, ...resolveArguments('origin-ticket', 'CH2')).exit).toBe(0);
        const resolved = await readFile(file, 'utf8');
        expect(resolved).toContain('### Coverage handoff CH2 — resolved');

        const doubleResolution = run(root, ...resolveArguments('origin-ticket', 'CH2'));
        expect(doubleResolution.exit).toBe(1);
        expect(doubleResolution.stderr).toContain('error:');
        expect(await readFile(file, 'utf8')).toBe(resolved);
    });

    it('ignores a record or heading inside a fenced block', async () => {
        const fenced =
            '```markdown\n' +
            '## Coverage handoff\n' +
            '\n' +
            '### Coverage handoff CH1 — open\n' +
            '\n' +
            '- origin: fenced-ticket\n' +
            '- created: 2026-12-08T00:00:00.000Z\n' +
            '- tree: fenced-tree\n' +
            '- review: fenced-review\n' +
            '- subject: Fenced subject\n' +
            '- spec: fenced-spec\n' +
            '- case: fenced case\n' +
            '- claim: fenced claim\n' +
            '- ask: fenced ask\n' +
            '- blocking: none\n' +
            '- evidence: fenced evidence\n' +
            '```\n';
        const root = await makeFixture({
            'board/fenced-ticket.md': ticket('fenced-ticket', { body: `## Notes\n\n${fenced}` }),
        });
        const file = path.join(root, 'board', 'fenced-ticket.md');
        const initial = await readFile(file, 'utf8');

        const before = run(root, ...resolveArguments('fenced-ticket', 'CH1'));
        expect(before.exit).toBe(1);
        expect(before.stderr).toContain('error:');
        expect(await readFile(file, 'utf8')).toBe(initial);

        const opened = run(root, ...openArguments('fenced-ticket', { subject: 'Real subject' }));
        expect(opened.exit).toBe(0);
        const withRecord = await readFile(file, 'utf8');
        expect(countOf(withRecord, '### Coverage handoff CH1 — open')).toBe(2);
        expect(withRecord).toContain('## Coverage handoff');

        const resolved = run(root, ...resolveArguments('fenced-ticket', 'CH1'));
        expect(resolved.exit).toBe(0);
        const after = await readFile(file, 'utf8');
        expect(after).toContain('### Coverage handoff CH1 — resolved');
        expect(after).toContain(fenced);
        expect(countOf(after, '### Coverage handoff CH1 — open')).toBe(1);
    });

    it('leaves the origin ticket path unchanged and refuses a non-canonical ticket without relocating it', async () => {
        const archivedRecord =
            '## Coverage handoff\n\n' +
            '### Coverage handoff CH1 — open\n\n' +
            '- origin: archived-ticket\n' +
            '- created: 2026-12-08T00:00:00.000Z\n' +
            '- tree: old-tree\n' +
            '- review: old-review\n' +
            '- subject: Archived subject\n' +
            '- spec: old-spec\n' +
            '- case: old case\n' +
            '- claim: old claim\n' +
            '- ask: old ask\n' +
            '- blocking: none\n' +
            '- evidence: old evidence\n';
        const root = await makeFixture({
            'board/archived/archived-ticket.md': ticket('archived-ticket', {
                status: 'done',
                body: archivedRecord,
            }),
            'board/archived/plain-archived.md': ticket('plain-archived', { status: 'done' }),
            'board/done/done-ticket.md': ticket('done-ticket', { status: 'done' }),
        });
        const archivedFile = path.join(root, 'board', 'archived', 'archived-ticket.md');
        const archivedBefore = await readFile(archivedFile, 'utf8');

        const refusedResolve = run(root, ...resolveArguments('archived-ticket', 'CH1'));
        expect(refusedResolve.exit).toBe(1);
        expect(refusedResolve.stderr).toContain('error:');
        expect(await readFile(archivedFile, 'utf8')).toBe(archivedBefore);
        await expect(
            access(path.join(root, 'board', 'done', 'archived-ticket.md'))
        ).rejects.toThrow();

        const plainFile = path.join(root, 'board', 'archived', 'plain-archived.md');
        const plainBefore = await readFile(plainFile, 'utf8');
        const refusedOpen = run(root, ...openArguments('plain-archived'));
        expect(refusedOpen.exit).toBe(1);
        expect(refusedOpen.stderr).toContain('error:');
        expect(await readFile(plainFile, 'utf8')).toBe(plainBefore);
        await expect(
            access(path.join(root, 'board', 'done', 'plain-archived.md'))
        ).rejects.toThrow();

        const doneFile = path.join(root, 'board', 'done', 'done-ticket.md');
        expect(run(root, ...openArguments('done-ticket')).exit).toBe(0);
        await expect(access(doneFile)).resolves.toBeUndefined();
        await expect(access(path.join(root, 'board', 'done-ticket.md'))).rejects.toThrow();
        expect(run(root, ...resolveArguments('done-ticket', 'CH1')).exit).toBe(0);
        const doneWritten = await readFile(doneFile, 'utf8');
        expect(doneWritten).toContain('### Coverage handoff CH1 — resolved');
        await expect(access(doneFile)).resolves.toBeUndefined();
        await expect(access(path.join(root, 'board', 'done-ticket.md'))).rejects.toThrow();
    });
});
