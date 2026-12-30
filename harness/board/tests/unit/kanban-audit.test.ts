/**
The gate-record half of `pnpm board audit`: a closing ticket's body must cite a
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

import { treeReport as gateTreeReport } from '@repo/harness-workspace-state';

const SCRIPT = fileURLToPath(new URL('../../../../harness/dist/cli.js', import.meta.url));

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
A ticket carrying a `## Manual checklist` section for the `--lint-checklist` report. `checklist` is
the section body; `status` moves the ticket out of the authored columns when a case proves the
report's scope.
*/
function checklistTicket(id: string, checklist: string, status = 'todo'): string {
    return [
        '---',
        `id: "${id}"`,
        `status: "${status}"`,
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-12-05T00:00:00.000Z"',
        'modified: "2026-12-05T00:00:00.000Z"',
        'completedAt: null',
        'labels: []',
        'order: "a00"',
        '---',
        '',
        `# ${id}`,
        '',
        '## Manual checklist',
        '',
        checklist,
        '',
    ].join('\n');
}

/**
A ticket whose frontmatter parses and whose body carries the Reviewer's heading. `result` is appended
as a `## Result` section when a case needs a citation; `status` chooses the closing column; `review`
replaces the heading, and an empty string omits it, so a case can prove a close is refused.
*/
function ticket(
    id: string,
    result?: string,
    status = 'done',
    review = REVIEW_HEADING,
    labels: readonly string[] = []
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
        'completedAt: null',
        `labels: ${JSON.stringify(labels)}`,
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
A gate record in the shape `harness/gate/src/gate.ts` writes, with an optional per-path map. Omitting
`treePaths` is a record written before the field existed, which must stay history, not a finding; the
same is true of `untracked`.
*/
function record(ticketId: string, exit = 0, treePaths?: unknown, untracked?: unknown): string {
    const payload: Record<string, unknown> = {
        gate: 'verify',
        ticket: ticketId,
        exit,
        startedAt: '2026-11-26T00:00:00.000Z',
        finishedAt: '2026-11-26T00:01:00.000Z',
        head: '0000000',
        tree: 'fixture',
    };
    if (treePaths !== undefined) {
        payload.treePaths = treePaths;
    }
    if (untracked !== undefined) {
        payload.untracked = untracked;
    }
    return `${JSON.stringify(payload, undefined, 4)}\n`;
}

function runAudit(
    root: string,
    arguments_: string[] = []
): { exit: number | null; output: string } {
    const result = spawnSync(process.execPath, [SCRIPT, 'audit', '--dir', 'board', ...arguments_], {
        cwd: root,
        encoding: 'utf8',
    });
    return {
        exit: result.status,
        output: result.stdout + result.stderr,
    };
}

function runLint(root: string, arguments_: string[] = []): { exit: number | null; output: string } {
    const result = spawnSync(
        process.execPath,
        [SCRIPT, 'lint-checklist', '--dir', 'board', ...arguments_],
        {
            cwd: root,
            encoding: 'utf8',
        }
    );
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

describe('pnpm board audit gate records', () => {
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
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.',
                'owner-review'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket', 0, {
                'source.txt': digest('alpha'),
            }),
            'source.txt': 'alpha',
        });

        expect(runAudit(root).exit).toBe(0);
    });

    it('fails when a tracked path drifted after the gate, naming the path and re-run', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.',
                'owner-review'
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
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.',
                'owner-review'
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
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.',
                'owner-review'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket', 0, {
                'source.txt': digest('alpha'),
            }),
            'source.txt': 'alpha',
            'icons/pixel.bin': 'untracked churn',
        });

        expect(runAudit(root).exit).toBe(0);
    });

    // RISK-10: the untracked map is what lets the audit see a deliverable added after the gate,
    // which `treePaths` (tracked only) cannot. The record is built from the gate's own producer,
    // then the file it would have named appears, so only the audit's live report can notice it.
    it('fails when the untracked map drifted after the gate, naming the path', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.',
                'owner-review'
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

        const report = gateTreeReport(root);

        const recordDirectory = path.join(root, 'tmp/gate/alpha-ticket');
        await mkdir(recordDirectory, { recursive: true });
        await writeFile(
            path.join(recordDirectory, 'verify.exit.json'),
            record('alpha-ticket', 0, report.treePaths, report.untracked)
        );
        await writeFile(path.join(root, 'extra.txt'), 'drift\n');

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('extra.txt');
        expect(output).toContain('re-run the gate');
    });

    // RISK-10: a record written before the `untracked` field is history, so the audit reads the
    // live report only when the record carries the map; reading it unconditionally would refuse an
    // old record in a checkout that need not be a git repository.
    it('passes a record without untracked, because an older record is history', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.',
                'owner-review'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket', 0, {
                'source.txt': digest('alpha'),
            }),
            'source.txt': 'alpha',
        });

        expect(runAudit(root).exit).toBe(0);
    });

    it('passes a record without treePaths, because an older record is history', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/alpha-ticket/verify.exit.json`.',
                'owner-review'
            ),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket'),
            'source.txt': 'anything',
        });

        expect(runAudit(root).exit).toBe(0);
    });

    // RISK-harness-board-47: the tree drift comparison is admission-time (`owner-review` only), so a
    // done ticket's record is history and a post-close write or commit does not stale it.
    it('passes a done ticket whose cited record drifted after close', async () => {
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

        expect(exit).toBe(0);
        expect(output).not.toContain('re-run the gate');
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

    it("skips a done Wontfix ticket's cited gate records", async () => {
        // RISK-harness-board-46: an abandoned `## Wontfix` ticket is skipped entirely, so its
        // foreign and drifted citations never fail the audit.
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/beta-ticket/verify.exit.json` and `tmp/gate/alpha-ticket/verify.exit.json`.',
                'done',
                '## Wontfix — 2026-12-06T00:00:00.000Z'
            ),
            'board/beta-ticket.md': ticket('beta-ticket'),
            'tmp/gate/beta-ticket/verify.exit.json': record('beta-ticket'),
            'tmp/gate/alpha-ticket/verify.exit.json': record('alpha-ticket', 0, {
                'source.txt': digest('before'),
            }),
            'source.txt': 'after',
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(0);
        expect(output).not.toContain('foreign ticket');
        expect(output).not.toContain('re-run the gate');
    });

    it('still refuses an owner-review ticket carrying only a Wontfix heading', async () => {
        // RISK-harness-board-46: the Wontfix close is `done`-only, so it does not abandon owner-review.
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                undefined,
                'owner-review',
                '## Wontfix — 2026-12-06T00:00:00.000Z'
            ),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('no review section');
    });

    it('does not treat a fenced Wontfix heading as abandoned', async () => {
        // RISK-harness-board-46: a fenced heading is an example, not a close, so no review section stands.
        const fenced = ['```md', '## Wontfix — 2026-12-06T00:00:00.000Z', '```'].join('\n');
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket('alpha-ticket', undefined, 'done', fenced),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('no review section');
    });

    it('still audits a done ticket carrying only the wontfix label', async () => {
        // RISK-harness-board-50: the unfenced `## Wontfix` heading is the abandon record, not the label,
        // so a label-only done ticket with no review section and a foreign citation still fails.
        const root = await makeFixture({
            'board/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/beta-ticket/verify.exit.json`.',
                'done',
                '',
                ['wontfix']
            ),
            'board/beta-ticket.md': ticket('beta-ticket'),
            'tmp/gate/beta-ticket/verify.exit.json': record('beta-ticket'),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('no review section');
        expect(output).toContain('foreign ticket');
    });
});

