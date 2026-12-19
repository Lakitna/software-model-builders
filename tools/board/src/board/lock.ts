/**
 * The per-board write lock: `new` and `place` read the column and then write it, so two processes
 * could allocate the same `order` unless that read-then-write is serialised. The lock lives inside
 * the board directory, so two boards passed with `--dir` never contend, and it is not a `.md`, so
 * the read path ignores it. A blocked writer waits for its holder (bounded) instead of refusing.
 */
import { linkSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { BoardError, relative } from './utility.ts';

const BOARD_LOCK_WAIT_MS = 10_000;
const BOARD_LOCK_POLL_MS = 20;

interface BoardLockOwner {
    readonly pid: number;
    readonly startedAt: string;
}

export function boardLockPath(directory: string): string {
    return path.join(directory, '.write.lock');
}

/**
 * Reads the lock's owner, or `undefined` when the file is absent, empty or not the shape this writer
 * publishes. Publication writes the whole JSON before the lock name exists, so a readable lock is
 * never partial; an unreadable one is debris the caller may recover.
 */
function readBoardLock(lockPath: string): BoardLockOwner | undefined {
    try {
        const parsed: unknown = JSON.parse(readFileSync(lockPath, 'utf8'));
        if (
            typeof parsed !== 'object' ||
            parsed === null ||
            !('pid' in parsed) ||
            !('startedAt' in parsed)
        ) {
            return;
        }
        const { pid, startedAt } = parsed;
        if (
            typeof pid !== 'number' ||
            typeof startedAt !== 'string' ||
            !Number.isSafeInteger(pid)
        ) {
            return;
        }
        return { pid, startedAt };
    } catch {
        // Missing or unreadable: stale, so the caller may replace it.
    }
}

function isProcessAlive(pid: number): boolean {
    try {
        process.kill(pid, 0);
        return true;
    } catch {
        return false;
    }
}

/**
 * Whether `error` carries an errno code, without asserting a shape on an `unknown` catch value.
 */
function hasErrorCode(error: unknown, code: string): boolean {
    return error instanceof Error && 'code' in error && error.code === code;
}

/**
 * Try once to publish the lock: the JSON is written whole to a pid-unique staging file, then `link`
 * gives it the lock name in one step, failing `EEXIST` rather than replacing another run's lock. A
 * stale lock — dead pid, empty or unparseable — is quarantined with a rename only the winner may
 * complete.
 */
function acquireBoardLock(lockPath: string): {
    acquired: boolean;
    owner?: BoardLockOwner;
} {
    mkdirSync(path.dirname(lockPath), { recursive: true });
    const payload = `${JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() })}\n`;
    for (let attempt = 0; attempt < 3; attempt += 1) {
        const staged = `${lockPath}.new-${String(process.pid)}-${String(attempt)}`;
        try {
            writeFileSync(staged, payload);
            try {
                linkSync(staged, lockPath);
                return { acquired: true };
            } catch (error) {
                if (!hasErrorCode(error, 'EEXIST')) {
                    throw error;
                }
            }
        } finally {
            rmSync(staged, { force: true });
        }

        const owner = readBoardLock(lockPath);
        if (owner !== undefined && isProcessAlive(owner.pid)) {
            return { acquired: false, owner };
        }
        // Stale (dead pid, empty or corrupt): only the process that wins this atomic rename clears it.
        const quarantine = `${lockPath}.stale-${String(process.pid)}-${String(attempt)}`;
        try {
            renameSync(lockPath, quarantine);
            rmSync(quarantine, { force: true });
        } catch (error) {
            if (!hasErrorCode(error, 'ENOENT')) {
                throw error;
            }
        }
    }
    return { acquired: false, owner: readBoardLock(lockPath) };
}

/**
 * Drop the lock only when this process owns it: a writer must never delete a lock another process
 * took after the stale one it was looking at.
 */
export function releaseBoardLock(lockPath: string, pid: number = process.pid): void {
    const owner = readBoardLock(lockPath);
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
    if (owner?.pid === pid) {
        rmSync(lockPath, { force: true });
    }
}

function sleep(ms: number): void {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Serialise an allocate-and-write region through the board lock. A blocked writer polls and names
 * the live holder once on stderr, then gives up after `BOARD_LOCK_WAIT_MS` naming it. The release
 * is also registered on `exit`, because a command's refusal ends the process and would otherwise
 * skip the `finally`.
 */
export function withBoardLock<T>(directory: string, action: () => T): T {
    const lockPath = boardLockPath(directory);
    const deadline = Date.now() + BOARD_LOCK_WAIT_MS;
    let hasAnnounced = false;
    for (;;) {
        const lock = acquireBoardLock(lockPath);
        if (lock.acquired) {
            break;
        }
        const { owner } = lock;
        if (owner !== undefined && !hasAnnounced) {
            console.error(`waiting for the board lock held by pid ${String(owner.pid)}`);
            hasAnnounced = true;
        }
        if (Date.now() >= deadline) {
            const held = owner ?? readBoardLock(lockPath);
            throw new BoardError(
                held === undefined
                    ? `Timed out waiting for the board lock at ${relative(lockPath)}.`
                    : `Timed out waiting for the board lock held by pid ${String(held.pid)} (started ${held.startedAt}).`
            );
        }
        sleep(BOARD_LOCK_POLL_MS);
    }

    const release = (): void => {
        releaseBoardLock(lockPath);
    };
    process.once('exit', release);
    try {
        return action();
    } finally {
        process.removeListener('exit', release);
        release();
    }
}
