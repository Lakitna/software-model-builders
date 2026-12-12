/**
The `verify` runner's failure accounting: the phase loop, the failed-task count the summary prints,
and the exit code that mirrors it. A sibling module, like `verify-summary.ts`, because `verify.ts`
executes at import — it parses `process.argv`, creates the log directory and runs the phases — so a
unit case cannot drive the stop/count/exit lines unless they live here.

The phase runner is injected: `verify.ts` keeps `runSerialPhase`/`runParallelPhase` (they spawn
children), while this module owns the order of the phases, the collection of their results and the
decision to stop or to exit.
*/

export interface TaskResult {
    readonly name: string;
    readonly exit: number;
    readonly durationMs: number;
}

/**
The shape `runPhases` needs of a phase; `verify.ts`'s `Phase` carries the command too.
*/
export interface RunnerPhase {
    readonly name: string;
    readonly tasks: readonly { readonly name: string }[];
}

export interface PhaseOutcome {
    readonly results: readonly TaskResult[];
    readonly stoppedAt: string | undefined;
}

/**
The failed-task count the summary prints; a task is failed on any non-zero exit.
*/
export const countFailures = (results: readonly TaskResult[]): number =>
    results.filter((result) => result.exit !== 0).length;

/**
`process.exitCode` mirrors the failure count: 1 for any failed task, else 0.
*/
export const exitCodeFor = (failureCount: number): number => (failureCount > 0 ? 1 : 0);

/**
Run each phase through the injected runner, collecting each task's result in phase/task order. A phase
with a failed task stops the phases after it unless `keepGoing` is set, matching `pnpm verify`'s
`--keep-going`.
*/
export const runPhases = async <Phase extends RunnerPhase>(
    phases: readonly Phase[],
    runPhase: (phase: Phase) => Promise<Map<string, TaskResult>>,
    isKeepGoing: boolean
): Promise<PhaseOutcome> => {
    const results: TaskResult[] = [];
    let stoppedAt: string | undefined;
    for (const phase of phases) {
        const phaseResults = await runPhase(phase);
        for (const task of phase.tasks) {
            const result = phaseResults.get(task.name);
            if (result !== undefined) {
                results.push(result);
            }
        }
        const failed = countFailures(phaseResults.values().toArray());
        if (!isKeepGoing && failed > 0) {
            stoppedAt = phase.name;
            break;
        }
    }
    return { results, stoppedAt };
};
