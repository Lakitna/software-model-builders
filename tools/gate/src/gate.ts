/**
Run one gate and leave a durable record of what it proved.

Usage: pnpm gate <verify|test> --ticket <board-ticket-id>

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
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { GATES, TICKET } from './gate-constants';
import { acquireGateLock, releaseGateLock, type AcquireResult } from './gate-lock';
import {
    formatDuration,
    gateDirectory,
    gateLogName,
    gateRecordFile,
    gateRecordPath,
    type GateRecord,
} from './gate-record';
import { readGitExact, treeFingerprint, treePaths } from './tree-state.mjs';

const readGit = (): string => {
    try {
        return readGitExact(['rev-parse', 'HEAD']).trim();
    } catch {
        // Not a git checkout, or git is missing: an empty `head` is honest enough. Never reuse this
        // swallowing reader for the fingerprint — a degraded `tree` would claim content it never saw.
        return '';
    }
};

const fail = (message: string): void => {
    console.error(message);
    console.error(`usage: pnpm gate <${GATES.join('|')}> --ticket <board-ticket-id>`);
    console.error(
        '       `owner` is for runs that belong to no ticket; an agent always passes its ticket id.'
    );
    process.exitCode = 2;
};

interface TicketArguments {
    readonly ticket?: string;
    readonly error?: string;
}

/**
Read `--ticket <id>` / `--ticket=<id>` from the arguments after the gate name, or explain why not.
*/
const parseTicket = (arguments_: readonly string[]): TicketArguments => {
    const values: string[] = [];
    for (let index = 0; index < arguments_.length; index += 1) {
        const argument = arguments_[index];
        if (argument === '--ticket') {
            const value = arguments_.at(index + 1);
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
(`pnpm -r build` then `assemble-site`, which wipes `dist/` before repopulating it) and both
typecheck with `tsc -p tsconfig.node.json` against the packages' shared `composite`
`tsconfig.node.tsbuildinfo`, so two runs would race one write target and could each record `exit: 0`
over a build the other process wrote. A `test` run additionally shares the Playwright suites' fixed
ports and `reuseExistingServer`: the run that **spawned** a `serve` server kills it when that run
ends, so a second `test` gate that reused the server mid-suite reports a burst of
`net::ERR_CONNECTION_REFUSED` — infrastructure, not any test's verdict (reproduced 2026-11-26: run
A `120 passed`, run B `79 passed, 41 failed`, 39 refused, once A's server died).

The lock lives beside the records (`tmp/` is gitignored). A second live gate — `verify` or `test` —
is refused with the holder named instead of racing it.
*/
const GATE_LOCK = path.resolve('tmp', 'gate', 'gate.lock');

/**
Refuse a second gate rather than let it race the first one's build and server teardown. Exit 2 and no
record, like a fingerprint that could not be built: no gate was spawned, so none was proven.
*/
const refuseConcurrentGate = (lock: AcquireResult): void => {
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

const runGate = (gate: string, ticket: string): void => {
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
export const clearGateRecord = (directory: string, gate: string): void => {
    rmSync(gateRecordFile(directory, gate), { force: true });
};

const isTreePathMap = (value: unknown): value is Record<string, string | null> =>
    typeof value === 'object' &&
    value !== null &&
    Object.values(value).every((digest) => digest === null || typeof digest === 'string');

const startGate = (gate: string, ticket: string): void => {
    // A record describes the run that wrote it, so starting a new run removes the stale one rather
    // than leaving it for a wait to accept.
    const directory = gateDirectory(ticket);
    clearGateRecord(directory, gate);

    const paths: unknown = treePaths();
    const record: GateRecord = {
        gate,
        ticket,
        exit: undefined,
        startedAt: new Date().toISOString(),
        finishedAt: undefined,
        durationMs: undefined,
        duration: undefined,
        head: readGit(),
        // Identifies the working tree the run proved: the paths and the content of every tracked
        // change (staged and unstaged) and of every untracked file the run saw.
        tree: treeFingerprint(),
        // The audit's per-path check: every tracked path's content, so a drifted record can name the
        // file that moved without the untracked `icons/` churn reddening it.
        treePaths: isTreePathMap(paths) ? paths : {},
    };

    // Nothing is written until the fingerprint exists: a failed git call must leave no directory, no
    // empty log and no record, because a degraded tree value would prove nothing.
    mkdirSync(directory, { recursive: true });
    const log = createWriteStream(path.join(directory, gateLogName(gate)));

    const child = spawn(`pnpm ${gate}`, {
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, GATE_TICKET: ticket },
    });
    const startedMs = Date.now();

    for (const stream of [child.stdout, child.stderr]) {
        stream.on('data', (chunk: Buffer) => {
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
        writeFileSync(gateRecordFile(directory, gate), `${JSON.stringify(record, undefined, 4)}\n`);
        // No-op for a run whose lock a recovery already replaced.
        releaseGateLock(GATE_LOCK);
        console.log(
            `\nGATE ${gate} EXIT=${String(record.exit)} tree=${record.tree} -> ${gateRecordPath(ticket, gate)}`
        );
        process.exitCode = record.exit;
    });
};

const main = (): void => {
    const gate = process.argv.at(2);
    if (gate === undefined || !GATES.includes(gate)) {
        fail(`error: unknown gate "${String(gate)}"`);
        return;
    }
    const { ticket, error } = parseTicket(process.argv.slice(3));
    if (error !== undefined || ticket === undefined) {
        fail(error ?? 'error: --ticket is required');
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
// entry point runs a gate. The tests import `clearGateRecord`, not this path.
// The constants now live in `gate-constants.ts`, so no other entry shares this module: the guard
// ships only in the `gate` bundle, and the entry file's name says which bundle is the gate (tsdown
// hashes a shared chunk's name).
const GATE_ENTRIES = new Set(['gate.js', 'gate.ts']);
const entry = process.argv.at(1);
if (entry !== undefined && GATE_ENTRIES.has(path.basename(entry))) {
    main();
}
