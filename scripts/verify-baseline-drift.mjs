/**
Fail the gate when a committed visual baseline moved without an intentional reseed.

The one invocation is `agent_memory/tests.md`'s ("The baseline-drift check ends in a file segment"),
the wildcarded baseline pathspec on `git status --short`. A wildcarded pathspec must end in
`/*` or `/**`, or it matches no tracked file and a moved baseline prints nothing. Any printed path
means a baseline moved; unless `GATE_BASELINE_RESEED=1` is set, that is exit 1, because a
behaviour-preserving change that moves pixels has failed whatever the tests say. With the explicit
flag — the only reseed signal, never an inference from the diff — the moved paths are listed and the
gate passes.

Usage: node scripts/verify-baseline-drift.mjs
       GATE_BASELINE_RESEED=1 node scripts/verify-baseline-drift.mjs
*/
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const RESEED_VARIABLE = 'GATE_BASELINE_RESEED';

/**
The pathspec from `agent_memory/tests.md`, passed to git as one argument (git expands the
wildcards, not the shell), so the trailing `/**` that reaches the committed PNGs is preserved.
*/
export const PATHSPEC = 'apps/*/tests/e2e/__screenshots__/**';

/**
Decide the task's exit from `git status --short` output and the environment. Pure so
`tests/workspace/verify-baseline-drift.test.ts` can pin both branches without moving a real
baseline; `environment` defaults to the process's so the script and the test read one signal.
*/
export const evaluateBaselineDrift = (statusOutput, environment = process.env) => {
    const moved = statusOutput
        .split('\n')
        .map((line) => line.trimEnd())
        .filter((line) => line !== '');
    if (moved.length === 0) {
        return { exitCode: 0, moved, reseeded: false };
    }
    const isReseeded = environment[RESEED_VARIABLE] === '1';
    return { exitCode: isReseeded ? 0 : 1, moved, reseeded: isReseeded };
};

const readStatus = () =>
    execFileSync('git', ['status', '--short', '--', PATHSPEC], { encoding: 'utf8' });

const main = () => {
    const { exitCode, moved, reseeded } = evaluateBaselineDrift(readStatus());
    for (const line of moved) {
        console.log(line);
    }
    if (!reseeded && moved.length > 0) {
        console.error(
            `\n${String(moved.length)} baseline path(s) moved; reseed only if this ticket intends it (${RESEED_VARIABLE}=1).`
        );
    }
    process.exitCode = exitCode;
};

// A module import must not run the gate; only the entry point does.
if (process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url) {
    main();
}
