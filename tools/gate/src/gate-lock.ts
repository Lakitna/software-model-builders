/**
The checkout-wide gate lock: one `verify` or `test` run at a time, because both build into the tree's
single `dist/` and typecheck against the packages' shared `tsconfig.node.tsbuildinfo`, and a `test`
run also shares the suites' fixed ports. Kept apart from `gate.ts` so each module stays under the
400-line source budget.
*/
import {
    linkSync,
    mkdirSync,
    readFileSync,
    renameSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import path from 'node:path';

export interface GateLockOwner {
    readonly ticket: string;
    readonly pid: number;
    readonly startedAt: string;
}

export interface AcquireResult {
    readonly acquired: boolean;
    readonly recovered?: GateLockOwner;
    readonly owner?: GateLockOwner;
    readonly incomplete?: boolean;
}

const isProcessAlive = (pid: number): boolean => {
    try {
        process.kill(pid, 0);
        return true;
    } catch {
        return false;
    }
};

const isGateLockOwner = (owner: unknown): owner is GateLockOwner =>
    typeof owner === 'object' &&
    owner !== null &&
    'ticket' in owner &&
    typeof owner.ticket === 'string' &&
    'pid' in owner &&
    Number.isSafeInteger(owner.pid) &&
    'startedAt' in owner &&
    typeof owner.startedAt === 'string';

/**
Read a lock file's owner, or `undefined` when there is no lock or the file is not the shape this
script writes. A lock is published with its whole content already in place (a staged file is linked
to the lock name), so a readable lock is never a partial JSON document; a file that exists but does
not parse was not published by this script and the caller may treat it as stale.
*/
export const readGateLock = (lockPath: string): GateLockOwner | undefined => {
    try {
        const owner: unknown = JSON.parse(readFileSync(lockPath, 'utf8'));
        if (isGateLockOwner(owner)) {
            return { ticket: owner.ticket, pid: owner.pid, startedAt: owner.startedAt };
        }
    } catch {
        // Missing or unreadable: both are stale, so the caller may replace the file.
    }
};

/**
A lock file that exists but holds no bytes. Nothing in this script makes one: a lock is written to a
staging file first and only linked into place once its content is complete, so an empty lock belongs
to another process mid-creation (or is debris) and must not be displaced.
*/
const isIncompleteLock = (lockPath: string): boolean => {
    try {
        return statSync(lockPath).size === 0;
    } catch {
        return false;
    }
};

const hasErrorCode = (error: unknown, code: string): boolean =>
    error instanceof Error && (error as NodeJS.ErrnoException).code === code;

/**
Take the checkout-wide gate lock for `ticket`, or report the live run that holds it.

Publication is atomic: the record is written whole to a pid-unique staging file, then `link` gives it
the lock name in one step and fails `EEXIST` rather than replacing a lock another run published — so
no reader ever sees a lock that is still being written. The staging file is unlinked on every path.

A lock whose pid is no longer alive belongs to a killed or crashed run, so it is replaced rather than
wedging the next gate: `{ acquired: true, recovered }` names the stale owner so the log can say the
recovery happened. `isAlive` is injectable so the workspace tier can pin that rule without spawning
a gate. An empty lock is refused, never stolen (`{ acquired: false, incomplete: true }`).
*/
export const acquireGateLock = (
    lockPath: string,
    ticket: string,
    isAlive: (pid: number) => boolean = isProcessAlive
): AcquireResult => {
    mkdirSync(path.dirname(lockPath), { recursive: true });
    const payload = `${JSON.stringify({ ticket, pid: process.pid, startedAt: new Date().toISOString() }, undefined, 4)}\n`;
    let recovered: GateLockOwner | undefined;
    for (let attempt = 0; attempt < 3; attempt += 1) {
        const staged = `${lockPath}.new-${String(process.pid)}-${String(attempt)}`;
        try {
            // The staging file holds the whole JSON before it has a published name; `link` then makes
            // it appear at `lockPath` in one step.
            writeFileSync(staged, payload);
            try {
                linkSync(staged, lockPath);
                return { acquired: true, recovered };
            } catch (error) {
                if (!hasErrorCode(error, 'EEXIST')) {
                    throw error;
                }
            }
        } finally {
            // Only the staging name goes; a published lock is a second link to the same content.
            rmSync(staged, { force: true });
        }

        const owner = readGateLock(lockPath);
        if (owner !== undefined) {
            if (isAlive(owner.pid)) {
                return { acquired: false, owner };
            }
            recovered = owner;
        } else if (isIncompleteLock(lockPath)) {
            return { acquired: false, incomplete: true };
        }
        // Stale (dead pid) or corrupt: only the process that wins this atomic rename may clear it,
        // and the loser sees ENOENT and re-reads whatever the winner published.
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
    return { acquired: false, owner: readGateLock(lockPath) };
};

/**
Drop the lock only if this process owns it: a gate must never delete a lock another run took after
the stale one it was looking at. Called on every exit path, so a clean run leaves no lock behind.
*/
export const releaseGateLock = (lockPath: string, pid: number = process.pid): void => {
    const owner = readGateLock(lockPath);
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
    if (owner?.pid === pid) {
        rmSync(lockPath, { force: true });
    }
};