/**
`done/` is where a done ticket lives; `archived/` is history. With `--include-archive` the audit
names a `done` ticket carrying a recognized close — `## Dev lead review` or `## Superseded` —
stranded in `archived/`, but a close from before the review-heading rule with none of them is the
documented exception and stays silent. An abandoned `## Wontfix` close is skipped in every scope.
The default audit keeps `archived/` out, exactly as the listing does.
*/
describe('pnpm board audit archived done tickets (RISK-harness-board-07)', () => {
    it('flags a reviewed done ticket in archived/ with its expected done/ path', async () => {
        const root = await makeFixture({
            'board/archived/alpha-ticket.md': ticket('alpha-ticket'),
        });

        const { exit, output } = runAudit(root, ['--include-archive']);

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('done/alpha-ticket.md');
    });

    it('does not flag an archived done ticket carrying a Wontfix close', async () => {
        // RISK-harness-board-46: an abandoned `## Wontfix` ticket is skipped in every audit scope.
        const root = await makeFixture({
            'board/archived/alpha-ticket.md': ticket(
                'alpha-ticket',
                undefined,
                'done',
                '## Wontfix — 2026-12-06T00:00:00.000Z'
            ),
        });

        const { exit, output } = runAudit(root, ['--include-archive']);

        expect(exit).toBe(0);
        expect(output).not.toContain('done/alpha-ticket.md');
    });

    it('skips an archived Wontfix ticket carrying a foreign citation', async () => {
        // RISK-harness-board-46: the archived skip also drops a foreign gate-record citation.
        const root = await makeFixture({
            'board/archived/alpha-ticket.md': ticket(
                'alpha-ticket',
                'Gate: `tmp/gate/beta-ticket/verify.exit.json`.',
                'done',
                '## Wontfix — 2026-12-06T00:00:00.000Z'
            ),
            'board/beta-ticket.md': ticket('beta-ticket'),
            'tmp/gate/beta-ticket/verify.exit.json': record('beta-ticket'),
        });

        const { exit, output } = runAudit(root, ['--include-archive']);

        expect(exit).toBe(0);
        expect(output).not.toContain('foreign ticket');
        expect(output).not.toContain('done/alpha-ticket.md');
    });

    it('flags an archived done ticket carrying a Superseded close', async () => {
        // RISK-harness-board-36: a merge retirement is a recognized close, so the ticket is stranded, not exempt.
        const root = await makeFixture({
            'board/archived/alpha-ticket.md': ticket(
                'alpha-ticket',
                undefined,
                'done',
                '## Superseded — 2026-12-06T00:00:00.000Z'
            ),
        });

        const { exit, output } = runAudit(root, ['--include-archive']);

        expect(exit).toBe(1);
        expect(output).toContain('done/alpha-ticket.md');
    });

    it('does not flag the pre-rule archived exception', async () => {
        const root = await makeFixture({
            'board/archived/alpha-ticket.md': ticket('alpha-ticket', undefined, 'done', ''),
        });

        const { exit, output } = runAudit(root, ['--include-archive']);

        expect(exit).toBe(0);
        expect(output).not.toContain('done/alpha-ticket.md');
    });

    it('keeps archived/ out of the default audit', async () => {
        const root = await makeFixture({
            'board/archived/alpha-ticket.md': ticket('alpha-ticket'),
            'board/beta-ticket.md': ticket('beta-ticket'),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(0);
        expect(output).not.toContain('done/alpha-ticket.md');
    });
});

/**
A merged member is retired with `## Superseded` rather than a review verdict, so the audit must accept
that close while still refusing a `done` ticket with no close section at all. RISK-harness-board-31.
*/
describe('pnpm board audit accepts a Superseded close (RISK-harness-board-31)', () => {
    it('accepts a done ticket with a Superseded heading', async () => {
        // RISK-harness-board-31: `## Superseded` is the merge-retirement close, `done` only.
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
});

/**
`--lint-checklist` is the mechanical half of the reviewer's step 10: an item must name a proving
test (a backticked artifact) or be a `subjective` claim carrying its artifact and a falsifier. The
`subjective` tag and falsifier are read with backticked spans removed, so a marker inside an artifact
does not count. It lints only the authored columns, never fails an explicit empty checklist, and
refuses the same combining flags as the other own-report reports. The cases cite RISK-27.
*/
/**
The live-board bypass check: a `to-plan` or `todo` ticket carrying `dep-review` without
`dep-signoff` fails the audit naming the ticket; both labels or neither is clean, and a done ticket
is not checked. RISK-harness-board-52.
*/
describe('pnpm board audit dependency sign-off bypass (RISK-harness-board-52)', () => {
    it('fails a to-plan ticket carrying dep-review without dep-signoff, naming the ticket (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/unsigned-dep.md': ticket('unsigned-dep', undefined, 'to-plan', '', [
                'dep-review',
            ]),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('unsigned-dep');
        expect(output).toContain('dep-signoff');
    });

    it('fails a todo ticket carrying dep-review without dep-signoff, naming the ticket (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/unsigned-dep.md': ticket('unsigned-dep', undefined, 'todo', '', ['dep-review']),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(1);
        expect(output).toContain('unsigned-dep');
        expect(output).toContain('dep-signoff');
    });

    it('passes a to-plan ticket carrying both dep-review and dep-signoff (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/signed-dep.md': ticket('signed-dep', undefined, 'to-plan', '', [
                'dep-review',
                'dep-signoff',
            ]),
        });

        expect(runAudit(root).exit).toBe(0);
    });

    it('passes a to-plan ticket carrying neither dependency label (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/plain-quest.md': ticket('plain-quest', undefined, 'to-plan', '', ['size:m']),
        });

        expect(runAudit(root).exit).toBe(0);
    });

    it('does not check a done ticket carrying dep-review without dep-signoff (RISK-harness-board-52)', async () => {
        const root = await makeFixture({
            'board/done-dep.md': ticket('done-dep', undefined, 'done', REVIEW_HEADING, [
                'dep-review',
            ]),
        });

        const { exit, output } = runAudit(root);

        expect(exit).toBe(0);
        expect(output).not.toContain('done-dep');
    });
});

