/**
`harness/gate/src/scaffold-result.ts`: the scaffold that writes a ticket Result's mechanical half from
its gate records. The renderer and the test-log reader are exported so every field can be pinned
without spawning a gate.

A green record must quote its `exit`, `tree`, `duration` and record path; a red record must quote its
non-zero exit rather than be turned green; a missing record must be named as a gap. The test totals
come from `test.log`, because the record carries none. RISK-harness-gate-05.
*/
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { parseTestTotals, renderScaffold } from '../../src/scaffold-result';

const SCRIPT = fileURLToPath(new URL('../../../dist/scaffold-result.js', import.meta.url));

const TICKET = 'scaffold-the-ticket-56984423aa';
const STAMP = '2026-12-05T00:00:00.000Z';

const greenVerify = { gate: 'verify', exit: 0, tree: 'aaaa1111bbbb', duration: '51s' };
const greenTest = { gate: 'test', exit: 0, tree: 'cccc2222dddd', duration: '1m 2s' };

describe('renderScaffold (RISK-harness-gate-05)', () => {
    it('quotes a green record exit, tree, duration, path and test totals', () => {
        const result = renderScaffold({
            ticket: TICKET,
            stamp: STAMP,
            records: [greenVerify, greenTest],
            testTotals: { passed: 12, failed: 0 },
            changed: ' M harness/gate/src/scaffold-result.ts\n',
        });

        expect(result).toContain(`## Result — ${STAMP}`);
        expect(result).toContain('exit `0`');
        expect(result).toContain('tree `aaaa1111bbbb`');
        expect(result).toContain('duration `51s`');
        expect(result).toContain(`tmp/gate/${TICKET}/verify.exit.json`);
        expect(result).toContain('passed `12`, failed `0`');
        expect(result).toContain(' M harness/gate/src/scaffold-result.ts');
    });

    it('quotes a red record non-zero exit instead of turning it green', () => {
        const result = renderScaffold({
            ticket: TICKET,
            stamp: STAMP,
            records: [
                Object.assign(structuredClone(greenVerify), { exit: 1 }),
                Object.assign(structuredClone(greenTest), { exit: 1 }),
            ],
            testTotals: { passed: 0, failed: 3 },
            changed: undefined,
        });

        expect(result).toContain('exit `1`');
        expect(result).not.toContain('exit `0`');
        expect(result).toContain('failed `3`');
    });

    it('leaves the manual checklist and recorded sections empty for the Developer', () => {
        const result = renderScaffold({
            ticket: TICKET,
            stamp: STAMP,
            records: [greenVerify, greenTest],
            testTotals: { passed: 1, failed: 0 },
            changed: '',
        });

        expect(result).toContain('### Manual checklist\n\n### Recorded');
        expect(result).toContain('### Recorded\n\n### Noticed, not done');
        expect(result).toContain('_No changed files among the supplied paths._');
    });
});

describe('scoped test record rendering (RISK-harness-gate-22)', () => {
    const scopedTest = {
        gate: 'test',
        exit: 0,
        head: 'abc123',
        tree: 'cccc2222dddd',
        duration: '1m 2s',
        scope: {
            kind: 'changed' as const,
            changed: ['apps/x/src/a.ts'],
            members: [{ directory: 'apps/x', hasDependents: true }],
            suites: ['test:site' as const],
            reason: 'changed scope: 1 member, 1 root suite',
        },
    };

    it('quotes a scoped record scope and the full baseline it descends from', () => {
        const result = renderScaffold({
            ticket: TICKET,
            stamp: STAMP,
            records: [greenVerify, scopedTest],
            testTotals: { passed: 1, failed: 0 },
            changed: '',
            baseline: {
                ticket: 'baseline-ticket',
                record: { gate: 'test', exit: 0, head: 'abc123', tree: 'base', duration: '1m 0s' },
            },
        });

        expect(result).toContain('scope `changed`');
        expect(result).toContain('changed paths: apps/x/src/a.ts');
        expect(result).toContain('members: apps/x (with dependents)');
        expect(result).toContain('suites: test:site');
        expect(result).toContain('baseline `abc123`');
        expect(result).toContain('tmp/gate/baseline-ticket/test.exit.json');
    });

    it('renders a scoped record with no baseline as none', () => {
        const result = renderScaffold({
            ticket: TICKET,
            stamp: STAMP,
            records: [greenVerify, scopedTest],
            testTotals: { passed: 1, failed: 0 },
            changed: '',
        });

        expect(result).toContain('baseline `none`');
    });

    it('renders a record with no scope as full', () => {
        const result = renderScaffold({
            ticket: TICKET,
            stamp: STAMP,
            records: [greenVerify, greenTest],
            testTotals: { passed: 1, failed: 0 },
            changed: '',
        });

        expect(result).toContain('scope `full`');
        expect(result).not.toContain('baseline `none`');
    });
});

describe('parseTestTotals (RISK-harness-gate-05)', () => {
    it('sums every suite summary line and ignores the Test Files count', () => {
        const log = [
            ' Test Files  11 passed (11)',
            '      Tests  142 passed (142)',
            '  142 passed (44.5s)',
            '  1 failed',
        ].join('\n');

        expect(parseTestTotals(log)).toStrictEqual({ passed: 284, failed: 1 });
    });

    it('returns undefined when no summary line can be read', () => {
        expect(parseTestTotals('no runner ran here\n')).toBeUndefined();
    });
});

