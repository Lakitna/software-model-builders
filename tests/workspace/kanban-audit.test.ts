/**
The gate-record half of `kanban-query.mjs --audit`: a closing ticket's body must cite a
`tmp/gate/<id>/<gate>.exit.json` record which exists and whose `ticket` field names that ticket. An
absent own record is a finding only for an `owner-review` ticket, where admission happens; a `done/`
ticket's pruned record is history. `foreign ticket` still applies to either closing column. The audit
is read-only and the board is local state, so each case runs against a throwaway fixture root: a board
directory plus the `tmp/gate/` tree the body refers to.

The closing-column half of the audit has its own cases at the end: a ticket with no review section
must fail in `done` and `owner-review`, and a heading inside a fenced block is an example, not a
section. Every other fixture carries a real `## Dev lead review` heading, so the citation cases see
only the citation check.
*/
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { treePaths as gateTreePaths } from '../../scripts/gate.mjs';

const SCRIPT = fileURLToPath(
    new URL('../../.agents/skills/kanban-markdown/scripts/kanban-query.mjs', import.meta.url)
);

/**
Fixture roots are removed after each test; an object keeps the hook's writes out of module state.
*/
const fixture = { roots: [] as string[] };

async function makeFixture(files: Record<string, string>): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'kanban-audit-'));
    fixture.roots.push(root);
    for (const [relativePath, content] of Object.entries(files)) {
        const absolute = path.join(root, relativePath);
        await mkdir(path.dirname(absolute), { recursive: true });
        await writeFile(absolute, content);
    }
    return root;
}

const REVIEW_HEADING = '## Dev lead review — 2026-11-26T00:00:00.000Z';

/**
A ticket whose frontmatter parses and whose body carries the Reviewer's heading. `result` is appended
as a `## Result` section when a case needs a citation; `status` chooses the closing column; `review`
replaces the heading, and an empty string omits it, so a case can prove a close is refused.
*/
function ticket(id: string, result?: string, status = 'done', review = REVIEW_HEADING): string {
    const lines = [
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
        'order: "a00"',
        '---',
        '',
        `# ${id}`,
        '',
    ];
    if (review !== '') {
        lines.push(review, '', 'Verdict.', '');
    }
    if (result !== undefined) {
        lines.push('## Result — 2026-11-26T00:00:00.000Z', '', result, '');
    }
    return lines.join('\n');
}

/**
The digest `treePaths()` stores: sha256 of the file's bytes, truncated to the record's 12 characters.
*/
const digest = (content: string): string =>
    createHash('sha256').update(content).digest('hex').slice(0, 12);

/**
A gate record in the shape `scripts/gate.mjs` writes, with an optional per-path map. Omitting
`treePaths` is a record written before the field existed, which must stay history, not a finding.
*/
function record(ticketId: string, exit = 0, treePaths?: unknown): string {
    return `${JSON.stringify(
        {
            gate: 'verify',
            ticket: ticketId,
            exit,
            startedAt: '2026-11-26T00:00:00.000Z',
            finishedAt: '2026-11-26T00:01:00.000Z',
            head: '0000000',
            tree: 'fixture',
            ...(treePaths !== undefined && { treePaths }),
        },
        undefined,
        4
    )}\n`;
}