describe('pnpm board lint-checklist (RISK-27)', () => {
    it('passes an item that names a proving test with a backticked artifact (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- A bare item fails the lint (`tests/workspace/kanban-audit.test.ts`).'
            ),
        });

        const { exit, output } = runLint(root);

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('fails a bare item with no artifact or subjective tag, naming the ticket and item (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket('alpha-ticket', '- It works.'),
        });

        const { exit, output } = runLint(root);

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('It works.');
    });

    it('fails a subjective item with no backticked artifact (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- Looks right — subjective; what wrong looks like is a muddy fill.'
            ),
        });

        const { exit, output } = runLint(root);

        expect(exit).toBe(1);
        expect(output).toContain('alpha-ticket');
        expect(output).toContain('artifact');
    });

    it('fails a backticked subjective item with no artifact but a falsifier (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- `subjective`; wrong looks like a shifted canvas.'
            ),
        });

        const { exit, output } = runLint(root);

        expect(exit).toBe(1);
        expect(output).toContain('artifact');
    });

    it('passes a subjective item with an artifact and a falsifier (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- `baseline-screenshot.png` looks right — subjective; wrong looks like a shifted canvas.'
            ),
        });

        const { exit } = runLint(root);

        expect(exit).toBe(0);
    });

    it('fails a subjective item with an artifact but no falsifier (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- `baseline-screenshot.png` looks right — subjective.'
            ),
        });

        const { exit, output } = runLint(root);

        expect(exit).toBe(1);
        expect(output).toContain('falsifier');
    });

    it('fails a backticked subjective item with no falsifier (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- `baseline-screenshot.png` looks right — `subjective`.'
            ),
        });

        const { exit, output } = runLint(root);

        expect(exit).toBe(1);
        expect(output).toContain('falsifier');
    });

    it('passes a backticked subjective item with an artifact and a falsifier (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- `baseline-screenshot.png` looks right — `subjective`; wrong looks like a shifted canvas.'
            ),
        });

        const { exit } = runLint(root);

        expect(exit).toBe(0);
    });

    it('passes an explicit empty checklist, blank or `none` (RISK-27)', async () => {
        for (const checklist of [
            '',
            'none',
            '- none — documentation only; the reviewer reads it.',
        ]) {
            const root = await makeFixture({
                'board/alpha-ticket.md': checklistTicket('alpha-ticket', checklist),
            });

            expect(runLint(root).exit).toBe(0);
        }
    });

    it('ignores a done/ or to-analyze ticket (RISK-27)', async () => {
        const root = await makeFixture({
            'board/done/closed-ticket.md': checklistTicket('closed-ticket', '- It works.', 'done'),
            'board/analyze-ticket.md': checklistTicket(
                'analyze-ticket',
                '- It works.',
                'to-analyze'
            ),
        });

        const { exit, output } = runLint(root);

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('lints a to-plan ticket (RISK-27)', async () => {
        const failing = await makeFixture({
            'board/planned-ticket.md': checklistTicket('planned-ticket', '- It works.', 'to-plan'),
        });
        const red = runLint(failing);

        expect(red.exit).toBe(1);
        expect(red.output).toContain('planned-ticket');
        expect(red.output).toContain('It works.');

        const passing = await makeFixture({
            'board/planned-ticket.md': checklistTicket(
                'planned-ticket',
                '- A bare item fails the lint (`tests/workspace/kanban-audit.test.ts`).',
                'to-plan'
            ),
        });

        expect(runLint(passing).exit).toBe(0);
    });

    it('ignores a done/ ticket whose stale status is review (RISK-27)', async () => {
        const root = await makeFixture({
            'board/done/closed-ticket.md': checklistTicket(
                'closed-ticket',
                '- It works.',
                'review'
            ),
        });

        const { exit, output } = runLint(root);

        expect(exit).toBe(0);
        expect(output).toContain('Clean');
    });

    it('fails an item whose falsifier marker sits inside a backticked artifact (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- `wrong-style.png` looks right — subjective.'
            ),
        });

        const { exit, output } = runLint(root);

        expect(exit).toBe(1);
        expect(output).toContain('falsifier');
    });

    it('passes an item whose subjective tag sits inside a backticked artifact (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- `subjective-panel.png` renders correctly.'
            ),
        });

        const { exit } = runLint(root);

        expect(exit).toBe(0);
    });

    it('does not join a paragraph after a blank line into the last item (RISK-27)', async () => {
        const root = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- It works.\n\nSee `tests/foo.test.ts` for coverage.'
            ),
        });

        const { exit, output } = runLint(root);

        expect(exit).toBe(1);
        expect(output).toContain('It works.');
    });

    it('exits 1 on a --json finding and 0 with [] when clean (RISK-27)', async () => {
        const failing = await makeFixture({
            'board/alpha-ticket.md': checklistTicket('alpha-ticket', '- It works.'),
        });
        const failingRun = runLint(failing, ['--json']);

        expect(failingRun.exit).toBe(1);
        expect(JSON.parse(failingRun.output)).toEqual([
            expect.objectContaining({ id: 'alpha-ticket', item: 'It works.' }),
        ]);

        const clean = await makeFixture({
            'board/alpha-ticket.md': checklistTicket(
                'alpha-ticket',
                '- A bare item fails the lint (`tests/workspace/kanban-audit.test.ts`).'
            ),
        });
        const cleanRun = runLint(clean, ['--json']);

        expect(cleanRun.exit).toBe(0);
        expect(JSON.parse(cleanRun.output)).toEqual([]);
    });
});
