/**
Run one gate and leave a durable record of what it proved.

Usage: node scripts/gate.mjs <verify|test> --ticket <board-ticket-id>

A gate runs long enough that an agent's turn can end while it is still going, and an interrupted
terminal loses the exit code — so the record on disk, not the scrollback, is the evidence.
`tmp/gate/<ticket>/<gate>.log` holds the full output; `tmp/gate/<ticket>/<gate>.exit.json` holds
`{ gate, ticket, exit, startedAt, finishedAt, durationMs, duration, head, tree, treePaths }`.

The ticket id is required: the directory belongs to one ticket, so two agents running gates on the
same working tree cannot overwrite each other's evidence. `owner` is the one id for runs that belong
to no ticket (the owner's own `pnpm verify`); an agent always passes its ticket id.

One gate at a time per checkout: `verify` and `test` share the tree's single `dist/` and the
packages' `tsconfig.node.tsbuildinfo`, so both kinds take `tmp/gate/gate.lock`. A second gate started
while one is live is refused with exit 2 and no record, because no gate was spawned and none proven.

A missing record means the gate was never run. A record whose `tree` differs from the working tree
on disk proves nothing about the current code: re-run it. A fingerprint that cannot be built (git
missing, or a `git diff`/`ls-files` that fails) refuses the run — no gate is spawned and no record is
written, because a degraded value would prove nothing either.
*/
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
    createWriteStream,
    linkSync,
    mkdirSync,
    readFileSync,
    renameSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const GATES = ['verify', 'test'];
export const TICKET = /^[a-z0-9][a-z0-9-]*$/u;

const readGit = (arguments_) => {
    try {
        return execFileSync('git', arguments_, { encoding: 'utf8' }).trim();
    } catch {
        // Not a git checkout, or git is missing: an empty `head` is honest enough. Never reuse this
        // swallowing reader for the fingerprint — a degraded `tree` would claim content it never saw.
        return '';
    }
};

/**
Read a git command's stdout exactly as written, byte-preserving and untrimmed: a path list must not be
read as git's *display* text (which quotes non-ASCII and control characters), and trailing whitespace
inside a diff is content. A failing call throws, so the gate refuses to run rather than record a
fingerprint that proves nothing: `main()` turns it into exit 2 and no gate is spawned.
*/
const readGitExact = (arguments_) => {
    try {
        return execFileSync('git', arguments_, { encoding: 'utf8' });
    } catch (error) {
        throw new Error(`cannot fingerprint the working tree: git ${arguments_.join(' ')} failed`, {
            cause: error,
        });
    }
};

const formatDuration = (milliseconds) => {
    const totalSeconds = Math.round(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes === 0 ? `${seconds}s` : `${minutes}m ${seconds}s`;
};

/**
Fingerprint the working tree a run is about to prove.

`git status --porcelain` alone names paths and status letters, so it cannot see a content edit inside a
file that is already dirty. Four deterministic parts close that gap: the status text (the path set and
the staged/unstaged split), the unstaged tracked diff, the staged diff, and one `\0`-separated line per
untracked file holding its path and the sha256 of its bytes, sorted so the input is order-independent.
The untracked list is read NUL-separated (`-z`) and untrimmed, so a path git would quote or a name with
leading/trailing spaces is still the file on disk. `tmp/` is gitignored, so the gate's own scratch
never contributes.
*/
export const treeFingerprint = () => {
    const parts = [
        readGitExact(['status', '--porcelain']),
        readGitExact(['diff']),
        readGitExact(['diff', '--cached']),
    ];
    const untracked = readGitExact(['ls-files', '--others', '--exclude-standard', '-z'])
        .split('\0')
        .filter((file) => file !== '')
        .toSorted((left, right) => (left < right ? -1 : Number(left > right)));
    for (const file of untracked) {
        const content = readFileSync(file);
        parts.push(`${file}\0${createHash('sha256').update(content).digest('hex')}`);
    }
    return createHash('sha256').update(parts.join('\n')).digest('hex').slice(0, 12);
};

/**
The per-path companion to `treeFingerprint()`: a map from every tracked path to a digest of the
working-tree bytes behind it.

`tree` is one coarse hash over status, both diffs and the untracked list; that makes it drift for
reasons unrelated to the code — notably the root `icons/` directory a live outside process writes —
so the audit cannot compare it path by path. This map is built only from `git ls-files` (tracked
paths), so untracked and ignored files are absent by construction: `icons/` cannot contribute, and a
path created untracked after the gate is not this map's business. A tracked path that is absent or
unreadable on disk is recorded as `null`, so a deletion still reads as a state the audit can notice.

The list is read NUL-separated (`-z`) and untrimmed, so a path git would quote is still the file on
disk; keys are the POSIX paths git prints. `readGitExact` throws on a failed call, so `main()` refuses
the run with exit 2 and no record rather than fingerprinting nothing.
*/
export const treePaths = () => {
    const tracked = readGitExact(['ls-files', '-z'])
        .split('\0')
        .filter((file) => file !== '')
        .toSorted((left, right) => (left < right ? -1 : Number(left > right)));
    const paths = {};
    for (const file of tracked) {
        // eslint-disable-next-line unicorn/no-null -- a gate record stores JSON null for an absent path.
        let digest = null;
        try {
            digest = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 12);
        } catch {
            // A tracked path absent or unreadable on disk keeps `null`: the absence is the state.
        }
        paths[file] = digest;
    }
    return paths;
};

