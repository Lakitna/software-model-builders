/**
Wait for a gate's exit record by watching the directory the record lands in.

Usage: node scripts/wait-for-gate.mjs <verify|test> --ticket <board-ticket-id> [--timeout <seconds>]

A gate is started in the background, then this waits on `tmp/gate/<id>/<gate>.exit.json` instead of
a guessed interval: the run ends the moment the gate writes the record. The wait stops itself at
100 s — under a shell tool's 120 s foreground default — and exits 3, so the same command is simply
re-issued; `--timeout 0` removes the deadline. Nothing here polls or sleeps.

`scripts/gate.mjs` removes the previous record when a run starts (`clearGateRecord`), so a record
seen here belongs to the current run; its `gate` and `ticket` are validated again anyway.
*/
import { mkdirSync, readFileSync, watch } from 'node:fs';
import path from 'node:path';
import { clearTimeout, setTimeout } from 'node:timers';
import { pathToFileURL } from 'node:url';

import { GATES, TICKET } from './gate.mjs';

export const DEFAULT_TIMEOUT_SECONDS = 100;

const usage = () => {
    console.error(
        `usage: node scripts/wait-for-gate.mjs <${GATES.join('|')}> --ticket <board-ticket-id> [--timeout <seconds>]`
    );
};

/**
Read `--ticket <id>` / `--ticket=<id>` and `--timeout <seconds>` / `--timeout=<seconds>`.
*/
const parseArguments = (arguments_) => {
    const tickets = [];
    const timeouts = [];
    for (let index = 0; index < arguments_.length; index += 1) {
        const argument = arguments_[index];
        if (argument === '--ticket' || argument === '--timeout') {
            const value = arguments_[index + 1];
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
    const [rawTimeout] = timeouts;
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

/**
Wait until `tmp/gate/<ticket>/<gate>.exit.json` exists and describes this gate and ticket.

The watcher is mounted before the first read, so a record written between the two is still seen.
It settles `{ ready: true, record, recordPath }`, `{ ready: false }` on the deadline, or
`{ ready: false, error }` when the directory cannot be watched. `timeoutMs` of `0` (or a non-finite
value) arms no deadline.
*/
export const waitForRecord = ({ directory, gate, ticket, timeoutMs }) =>
    new Promise((resolve) => {
        const recordPath = path.join(directory, `${gate}.exit.json`);
        let watcher;
        try {
            mkdirSync(directory, { recursive: true });
            watcher = watch(directory);
        } catch (error) {
            resolve({ ready: false, error });
            return;
        }

        let hasSettled = false;
        let timer;
        const finish = (result) => {
            if (hasSettled) {
                return;
            }
            hasSettled = true;
            watcher.close();
            if (timer !== undefined) {
                clearTimeout(timer);
            }
            resolve(result);
        };

        if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
            timer = setTimeout(() => {
                finish({ ready: false });
            }, timeoutMs);
        }

        const readRecord = () => {
            let record;
            try {
                record = JSON.parse(readFileSync(recordPath, 'utf8'));
            } catch {
                // Written whole by `writeFileSync`, so an unparseable read is an early one: the next
                // event re-reads it rather than reporting a record that is not there yet.
                return;
            }
            if (
                record?.gate !== gate ||
                record?.ticket !== ticket ||
                !Number.isSafeInteger(record.exit)
            ) {
                return;
            }
            finish({ ready: true, record, recordPath });
        };

        watcher.on('error', (error) => {
            finish({ ready: false, error });
        });
        watcher.on('change', (event, filename) => {
            if (filename !== null && filename !== `${gate}.exit.json`) {
                return;
            }
            readRecord();
        });

        readRecord();
    });

const main = async () => {
    const gate = process.argv.at(2);
    if (!GATES.includes(gate)) {
        console.error(`error: unknown gate "${String(gate)}"`);
        usage();
        return 2;
    }
    const { ticket, timeoutSeconds, error } = parseArguments(process.argv.slice(3));
    if (error !== undefined) {
        console.error(error);
        usage();
        return 2;
    }

    const result = await waitForRecord({
        directory: path.resolve('tmp', 'gate', ticket),
        gate,
        ticket,
        timeoutMs: timeoutSeconds * 1000,
    });
    if (result.error !== undefined) {
        const message = result.error instanceof Error ? result.error.message : String(result.error);
        console.error(`error: cannot watch tmp/gate/${ticket}: ${message}`);
        usage();
        return 2;
    }
    if (result.ready) {
        console.log(
            `GATE ${gate} RECORD READY exit=${String(result.record.exit)} -> tmp/gate/${ticket}/${gate}.exit.json`
        );
        return 0;
    }
    console.log(
        `GATE ${gate} RECORD PENDING after ${String(timeoutSeconds)}s -> re-issue: node scripts/wait-for-gate.mjs ${gate} --ticket ${ticket}`
    );
    return 3;
};

// A module import must not start a wait; only the entry point does.
if (process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url) {
    process.exitCode = await main();
}
