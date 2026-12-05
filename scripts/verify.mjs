/**
Run the `verify` gate as a dependency graph instead of a single `&&` chain.

The graph has one real edge — `verify:dist` reads what `build` wrote — so the remaining checks are
independent and run together:

    format:check                     fast, serial: a formatting drift is cheap to see and cheap to fix

    typecheck, lint, deadcode,       read `src/`, the manifests, the changed set and `git status`;
    deadcss, verify:risks,           they never touch an output
    verify:encoding, verify:baselines,
    boundaries, verify:workspace

    build ──► verify:dist            serial: `assemble-site.mjs` wipes `dist/` before repopulating it

`lint` is split into its two halves (`lint:root`, `lint:packages`) because the root config ignores
`apps/**` and `packages/**` while each package lints only itself: the two sets of files are disjoint,
so the serial `lint` script pays for one half while the other idles. `lint:packages` also runs
`pnpm -r --parallel lint`: lint needs no dependency order, and dropping the topological wait is worth
~5s (measured 44.2s against 49.5s). Lint's own cost is the floor of this phase — every package pays
~5s of ESLint startup plus TypeScript program construction, and raising `--workspace-concurrency`
does not change that (measured: 4, 8 and 12 all land near 50s).

`typecheck` deliberately stays in the parallel phase: every workspace package exports `./src/*.ts`,
so type-checking never needs a built `dist/`. `build` stays in its own phase because both it and
`typecheck` run `tsc -p tsconfig.node.json` with `composite: true`, and two writers on the same
`.tsbuildinfo` file is a corruption risk this gate should not take.

Phases are gated: a failed phase skips the ones after it, so a lint slip does not pay for a build.
Pass `--keep-going` to run every phase anyway (useful when fixing several failures at once).

Usage:

    node scripts/verify.mjs                       full gate, concurrency 4
    node scripts/verify.mjs --concurrency=8       raise the cap; `lint:packages` usually dominates
    node scripts/verify.mjs --keep-going          do not stop at the first failed phase
    node scripts/verify.mjs --only=checks         one phase (format | checks | build), for probing

    GATE_TICKET=<id>                              chooses the log directory; unset means `owner`,
                                                  which `scripts/gate.mjs` never leaves unset

Each task's full output lands in `tmp/gate/<ticket>/verify-parallel/<task>.log`; the terminal gets
one prefixed line at a time. The summary reports per-task time, the sum of task time, and wall
clock, so the saving from overlapping is visible rather than assumed.
*/
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TICKET = /^[a-z0-9][a-z0-9-]*$/u;
const ticket = process.env.GATE_TICKET ?? 'owner';
if (!TICKET.test(ticket)) {
    throw new Error(`GATE_TICKET must be a path-safe ticket id, got: ${ticket}`);
}
const LOG_DIRECTORY = path.join(ROOT, 'tmp', 'gate', ticket, 'verify-parallel');
const DEFAULT_CONCURRENCY = 4;

/**
A task is a name (the label and the log file) and the shell command it runs. Phase names are the
graph's levels.
*/
const PHASES = [
    {
        name: 'format',
        parallel: false,
        tasks: [{ name: 'format:check', command: 'pnpm format:check' }],
    },
    {
        name: 'checks',
        parallel: true,
        tasks: [
            { name: 'typecheck', command: 'pnpm typecheck' },
            // `pnpm lint` is `eslint . && pnpm -r lint`; the halves read disjoint file sets, so the
            // runner lets them overlap instead of paying for each in turn.
            { name: 'lint:root', command: 'pnpm exec eslint .' },
            { name: 'lint:packages', command: 'pnpm -r --parallel lint' },
            { name: 'deadcode', command: 'pnpm deadcode' },
            { name: 'deadcss', command: 'pnpm deadcss' },
            { name: 'verify:risks', command: 'pnpm verify:risks' },
            { name: 'verify:encoding', command: 'pnpm verify:encoding' },
            { name: 'verify:baselines', command: 'pnpm verify:baselines' },
            { name: 'boundaries', command: 'pnpm boundaries' },
            { name: 'verify:workspace', command: 'pnpm verify:workspace' },
        ],
    },
    {
        name: 'build',
        parallel: false,
        tasks: [
            { name: 'build', command: 'pnpm build' },
            { name: 'verify:dist', command: 'pnpm verify:dist' },
        ],
    },
];

