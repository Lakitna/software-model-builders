/**
Wait for a gate's exit record by watching the directory the record lands in.

Usage: pnpm gate:wait <verify|test> --ticket <board-ticket-id> [--timeout <seconds>]

A gate is started in the background, then this waits on `tmp/gate/<id>/<gate>.exit.json` instead of
a guessed interval: the run ends the moment the gate writes the record. The wait stops itself at
100 s — under a shell tool's 120 s foreground default — and exits 3, so the same command is simply
re-issued; `--timeout 0` removes the deadline. Nothing here polls or sleeps.

`gate` removes the previous record when a run starts (`clearGateRecord`), so a record seen here
belongs to the current run; its `gate` and `ticket` are validated again anyway.

The waiter is a compiled tool like every other root script: `pnpm gate:wait` runs
`tools/dist/wait-for-gate.js`, which the gate's `build:tools` produced in the shared, non-destructive
folder, and it starts no build of its own. It therefore never cleans or rewrites `tools/dist/`, so it
cannot delete the entry a live gate is about to load. On a fresh checkout with no `tools/dist/`, start
the gate first: a wait launched before that build emits the entry exits with `MODULE_NOT_FOUND` and is
re-issued once the entry exists (`.opencode/agents/developer.md` step 7). Never run it from `.ts`
source through Node's type stripping.
*/
import { mkdirSync, readFileSync, watch } from 'node:fs';
import { clearTimeout, setTimeout } from 'node:timers';
import { pathToFileURL } from 'node:url';

import { GATES, TICKET } from './gate-constants';
import {
    gateDirectory,
    gateRecordFile,
    gateRecordName,
    gateRecordPath,
    type GateRecord,
} from './gate-record';

export const DEFAULT_TIMEOUT_SECONDS = 100;

const usage = (): void => {
    console.error(
        `usage: pnpm gate:wait <${GATES.join('|')}> --ticket <board-ticket-id> [--timeout <seconds>]`
    );
};

interface ParsedArguments {
    readonly ticket?: string;
    readonly timeoutSeconds?: number;
    readonly error?: string;
}

/**
Read `--ticket <id>` / `--ticket=<id>` and `--timeout <seconds>` / `--timeout=<seconds>`.
*/
const parseArguments = (arguments_: readonly string[]): ParsedArguments => {
    const tickets: string[] = [];
    const timeouts: string[] = [];
    for (let index = 0; index < arguments_.length; index += 1) {
        const argument = arguments_[index];
        if (argument === '--ticket' || argument === '--timeout') {
            const value = arguments_.at(index + 1);
            if (value === undefined || value.startsWith('--')) {
                return { error: `error: ${argument} needs a value` };
            }
            (argument === '--ticket' ? tickets : timeouts).push(value);
            index += 1;
        } else if (argument.startsWith('--ticket=')) {
            tickets.push(argument.slice('--ticket='.length));
        } else if (argument.startsWith('--timeout=')) {
            timeouts.push(argument.slice('--timeout='.length));
        } else {
            return { error: `error: unknown argument: ${argument}` };
        }
    }
    if (tickets.length === 0) {
        return { error: 'error: --ticket is required' };
    }
    if (tickets.length > 1) {
        return { error: 'error: --ticket may only be given once' };
    }
    if (timeouts.length > 1) {
        return { error: 'error: --timeout may only be given once' };
    }
    const [ticket] = tickets;
    if (!TICKET.test(ticket)) {
        return { error: `error: --ticket must be a path-safe ticket id, got "${ticket}"` };
    }
    const rawTimeout = timeouts.at(0);
    const timeoutSeconds = rawTimeout === undefined ? DEFAULT_TIMEOUT_SECONDS : Number(rawTimeout);
    if (
        rawTimeout !== undefined &&
        (rawTimeout.trim() === '' || !Number.isFinite(timeoutSeconds) || timeoutSeconds < 0)
    ) {
        return {
            error: `error: --timeout must be a non-negative number of seconds, got "${rawTimeout}"`,
        };
    }
    return { ticket, timeoutSeconds };
};