const fail = (message) => {
    console.error(message);
    console.error(`usage: node scripts/gate.mjs <${GATES.join('|')}> --ticket <board-ticket-id>`);
    console.error(
        '       `owner` is for runs that belong to no ticket; an agent always passes its ticket id.'
    );
    process.exitCode = 2;
};

/**
Read `--ticket <id>` / `--ticket=<id>` from the arguments after the gate name, or explain why not.
*/
const parseTicket = (arguments_) => {
    const values = [];
    for (let index = 0; index < arguments_.length; index += 1) {
        const argument = arguments_[index];
        if (argument === '--ticket') {
            const value = arguments_[index + 1];
            if (value === undefined || value.startsWith('--')) {
                return { error: 'error: --ticket needs a value' };
            }
            values.push(value);
            index += 1;
        } else if (argument.startsWith('--ticket=')) {
            values.push(argument.slice('--ticket='.length));
        } else {
            return { error: `error: unknown argument: ${argument}` };
        }
    }
    if (values.length === 0) {
        return { error: 'error: --ticket is required' };
    }
    if (values.length > 1) {
        return { error: 'error: --ticket may only be given once' };
    }
    const [ticket] = values;
    return TICKET.test(ticket)
        ? { ticket }
        : { error: `error: --ticket must be a path-safe ticket id, got "${ticket}"` };
};

// ---------------------------------------------------------------- one gate per checkout

/**
Every gate is serialised per checkout, `verify` included. Both kinds run the tree's single `build`
(`pnpm -r build` then `assemble-site.mjs`, which wipes `dist/` before repopulating it) and both
typecheck with `tsc -p tsconfig.node.json` against the packages' shared `composite`
`tsconfig.node.tsbuildinfo`, so two runs would race one write target and could each record `exit: 0`
over a build the other process wrote. A `test` run additionally shares the Playwright suites' fixed
ports and `reuseExistingServer`: the run that **spawned** a `scripts/serve.mjs` server kills it when
that run ends, so a second `test` gate that reused the server mid-suite reports a burst of
`net::ERR_CONNECTION_REFUSED` — infrastructure, not any test's verdict (reproduced 2026-11-26: run
A `120 passed`, run B `79 passed, 41 failed`, 39 refused, once A's server died).

The lock lives beside the records (`tmp/` is gitignored). A second live gate — `verify` or `test` —
is refused with the holder named instead of racing it.
*/
const GATE_LOCK = path.resolve('tmp', 'gate', 'gate.lock');

const processIsAlive = (pid) => {
    try {
        process.kill(pid, 0);
        return true;
    } catch {
        return false;
    }
};

