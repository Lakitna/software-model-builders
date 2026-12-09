/**
Run the `verify` gate as a dependency graph instead of a single `&&` chain.

The graph has one real edge — `verify:dist` reads what `build` wrote — so the remaining checks are
independent and run together:

    format:check                     fast, serial: a formatting drift is cheap to see and cheap to fix

    typecheck, lint, deadcode,       read `src/`, the manifests, the changed set and `git status`;
    deadcss, verify:risks,           they never touch an output
    verify:encoding, verify:baselines,
    verify:references, boundaries,
    verify:workspace

    build ──► verify:dist            serial: `assemble-site` wipes `dist/` before repopulating it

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

    pnpm verify                       full gate, concurrency 4
    pnpm verify --concurrency=8       raise the cap; `lint:packages` usually dominates
    pnpm verify --keep-going          do not stop at the first failed phase
    pnpm verify --only=checks         one phase (format | checks | build), for probing

    GATE_TICKET=<id>                  chooses the log directory; unset means `owner`,
                                      which `gate` never leaves unset

Each task's full output lands in `tmp/gate/<ticket>/verify-parallel/<task>.log`; the terminal gets
one prefixed line at a time. The summary reports per-task time, the sum of task time, and wall
clock, so the saving from overlapping is visible rather than assumed.
*/
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import path from 'node:path';
import type { Readable } from 'node:stream';

import { TICKET } from './gate-constants';
import { formatDuration, parallelLogDirectory, taskLogName } from './gate-record';
import { formatSummaryRow } from './verify-summary';

// The built entry lives in `tools/gate/dist/`; three levels up is the checkout root from either
// `src/` or `dist/`.
const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const ticket = process.env.GATE_TICKET ?? 'owner';
if (!TICKET.test(ticket)) {
    throw new Error(`GATE_TICKET must be a path-safe ticket id, got: ${ticket}`);
}
const LOG_DIRECTORY = parallelLogDirectory(ticket, ROOT);
const DEFAULT_CONCURRENCY = 4;

interface Task {
    readonly name: string;
    readonly command: string;
}

interface Phase {
    readonly name: string;
    readonly parallel: boolean;
    readonly tasks: readonly Task[];
}

interface TaskResult {
    readonly name: string;
    readonly exit: number;
    readonly durationMs: number;
}

interface VerifyOptions {
    concurrency: number;
    keepGoing: boolean;
    only: Set<string> | undefined;
}

/**
A task is a name (the label and the log file) and the shell command it runs. Phase names are the
graph's levels.
*/
const PHASES: readonly Phase[] = [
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
            // The root script starts with `build:tools`, and tsdown's `clean: true` would delete the
            // gate chunks the sibling checks are reading; run the entry the top-level build produced.
            { name: 'deadcss', command: 'node tools/build/dist/audit-css.js' },
            { name: 'verify:risks', command: 'node tools/gate/dist/verify-risks.js' },
            { name: 'verify:references', command: 'node tools/gate/dist/verify-references.js' },
            // Run the entries the top-level `build:tools` already produced. The root scripts each
            // start their own `build:tools`, and two `tsdown` runs share one `clean: true` dist: one
            // would delete the chunk the other is reading. `pnpm verify`/`pnpm gate` build first.
            { name: 'verify:encoding', command: 'node tools/gate/dist/verify-encoding.js' },
            { name: 'verify:baselines', command: 'node tools/gate/dist/verify-baseline-drift.js' },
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

const parseArguments = (cliArguments: readonly string[]): VerifyOptions => {
    const options: VerifyOptions = {
        concurrency: DEFAULT_CONCURRENCY,
        keepGoing: false,
        only: undefined,
    };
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
const streamLines = (stream: Readable, onLine: (line: string) => void): void => {
    let remainder = '';
    stream.setEncoding('utf8');
    stream.on('data', (chunk: string) => {
        const lines = (remainder + chunk).split('\n');
        const lastLine = lines.pop();
        remainder = lastLine ?? '';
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

const runTask = async (task: Task): Promise<TaskResult> => {
    const logName = taskLogName(task.name);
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

    const exit = await new Promise<number>((resolve) => {
        child.on('close', (code) => {
            resolve(code ?? 1);
        });
    });
    log.end();

    return { name: task.name, exit, durationMs: Date.now() - startedMs };
};

const runSerialPhase = async (phase: Phase): Promise<Map<string, TaskResult>> => {
    const results = new Map<string, TaskResult>();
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

const runParallelPhase = async (
    phase: Phase,
    concurrency: number
): Promise<Map<string, TaskResult>> => {
    const pending = [...phase.tasks];
    const results = new Map<string, TaskResult>();
    const worker = async (): Promise<void> => {
        while (pending.length > 0) {
            const task = pending.shift();
            if (task !== undefined) {
                results.set(task.name, await runTask(task));
            }
        }
    };
    const workerCount = Math.min(concurrency, pending.length);
    await Promise.all(Array.from({ length: workerCount }, worker));
    return results;
};

const printSummary = (results: readonly TaskResult[], wallMs: number): number => {
    console.log('\nverify summary');
    let failed = 0;
    for (const result of results) {
        console.log(
            formatSummaryRow(
                result.name,
                labelWidth,
                formatDuration(result.durationMs).padStart(6),
                result.exit
            )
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
            `  ${String(failed)} failed. Full output: tmp/gate/${ticket}/${path.basename(LOG_DIRECTORY)}/*.log`
        );
    }
    return failed;
};

const options = parseArguments(process.argv.slice(2));
const { only } = options;
const phases = only === undefined ? PHASES : PHASES.filter((phase) => only.has(phase.name));

mkdirSync(LOG_DIRECTORY, { recursive: true });

console.log(
    `verify: ${phases.map((phase) => phase.name).join(' -> ')} (concurrency ${String(options.concurrency)}) ticket ${ticket}`
);

const startedMs = Date.now();
const results: TaskResult[] = [];
let stoppedAt: string | undefined;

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
