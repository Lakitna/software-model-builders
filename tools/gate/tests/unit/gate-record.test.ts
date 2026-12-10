/**
The gate record's shape (`tools/gate/src/gate-record.ts`): the writer builds it from one
`treeReport()`, so the tracked and untracked maps are stored together beside the coarse tree, and the
strict reader tolerates a record written before `untracked` existed.

`initialGateRecord` is pure, so these cases pin the fields without spawning a gate; a temporary
record file proves the strict reader accepts what the writer stores.
*/
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { gateRecordFile, initialGateRecord, readGateRecord } from '../../src/gate-record';

const fixture = { directories: [] as string[] };

const temporaryDirectory = async (): Promise<string> => {
    const directory = await mkdtemp(path.join(tmpdir(), 'gate-record-'));
    fixture.directories.push(directory);
    return directory;
};

afterEach(async () => {
    for (const directory of fixture.directories.splice(0)) {
        await rm(directory, { recursive: true, force: true });
    }
});

describe('initialGateRecord', () => {
    // RISK-tool-gate-20: the writer stores `treeReport()`'s untracked map beside the tracked map, so
    // a deliverable the gate proved is named in the record; dropping the field reds here.
    it('builds a record carrying the untracked map', async () => {
        const directory = await temporaryDirectory();
        const record = initialGateRecord({
            gate: 'verify',
            ticket: 'gate-record-fixture',
            startedAt: '2026-12-10T00:00:00.000Z',
            head: 'abc1234',
            report: {
                tree: 'tree12345678',
                treePaths: { 'source.ts': 'aaaaaaaaaaaa' },
                untracked: { 'spec.ts': 'bbbbbbbbbbbb' },
            },
        });
        // `startGate` closes the record with the exit and duration before writing it.
        await writeFile(
            gateRecordFile(directory, 'verify'),
            JSON.stringify({ ...record, exit: 0, duration: '1s' })
        );

        const read = readGateRecord(directory, 'verify');

        expect(read.tree).toBe('tree12345678');
        expect(read.treePaths).toStrictEqual({ 'source.ts': 'aaaaaaaaaaaa' });
        expect(read.untracked).toStrictEqual({ 'spec.ts': 'bbbbbbbbbbbb' });
    });
});

describe('readGateRecord', () => {
    // RISK-tool-gate-20: the strict reader tolerates a record written before `untracked` existed;
    // requiring the field would refuse an older record, so this case pins the absence.
    it('reads a record without untracked', async () => {
        const directory = await temporaryDirectory();
        await writeFile(
            gateRecordFile(directory, 'verify'),
            JSON.stringify({
                gate: 'verify',
                ticket: 'gate-record-fixture',
                exit: 0,
                startedAt: '2026-12-01T00:00:00.000Z',
                finishedAt: '2026-12-01T00:01:00.000Z',
                duration: '1m 0s',
                head: 'abc1234',
                tree: 'tree12345678',
                treePaths: { 'source.ts': 'aaaaaaaaaaaa' },
            })
        );

        const read = readGateRecord(directory, 'verify');

        expect(read.untracked).toBeUndefined();
        expect(read.treePaths).toStrictEqual({ 'source.ts': 'aaaaaaaaaaaa' });
    });
});