/**
Read a lock file's owner, or `undefined` when there is no lock or the file is not the shape this
script writes. A lock is published with its whole content already in place (a staged file is linked
to the lock name), so a readable lock is never a partial JSON document; a file that exists but does
not parse was not published by this script and the caller may treat it as stale.
*/
export const readGateLock = (lockPath) => {
    try {
        const owner = JSON.parse(readFileSync(lockPath, 'utf8'));
        const isOwner =
            typeof owner === 'object' &&
            owner !== null &&
            typeof owner.ticket === 'string' &&
            Number.isSafeInteger(owner.pid) &&
            typeof owner.startedAt === 'string';
        if (isOwner) {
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
const isIncompleteLock = (lockPath) => {
    try {
        return statSync(lockPath).size === 0;
    } catch {
        return false;
    }
};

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
export const acquireGateLock = (lockPath, ticket, isAlive = processIsAlive) => {
    mkdirSync(path.dirname(lockPath), { recursive: true });
    const payload = `${JSON.stringify({ ticket, pid: process.pid, startedAt: new Date().toISOString() }, undefined, 4)}\n`;
    let recovered;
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
                if (error.code !== 'EEXIST') {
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
            if (error.code !== 'ENOENT') {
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
export const releaseGateLock = (lockPath, pid = process.pid) => {
    const owner = readGateLock(lockPath);
    if (owner?.pid === pid) {
        rmSync(lockPath, { force: true });
    }
};

/**
Refuse a second gate rather than let it race the first one's build and server teardown. Exit 2 and no
record, like a fingerprint that could not be built: no gate was spawned, so none was proven.
*/
const refuseConcurrentGate = (lock) => {
    if (lock.incomplete === true) {
        console.error(
            'error: an empty lock file is sitting at tmp/gate/gate.lock, so no gate was started.'
        );
        console.error(
            '       This script publishes a lock with its whole content in one link, never empty, so'
        );
        console.error(
            '       another process is creating it or a crashed tool left it behind. Check it, and'
        );
        console.error('       delete it only if no gate is running. No record was written.');
        process.exitCode = 2;
        return;
    }
    const holder =
        lock.owner === undefined
            ? 'another run'
            : `ticket ${lock.owner.ticket}, pid ${String(lock.owner.pid)}, started ${lock.owner.startedAt}`;
    console.error(`error: a gate is already running on this checkout (${holder}).`);
    console.error(
        "       Both gate kinds build into this tree's single dist/ and typecheck against the"
    );
    console.error(
        "       packages' shared tsconfig.node.tsbuildinfo, and a test run also shares the suites'"
    );
    console.error(
        '       fixed ports (8081, 8082, 8083, 8084, 8090, 8100) and reuseExistingServer, whose server'
    );
    console.error(
        '       the run that spawned it kills at teardown. A second run would race that build and'
    );
    console.error('       report net::ERR_CONNECTION_REFUSED as test failures.');
    console.error(
        '       Wait for that gate to finish, or run this one in its own git worktree. Nothing was started and no record was written.'
    );
    process.exitCode = 2;
};

const runGate = (gate, ticket) => {
    const lock = acquireGateLock(GATE_LOCK, ticket);
    if (!lock.acquired) {
        refuseConcurrentGate(lock);
        return;
    }
    if (lock.recovered !== undefined) {
        console.log(
            `gate lock: replaced a stale lock from ticket ${lock.recovered.ticket} (pid ${String(lock.recovered.pid)}, not running)`
        );
    }

    try {
        startGate(gate, ticket);
    } catch (error) {
        releaseGateLock(GATE_LOCK);
        throw error;
    }
};

/**
Remove a gate's previous record, so a wait started after a new run begins can never accept a record
that belongs to a finished run.
*/
export const clearGateRecord = (directory, gate) => {
    rmSync(path.join(directory, `${gate}.exit.json`), { force: true });
};

const startGate = (gate, ticket) => {
    // A record describes the run that wrote it, so starting a new run removes the stale one rather
    // than leaving it for a wait to accept.
    const directory = path.resolve('tmp', 'gate', ticket);
    clearGateRecord(directory, gate);

    const record = {
        gate,
        ticket,
        exit: undefined,
        startedAt: new Date().toISOString(),
        finishedAt: undefined,
        durationMs: undefined,
        duration: undefined,
        head: readGit(['rev-parse', 'HEAD']),
        // Identifies the working tree the run proved: the paths and the content of every tracked
        // change (staged and unstaged) and of every untracked file the run saw.
        tree: treeFingerprint(),
        // The audit's per-path check: every tracked path's content, so a drifted record can name the
        // file that moved without the untracked `icons/` churn reddening it.
        treePaths: treePaths(),
    };

    // Nothing is written until the fingerprint exists: a failed git call must leave no directory, no
    // empty log and no record, because a degraded tree value would prove nothing.
    mkdirSync(directory, { recursive: true });
    const log = createWriteStream(path.join(directory, `${gate}.log`));

    const child = spawn(`pnpm ${gate}`, {
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, GATE_TICKET: ticket },
    });
    const startedMs = Date.now();

    for (const stream of [child.stdout, child.stderr]) {
        stream.on('data', (chunk) => {
            process.stdout.write(chunk);
            log.write(chunk);
        });
    }

    child.on('close', (code = 1) => {
        const elapsedMs = Date.now() - startedMs;
        record.exit = code;
        record.finishedAt = new Date().toISOString();
        record.durationMs = elapsedMs;
        record.duration = formatDuration(elapsedMs);
        log.end();
        writeFileSync(
            path.join(directory, `${gate}.exit.json`),
            `${JSON.stringify(record, undefined, 4)}\n`
        );
        // No-op for a run whose lock a recovery already replaced.
        releaseGateLock(GATE_LOCK);
        console.log(
            `\nGATE ${gate} EXIT=${record.exit} tree=${record.tree} -> tmp/gate/${ticket}/${gate}.exit.json`
        );
        process.exitCode = record.exit;
    });
};

const main = () => {
    const gate = process.argv.at(2);
    if (!GATES.includes(gate)) {
        fail(`error: unknown gate "${String(gate)}"`);
        return;
    }
    const { ticket, error } = parseTicket(process.argv.slice(3));
    if (error !== undefined) {
        fail(error);
        return;
    }
    try {
        runGate(gate, ticket);
    } catch (error_) {
        // A fingerprint that cannot be built must not become a record: no gate was spawned, and a
        // degraded value would prove nothing. A missing record is the honest state.
        console.error(`error: ${error_ instanceof Error ? error_.message : String(error_)}`);
        process.exitCode = 2;
    }
};

// `main()` parses arguments and spawns a gate, so a module import must not execute it; only the
// entry point (the probe imports `treeFingerprint`) runs a gate.
if (process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url) {
    main();
}