const formatDuration = (milliseconds) => {
    const totalSeconds = Math.round(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes === 0 ? `${seconds}s` : `${minutes}m ${seconds}s`;
};

const parseArguments = (cliArguments) => {
    const options = { concurrency: DEFAULT_CONCURRENCY, keepGoing: false, only: undefined };
    for (const argument of cliArguments) {
        if (argument === '--keep-going') {
            options.keepGoing = true;
        } else if (argument.startsWith('--concurrency=')) {
            const concurrency = Number(argument.slice('--concurrency='.length));
            if (!Number.isSafeInteger(concurrency) || concurrency < 1) {
                throw new Error(`--concurrency needs a positive whole number, got: ${argument}`);
            }
            options.concurrency = concurrency;
        } else if (argument.startsWith('--only=')) {
            options.only = new Set(argument.slice('--only='.length).split(','));
            const known = new Set(PHASES.map((phase) => phase.name));
            for (const name of options.only) {
                if (!known.has(name)) {
                    throw new Error(
                        `unknown phase "${name}"; known phases: ${[...known].join(', ')}`
                    );
                }
            }
        } else {
            throw new Error(`unknown argument: ${argument}`);
        }
    }
    return options;
};

/**
Split a child's byte stream into lines, flushing a trailing partial line at the end.
*/
const streamLines = (stream, onLine) => {
    let remainder = '';
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
        const lines = (remainder + chunk).split('\n');
        const lastLine = lines.pop();
        remainder = lastLine === undefined ? '' : lastLine;
        for (const line of lines) {
            onLine(line.replace(/\r$/u, ''));
        }
    });
    stream.on('end', () => {
        if (remainder !== '') {
            onLine(remainder);
        }
    });
};

const labelWidth = Math.max(
    ...PHASES.flatMap((phase) => phase.tasks.map((task) => task.name.length))
);

const runTask = async (task) => {
    const logName = `${task.name.replaceAll(':', '-')}.log`;
    const log = createWriteStream(path.join(LOG_DIRECTORY, logName));
    const label = task.name.padEnd(labelWidth);
    const startedMs = Date.now();
    const child = spawn(task.command, {
        cwd: ROOT,
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
    });

    for (const stream of [child.stdout, child.stderr]) {
        streamLines(stream, (line) => {
            process.stdout.write(`${label} | ${line}\n`);
            log.write(`${line}\n`);
        });
    }

    const exit = await new Promise((resolve) => {
        child.on('close', (code) => {
            resolve(code === null ? 1 : code);
        });
    });
    log.end();

    return { name: task.name, exit, durationMs: Date.now() - startedMs };
};

const runSerialPhase = async (phase) => {
    const results = new Map();
    for (const task of phase.tasks) {
        const result = await runTask(task);
        results.set(task.name, result);
        if (result.exit !== 0) {
            // `verify:dist` is meaningless without a successful `build`; whatever comes next in a
            // serial phase depends on this one, so stop here rather than report noise.
            break;
        }
    }
    return results;
};

const runParallelPhase = async (phase, concurrency) => {
    const pending = [...phase.tasks];
    const results = new Map();
    const worker = async () => {
        while (pending.length > 0) {
            const task = pending.shift();
            if (task !== undefined) {
                results.set(task.name, await runTask(task));
            }
        }
    };
    const workerCount = Math.min(concurrency, pending.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    return results;
};

const printSummary = (results, wallMs) => {
    console.log('\nverify summary');
    let failed = 0;
    for (const result of results) {
        const status = result.exit === 0 ? 'ok' : `FAILED (exit ${result.exit})`;
        console.log(
            `  ${result.name.padEnd(labelWidth)}  ${formatDuration(result.durationMs).padStart(6)}  ${status}`
        );
        if (result.exit !== 0) {
            failed += 1;
        }
    }
    const taskMs = results.reduce((sum, result) => sum + result.durationMs, 0);
    console.log(
        `\n  ${String(results.length)} task(s): ${formatDuration(taskMs)} of task time, ${formatDuration(wallMs)} wall clock.`
    );
    if (failed > 0) {
        console.log(
            `  ${String(failed)} failed. Full output: tmp/gate/${ticket}/verify-parallel/*.log`
        );
    }
    return failed;
};

const options = parseArguments(process.argv.slice(2));
const phases = options.only ? PHASES.filter((phase) => options.only.has(phase.name)) : PHASES;

mkdirSync(LOG_DIRECTORY, { recursive: true });

console.log(
    `verify: ${phases.map((phase) => phase.name).join(' -> ')} (concurrency ${String(options.concurrency)}) ticket ${ticket}`
);

const startedMs = Date.now();
const results = [];
let stoppedAt;

for (const phase of phases) {
    const phaseResults = phase.parallel
        ? await runParallelPhase(phase, options.concurrency)
        : await runSerialPhase(phase);
    for (const task of phase.tasks) {
        const result = phaseResults.get(task.name);
        if (result !== undefined) {
            results.push(result);
        }
    }
    let failureCount = 0;
    for (const result of phaseResults.values()) {
        if (result.exit !== 0) {
            failureCount += 1;
        }
    }
    if (failureCount > 0 && !options.keepGoing) {
        stoppedAt = phase.name;
        break;
    }
}

const failureCount = printSummary(results, Date.now() - startedMs);
if (stoppedAt !== undefined) {
    console.error(
        `\nstopped after "${stoppedAt}" failed (--keep-going runs the remaining phases).`
    );
}
process.exitCode = failureCount > 0 ? 1 : 0;
