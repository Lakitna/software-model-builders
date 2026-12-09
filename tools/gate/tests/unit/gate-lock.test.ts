/**
The checkout's gate lock (`tools/gate/src/gate-lock.ts`). Every gate shares the tree's single `dist/` and the
packages' `tsconfig.node.tsbuildinfo`, and a `test` run additionally shares the settings' fixed ports
and `reuseExistingServer` with the run that spawned a server, which kills it at teardown — so the
other run's remaining requests fail `net::ERR_CONNECTION_REFUSED`, infrastructure reported as test
failures. One lock for both gate kinds makes the second run refuse instead.

Each case runs against a throwaway lock path under the OS temp directory; liveness is injected so a
"killed run" is expressible without spawning a gate. Publication is atomic (whole content staged, then
linked into place), so the "still being written" state a `wx` create-then-write would expose is not
stealable. The real lock lives at `tmp/gate/gate.lock`.
*/
import { readFileSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { acquireGateLock, readGateLock, releaseGateLock } from '../../src/gate-lock';

/**
Lock paths in use; removed after each case so a failing assertion cannot leave one to affect others.
*/
const fixture = { paths: [] as string[] };

async function temporaryLock(): Promise<string> {
    const directory = await mkdtemp(path.join(tmpdir(), 'gate-lock-'));
    fixture.paths.push(directory);
    return path.join(directory, 'test.lock');
}

async function writeLock(lockPath: string, owner: Record<string, unknown>): Promise<void> {
    await writeFile(lockPath, `${JSON.stringify(owner, undefined, 4)}\n`);
}

afterEach(async () => {
    for (const lockPath of fixture.paths.splice(0)) {
        await rm(lockPath, { recursive: true, force: true });
    }
});

describe('the checkout gate lock', () => {
    it('acquires an absent lock and leaves nothing behind on release', async () => {
        const lockPath = await temporaryLock();

        const result = acquireGateLock(lockPath, 'alpha-ticket');
        const owner = readGateLock(lockPath);

        expect(result).toMatchObject({ acquired: true });
        expect(owner).toMatchObject({ ticket: 'alpha-ticket', pid: process.pid });
        // The staging file that publication links from is unlinked on the way out.
        expect(await readdir(path.dirname(lockPath))).toEqual(['test.lock']);

        releaseGateLock(lockPath);
        expect(readGateLock(lockPath)).toBeUndefined();
    });

    it('refuses to steal a freshly created, still-empty lock', async () => {
        const lockPath = await temporaryLock();
        await writeFile(lockPath, '');

        const result = acquireGateLock(lockPath, 'alpha-ticket');

        // Publication links whole content into place, so an empty lock cannot be a live writer's
        // half-written file being read as stale: it is someone else's creation, and is left alone.
        expect(result).toMatchObject({ acquired: false, incomplete: true });
        expect(await readFile(lockPath, 'utf8')).toBe('');
    });

    it('refuses while this process holds the lock, naming the owner', async () => {
        const lockPath = await temporaryLock();
        acquireGateLock(lockPath, 'alpha-ticket');

        const result = acquireGateLock(lockPath, 'beta-ticket');

        expect(result).toMatchObject({
            acquired: false,
            owner: { ticket: 'alpha-ticket', pid: process.pid },
        });
        // The refusal must not steal the live run's lock.
        expect(readGateLock(lockPath)).toMatchObject({ ticket: 'alpha-ticket' });
    });

    it('replaces a stale lock from a killed run and reports it', async () => {
        const lockPath = await temporaryLock();
        await writeLock(lockPath, {
            ticket: 'dead-ticket',
            pid: 4_000_000,
            startedAt: '2026-11-26T00:00:00.000Z',
        });

        const result = acquireGateLock(lockPath, 'alpha-ticket', () => false);

        expect(result).toMatchObject({
            acquired: true,
            recovered: { ticket: 'dead-ticket', pid: 4_000_000 },
        });
        expect(readGateLock(lockPath)).toMatchObject({ ticket: 'alpha-ticket', pid: process.pid });
    });

    it('treats an unreadable lock as stale rather than wedging the next gate', async () => {
        const lockPath = await temporaryLock();
        await writeFile(lockPath, 'not a lock\n');

        const result = acquireGateLock(lockPath, 'alpha-ticket');

        expect(result).toMatchObject({ acquired: true });
        expect(readGateLock(lockPath)).toMatchObject({ ticket: 'alpha-ticket' });
    });

    it('never deletes a lock that belongs to another run', async () => {
        const lockPath = await temporaryLock();
        await writeLock(lockPath, {
            ticket: 'other-ticket',
            pid: 4_000_000,
            startedAt: '2026-11-26T00:00:00.000Z',
        });
        const written = await readFile(lockPath, 'utf8');

        releaseGateLock(lockPath);

        expect(await readFile(lockPath, 'utf8')).toBe(written);
    });

    // RISK-tool-gate-08, source shape: the lock is taken unconditionally, so a `verify` run cannot skip it and
    // race a `test` (or another `verify`) on dist/ and the shared tsbuildinfo. Two full gates are not
    // spawnable inside this tier, so the site is pinned at the source, as tree-state.test.ts
    // pins its untracked read.
    it('locks every gate, not only test', () => {
        const source = readFileSync(new URL('../../src/gate.ts', import.meta.url), 'utf8');

        expect(source).toContain('acquireGateLock(GATE_LOCK, ticket)');
        expect(source).not.toContain("gate === 'test' ? acquireGateLock");
    });
});