interface WaitOptions {
    readonly directory: string;
    readonly gate: string;
    readonly ticket: string;
    readonly timeoutMs: number;
}

type WaitResult =
    | { readonly ready: true; readonly record: GateRecord; readonly recordPath: string }
    | { readonly ready: false; readonly error?: unknown };

const isRecordFor = (value: unknown, gate: string, ticket: string): value is GateRecord =>
    typeof value === 'object' &&
    value !== null &&
    'gate' in value &&
    value.gate === gate &&
    'ticket' in value &&
    value.ticket === ticket &&
    'exit' in value &&
    Number.isSafeInteger(value.exit);

/**
Wait until `tmp/gate/<ticket>/<gate>.exit.json` exists and describes this gate and ticket.

The watcher is mounted before the first read, so a record written between the two is still seen.
It settles `{ ready: true, record, recordPath }`, `{ ready: false }` on the deadline, or
`{ ready: false, error }` when the directory cannot be watched. `timeoutMs` of `0` (or a non-finite
value) arms no deadline.
*/
export const waitForRecord = async (options: WaitOptions): Promise<WaitResult> => {
    const { directory, gate, ticket, timeoutMs } = options;
    const result = await new Promise<WaitResult>((resolve) => {
        const recordPath = gateRecordFile(directory, gate);
        let watcher;
        try {
            mkdirSync(directory, { recursive: true });
            watcher = watch(directory);
        } catch (error) {
            resolve({ ready: false, error });
            return;
        }

        let hasSettled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const finish = (outcome: WaitResult): void => {
            if (hasSettled) {
                return;
            }
            hasSettled = true;
            watcher.close();
            if (timer !== undefined) {
                clearTimeout(timer);
            }
            resolve(outcome);
        };

        if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
            timer = setTimeout(() => {
                finish({ ready: false });
            }, timeoutMs);
        }

        const readRecord = (): void => {
            let record: unknown;
            try {
                record = JSON.parse(readFileSync(recordPath, 'utf8'));
            } catch {
                // Written whole by `writeFileSync`, so an unparseable read is an early one: the next
                // event re-reads it rather than reporting a record that is not there yet.
                return;
            }
            if (!isRecordFor(record, gate, ticket)) {
                return;
            }
            finish({ ready: true, record, recordPath });
        };

        watcher.on('error', (error) => {
            finish({ ready: false, error });
        });
        watcher.on('change', (_event, filename) => {
            const changedFile: unknown = filename;
            if (changedFile !== null && changedFile !== gateRecordName(gate)) {
                return;
            }
            readRecord();
        });

        readRecord();
    });
    return result;
};

const main = async (): Promise<number> => {
    const gate = process.argv.at(2);
    if (gate === undefined || !GATES.includes(gate)) {
        console.error(`error: unknown gate "${String(gate)}"`);
        usage();
        return 2;
    }
    const { ticket, timeoutSeconds, error } = parseArguments(process.argv.slice(3));
    if (error !== undefined || ticket === undefined || timeoutSeconds === undefined) {
        console.error(error ?? 'error: --ticket is required');
        usage();
        return 2;
    }

    const result = await waitForRecord({
        directory: gateDirectory(ticket),
        gate,
        ticket,
        timeoutMs: timeoutSeconds * 1000,
    });
    if (!result.ready && result.error !== undefined) {
        const message = result.error instanceof Error ? result.error.message : 'unknown error';
        console.error(`error: cannot watch tmp/gate/${ticket}: ${message}`);
        usage();
        return 2;
    }
    if (result.ready) {
        console.log(
            `GATE ${gate} RECORD READY exit=${String(result.record.exit)} -> ${gateRecordPath(ticket, gate)}`
        );
        return 0;
    }
    console.log(
        `GATE ${gate} RECORD PENDING after ${String(timeoutSeconds)}s -> re-issue: pnpm gate:wait ${gate} --ticket ${ticket}`
    );
    return 3;
};

// A module import must not start a wait; only the entry point does.
const entry = process.argv.at(1);
if (entry !== undefined && pathToFileURL(entry).href === import.meta.url) {
    process.exitCode = await main();
}
