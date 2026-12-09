/**
`tools/gate/src/scaffold-result.ts`: the scaffold that writes a ticket Result's mechanical half from
its gate records. The renderer and the test-log reader are exported so every field can be pinned
without spawning a gate.

A green record must quote its `exit`, `tree`, `duration` and record path; a red record must quote its
non-zero exit rather than be turned green; a missing record must be named as a gap. The test totals
come from `test.log`, because the record carries none. RISK-tool-gate-12.
*/
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { findMissingRecords, parseTestTotals, renderScaffold } from '../../src/scaffold-result';

const SCRIPT = fileURLToPath(new URL('../../dist/scaffold-result.js', import.meta.url));

const TICKET = 'scaffold-the-ticket-56984423aa';
const STAMP = '2026-12-05T00:00:00.000Z';

const greenVerify = { gate: 'verify', exit: 0, tree: 'aaaa1111bbbb', duration: '51s' };
const greenTest = { gate: 'test', exit: 0, tree: 'cccc2222dddd', duration: '1m 2s' };

describe('renderScaffold (RISK-tool-gate-12)', () => {
    it('quotes a green record exit, tree, duration, path and test totals', () => {
        const result = renderScaffold({
            ticket: TICKET,
            stamp: STAMP,
            records: [greenVerify, greenTest],
            testTotals: { passed: 12, failed: 0 },
            changed: ' M tools/gate/src/scaffold-result.ts\n',
        });

        expect(result).toContain(`## Result — ${STAMP}`);
        expect(result).toContain('exit `0`');
        expect(result).toContain('tree `aaaa1111bbbb`');
        expect(result).toContain('duration `51s`');
        expect(result).toContain(`tmp/gate/${TICKET}/verify.exit.json`);
        expect(result).toContain('passed `12`, failed `0`');
        expect(result).toContain(' M tools/gate/src/scaffold-result.ts');
    });

    it('quotes a red record non-zero exit instead of turning it green', () => {
        const result = renderScaffold({
            ticket: TICKET,
            stamp: STAMP,
            records: [
                { ...greenVerify, exit: 1 },
                { ...greenTest, exit: 1 },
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

describe('parseTestTotals (RISK-tool-gate-12)', () => {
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

describe('findMissingRecords (RISK-tool-gate-12)', () => {
    it('names each missing gate with its record path', async () => {
        const directory = await mkdtemp(path.join(tmpdir(), 'scaffold-result-'));
        try {
            expect(findMissingRecords('ticket-1', directory)).toStrictEqual([
                { gate: 'verify', recordPath: 'tmp/gate/ticket-1/verify.exit.json' },
                { gate: 'test', recordPath: 'tmp/gate/ticket-1/test.exit.json' },
            ]);
        } finally {
            await rm(directory, { recursive: true, force: true });
        }
    });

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
});