function runAudit(root: string): { exit: number | null; output: string } {
    const result = spawnSync(process.execPath, [SCRIPT, 'board', '--audit'], {
        cwd: root,
        encoding: 'utf8',
    });
    return {
        exit: result.status,
        output: result.stdout + result.stderr,
    };
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

describe('kanban-query --audit gate records', () => {
    it('passes when the Result cites its own existing record', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket'),
        });

        const { exit } = runAudit(root);

        expect(exit).toBe(0);
    });

    it('fails when the Result cites another board ticket, naming both ids', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/beta-ticket/verify.exit.json`.'
            ),
            'board/beta-ticket.md': ticket('beta-ticket'),
            'tmp/gate/beta-ticket/verify.exit.json': record('beta-ticket'),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('beta-ticket');
        expect(output).toContain('foreign ticket');
    });

    it("fails when an own-directory record's ticket field names another board id", async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.'
            ),
            'board/beta-ticket.md': ticket('beta-ticket'),
            'tmp/gate/alpha-ticket/verify.exit.json': record('beta-ticket'),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('names ticket beta-ticket');
        expect(output).toContain('foreign ticket');
    });

    it("fails with `missing` when an owner-review ticket's own record does not exist", async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.',
                'owner-review'
            ),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('missing');
        expect(output).toContain('tmp/gate/alpha-ticket/verify.exit.json');
    });

    it("passes when a done ticket's own record has been pruned", async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.'
            ),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(0);
        expect(output).not.toContain('missing');
    });

    it('ignores an elided citation and a probe directory', async () => {
        const elided = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', 'Gate: `tmp/gate/…/verify.exit.json`.'),
        });

        const elidedRun = runAudit(elided);

        expect(elidedRun.exit).toBe(0);
        expect(elidedRun.output).toContain('note:');

        const probe = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Probe: `tmp/gate/concurrency-probe-a/verify.exit.json`.'
            ),
        });

        expect(runAudit(probe).exit).toBe(0);
    });

    it('fails with `missing` when an owner-review own record parses but is not a record', async () => {
        for (const content of ['[]', '{}']) {
            const root = await makeFixture({
                'board/alpha-ticket.md': ticket(
                    'alpha-ticket',
                    'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.',
                    'owner-review'
                ),
                'tmp/gate/alpha-ticket/verify.exit.json': content,
            });

            const { exit, output } = runAudit(root);

            expect(exit).toBe(1);
            expect(output).toContain('missing');
            expect(output).not.toContain('foreign ticket');
        }
    });

    it('fails when a non-zero own record is not discussed, and passes when it is', async () => {
        const undiscussed = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket', 1),
        });

        const red = runAudit(undiscussed);

        expect(red.exit).toBe(1);
        expect(red.output).toContain('exit 1 not discussed');

        const discussed = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json` (exit: 1, see the caveat).'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket', 1),
        });

        expect(runAudit(discussed).exit).toBe(0);
    });

    it('passes when the cited record treePaths map matches the checkout', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket', 0, {
                'source.txt': digest('alpha'),
            }),
            'source.txt': 'alpha',
        });

        expect(runAudit(root).exit).toBe(0);
    });

    // The gate's writer and the audit's reader each implement the 12-character digest on opposite
    // sides of a process boundary, so only a case that feeds one into the other can notice a width or
    // algorithm disagreement. The fixture is a real git repository because `treePaths()` reads
    // `git ls-files`; only `source.txt` is tracked, so the board and record files stay out of the map.
    it('accepts a record whose treePaths the gate itself produced', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.'
            ),
            'source.txt': 'alpha',
        });
        execFileSync('git', ['init', '--quiet'], { cwd: root });
        execFileSync('git', ['add', 'source.txt'], { cwd: root });
        execFileSync(
            'git',
            [
                '-c',
                'user.name=fixture',
                '-c',
                'user.email=fixture@example.com',
                'commit',
                '--quiet',
                '-m',
                'init',
            ],
            { cwd: root }
        );

        const previous = process.cwd();
        let paths: unknown;
        try {
            process.chdir(root);
            paths = gateTreePaths();
        } finally {
            process.chdir(previous);
        }

        const recordDirectory = path.join(root, 'tmp/gate/alpha-ticket');
        await mkdir(recordDirectory, { recursive: true });
        await writeFile(
            path.join(recordDirectory, 'verify.exit.json'),
            record('alpha-ticket', 0, paths)
        );

        expect(runAudit(root).exit).toBe(0);
    });

    it('fails when a tracked path drifted after the gate, naming the path and re-run', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket', 0, {
                'source.txt': digest('before'),
            }),
            'source.txt': 'after',
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('source.txt');
        expect(output).toContain('re-run the gate');
    });

    it('fails when a path named in treePaths is missing from the checkout', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket', 0, {
                'gone.txt': digest('alpha'),
            }),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('gone.txt');
    });

    it('passes a matching map while an untracked file sits beside it', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket', 0, {
                'source.txt': digest('alpha'),
            }),
            'source.txt': 'alpha',
            'icons/pixel.bin': 'untracked churn',
        });

        expect(runAudit(root).exit).toBe(0);
    });

    it('passes a record without treePaths, because an older record is history', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket'),
            'source.txt': 'anything',
        });

        expect(runAudit(root).exit).toBe(0);
    });

    it('fails a done ticket whose body has no review section, naming the ticket', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', undefined, 'done', ''),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('no review section');
    });

    it('fails an owner-review ticket whose body has no review section, naming the ticket', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', undefined, 'owner-review', ''),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('no review section');
    });

    it('fails when the only review heading sits inside a fenced block', async () => {
        const fenced = ['```md', REVIEW_HEADING, '', 'Verdict.', '```'].join('\n');
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', undefined, 'done', fenced),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('no review section');
    });
});

/**
A merged member is retired with `## Superseded` rather than a review verdict, so the audit must accept
that close while still refusing a `done` ticket with no close section at all. RISK-22.
*/
describe('kanban-query --audit accepts a Superseded close (RISK-22)', () => {
    it('accepts a done ticket with a Superseded heading', async () => {
        // RISK-22: `## Superseded` is the merge-retirement close, `done` only.
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                undefined,
                'done',
                '## Superseded — 2026-12-05T00:00:00.000Z'
            ),
        });

        const { exit } = runAudit(root);

        expect(exit).toBe(0);
    });

    it('still refuses a done ticket with no review section at all', async () => {
        // RISK-22: accepting Superseded must not weaken the rule for a bare close.
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', undefined, 'done', ''),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('no review section');
    });
});
