/**
The `verify` runner's failure accounting, driven without spawning a suite: `verify.ts` executes at
import, so the phase loop, the failed-task count and the `process.exitCode` decision live in
`verify-runner.ts` where this spec can inject a phase runner.

RISK-harness-gate-23.
*/
import { describe, expect, it } from 'vitest';

import { countFailures, exitCodeFor, runPhases, type TaskResult } from '../../src/verify-runner';

const result = (name: string, exit: number): TaskResult => ({ name, exit, durationMs: 1 });

const PHASES = [
    { name: 'checks', parallel: true, tasks: [{ name: 'typecheck' }, { name: 'lint' }] },
    { name: 'build', parallel: false, tasks: [{ name: 'build' }] },
];

const runnerFor =
    (byPhase: Record<string, TaskResult[]>, ran: string[] = []) =>
    async (phase: { readonly name: string }): Promise<Map<string, TaskResult>> => {
        // Yield a microtask so the injected runner is genuinely asynchronous, as a spawned one is.
        await Promise.resolve();
        ran.push(phase.name);
        const results = byPhase[phase.name] ?? [];
        return new Map(results.map((entry) => [entry.name, entry]));
    };

describe('verify runner failure accounting (RISK-harness-gate-23)', () => {
    // RISK-harness-gate-23: one failed task beside passing tasks leaves the exit code 1, not 0.
    it('leaves the exit code 1 when a checks task fails beside passing tasks', async () => {
        const { results } = await runPhases(
            PHASES,
            runnerFor({
                checks: [result('typecheck', 0), result('lint', 1)],
                build: [result('build', 0)],
            }),
            true
        );

        expect(countFailures(results)).toBe(1);
        expect(exitCodeFor(countFailures(results))).toBe(1);
    });

    // RISK-harness-gate-23: a failed phase stops the later phases unless --keep-going is set.
    it('stops the later phases when a phase fails outside --keep-going', async () => {
        const ran: string[] = [];

        const outcome = await runPhases(
            PHASES,
            runnerFor({ checks: [result('typecheck', 1)] }, ran),
            false
        );

        expect(outcome.stoppedAt).toBe('checks');
        expect(ran).toStrictEqual(['checks']);
    });

    // RISK-harness-gate-23: the summary's count includes a failed task.
    it('counts the failed task in the summary count', async () => {
        const { results } = await runPhases(
            PHASES,
            runnerFor({
                checks: [result('typecheck', 0), result('lint', 1)],
                build: [result('build', 0)],
            }),
            true
        );

        expect(countFailures(results)).toBe(1);
        expect(results.map((entry) => entry.name)).toStrictEqual(['typecheck', 'lint', 'build']);
    });
});
