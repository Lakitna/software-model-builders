/**
`scripts/wait-for-gate.mjs`: the wait for a gate's exit record, driven directly rather than through a
child process.

A gate is started in the background and the record is what says the run ended, so the wait must
return the instant `tmp/gate/<id>/<gate>.exit.json` lands — not at an interval — and must refuse a
record that belongs to another gate or ticket. Each case runs against a throwaway directory under
the OS temp directory, removed after the case.
*/
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { clearGateRecord } from '../../scripts/gate.mjs';
import { DEFAULT_TIMEOUT_SECONDS, waitForRecord } from '../../scripts/wait-for-gate.mjs';

/**
Directories in use; removed after each case so a failing assertion cannot leave one behind.
*/
const fixture = { directories: [] as string[] };

async function temporaryDirectory(): Promise<string> {
    const directory = await mkdtemp(path.join(tmpdir(), 'wait-for-gate-'));
    fixture.directories.push(directory);
    return directory;
}

async function writeRecord(
    directory: string,
    gate: string,
    record: Record<string, unknown>
): Promise<string> {
    const recordPath = path.join(directory, `${gate}.exit.json`);
    await writeFile(recordPath, `${JSON.stringify(record, undefined, 4)}\n`);
    return recordPath;
}

const recordFor = (gate: string, ticket: string, exit = 0): Record<string, unknown> => ({
    gate,
    ticket,
    exit,
    startedAt: '2026-11-28T00:00:00.000Z',
    finishedAt: '2026-11-28T00:01:00.000Z',
});

afterEach(async () => {
    for (const directory of fixture.directories.splice(0)) {
        await rm(directory, { recursive: true, force: true });
    }
});

describe('waitForRecord', () => {
    it('resolves with the record when it is written after the wait starts', async () => {
        const directory = await temporaryDirectory();

        const waiting = waitForRecord({
            directory,
            gate: 'verify',
            ticket: 'alpha-ticket',
            timeoutMs: 5000,
        });
        const recordPath = await writeRecord(
            directory,
            'verify',
            recordFor('verify', 'alpha-ticket', 1)
        );

        await expect(waiting).resolves.toMatchObject({
            ready: true,
            recordPath,
            record: { gate: 'verify', ticket: 'alpha-ticket', exit: 1 },
        });
    });

    it('accepts a valid record already on disk, as the re-issued wait sees it', async () => {
        const directory = await temporaryDirectory();
        await writeRecord(directory, 'test', recordFor('test', 'alpha-ticket', 0));

        await expect(
            waitForRecord({ directory, gate: 'test', ticket: 'alpha-ticket', timeoutMs: 5000 })
        ).resolves.toMatchObject({ ready: true, record: { exit: 0 } });
    });

    it('settles not ready at the deadline when no record is written', async () => {
        const directory = await temporaryDirectory();

        await expect(
            waitForRecord({ directory, gate: 'verify', ticket: 'alpha-ticket', timeoutMs: 50 })
        ).resolves.toEqual({ ready: false });
    });

    it('does not accept a record that belongs to another ticket', async () => {
        const directory = await temporaryDirectory();
        await writeRecord(directory, 'verify', recordFor('verify', 'beta-ticket', 0));

        await expect(
            waitForRecord({ directory, gate: 'verify', ticket: 'alpha-ticket', timeoutMs: 200 })
        ).resolves.toEqual({ ready: false });
    });

    it('clearGateRecord removes a record left by an earlier run', async () => {
        const directory = await temporaryDirectory();
        await writeRecord(directory, 'verify', recordFor('verify', 'alpha-ticket', 0));

        clearGateRecord(directory, 'verify');

        expect(await readdir(directory)).toEqual([]);
    });

    it('the default deadline stays under the shell tool foreground limit', () => {
        expect(DEFAULT_TIMEOUT_SECONDS).toBeLessThan(120);
    });
});