describe('findMissingRecords (RISK-harness-gate-05)', () => {
    it('prints both MISSING lines and exits 1 for a ticket with no records', async () => {
        const cwd = await mkdtemp(path.join(tmpdir(), 'scaffold-result-cli-'));
        try {
            const result = spawnSync(process.execPath, [SCRIPT, 'ticket-with-no-records'], {
                cwd,
                encoding: 'utf8',
            });

            expect(result.status).toBe(1);
            expect(result.stdout).toContain(
                'MISSING verify: tmp/gate/ticket-with-no-records/verify.exit.json'
            );
            expect(result.stdout).toContain(
                'MISSING test: tmp/gate/ticket-with-no-records/test.exit.json'
            );
        } finally {
            await rm(cwd, { recursive: true, force: true });
        }
    });

    it('renders the present record and names the missing one', async () => {
        const cwd = await mkdtemp(path.join(tmpdir(), 'scaffold-result-cli-'));
        try {
            const recordDirectory = path.join(cwd, 'tmp', 'gate', 'docs-only');
            await mkdir(recordDirectory, { recursive: true });
            await writeFile(
                path.join(recordDirectory, 'verify.exit.json'),
                JSON.stringify({
                    gate: 'verify',
                    exit: 0,
                    tree: 'aaaa1111bbbb',
                    duration: '51s',
                })
            );

            const result = spawnSync(process.execPath, [SCRIPT, 'docs-only'], {
                cwd,
                encoding: 'utf8',
            });

            expect(result.status).toBe(1);
            expect(result.stdout).toContain('MISSING test: tmp/gate/docs-only/test.exit.json');
            expect(result.stdout).not.toContain('MISSING verify:');
            expect(result.stdout).toContain('verify — exit `0`');
        } finally {
            await rm(cwd, { recursive: true, force: true });
        }
    });

    it('finds a sibling full test record for the scoped head and quotes it', async () => {
        const cwd = await mkdtemp(path.join(tmpdir(), 'scaffold-result-baseline-'));
        try {
            const scopedDirectory = path.join(cwd, 'tmp', 'gate', 'scoped-ticket');
            const baselineDirectory = path.join(cwd, 'tmp', 'gate', 'baseline-ticket');
            await mkdir(scopedDirectory, { recursive: true });
            await mkdir(baselineDirectory, { recursive: true });
            const head = 'abc123';
            await writeFile(
                path.join(scopedDirectory, 'verify.exit.json'),
                JSON.stringify({ gate: 'verify', exit: 0, tree: 'aaaa1111bbbb', duration: '51s' })
            );
            await writeFile(
                path.join(scopedDirectory, 'test.exit.json'),
                JSON.stringify({
                    gate: 'test',
                    ticket: 'scoped-ticket',
                    exit: 0,
                    head,
                    tree: 'cccc2222dddd',
                    duration: '1m 2s',
                    treePaths: {},
                    untracked: {},
                    scope: {
                        kind: 'changed',
                        changed: ['apps/x/src/a.ts'],
                        members: [{ directory: 'apps/x', hasDependents: false }],
                        suites: [],
                        reason: 'changed scope: 1 member, 0 root suites',
                    },
                })
            );
            await writeFile(
                path.join(baselineDirectory, 'test.exit.json'),
                JSON.stringify({
                    gate: 'test',
                    ticket: 'baseline-ticket',
                    exit: 0,
                    head,
                    tree: 'base',
                    duration: '1m 0s',
                    treePaths: {},
                    untracked: {},
                })
            );

            const result = spawnSync(process.execPath, [SCRIPT, 'scoped-ticket'], {
                cwd,
                encoding: 'utf8',
            });

            expect(result.status).toBe(0);
            expect(result.stdout).toContain('baseline `abc123`');
            expect(result.stdout).toContain('tmp/gate/baseline-ticket/test.exit.json');
            expect(result.stdout).toContain('members: apps/x');
        } finally {
            await rm(cwd, { recursive: true, force: true });
        }
    });

    it('renders a null-scope test record as malformed rather than throwing', async () => {
        const cwd = await mkdtemp(path.join(tmpdir(), 'scaffold-result-null-scope-'));
        try {
            const recordDirectory = path.join(cwd, 'tmp', 'gate', 'null-scope-ticket');
            await mkdir(recordDirectory, { recursive: true });
            await writeFile(
                path.join(recordDirectory, 'verify.exit.json'),
                JSON.stringify({ gate: 'verify', exit: 0, tree: 'aaaa1111bbbb', duration: '51s' })
            );
            const nullScope: unknown = JSON.parse('null');
            await writeFile(
                path.join(recordDirectory, 'test.exit.json'),
                JSON.stringify({
                    gate: 'test',
                    ticket: 'null-scope-ticket',
                    exit: 0,
                    tree: 'cccc2222dddd',
                    duration: '1m 2s',
                    scope: nullScope,
                })
            );

            const result = spawnSync(process.execPath, [SCRIPT, 'null-scope-ticket'], {
                cwd,
                encoding: 'utf8',
            });

            expect(result.status).toBe(0);
            expect(result.stdout).toContain('scope `malformed`');
        } finally {
            await rm(cwd, { recursive: true, force: true });
        }
    });
});
