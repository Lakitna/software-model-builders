/**
`pnpm board stats` is the read-only process report over `done/` and `tmp/gate/`: tickets per
`size:*` label with the mean gate wall-clock of the records that exist, the `## Dev lead review`
heading count as a histogram, the merge count and the members it retired, and the `FLAKY_TEST.md`
rows. A superseded member is a retired merge member, not a delivered ticket; a missing gate record is
a gap beside the mean, never a zero sample.
*/
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../../src/cli.ts', import.meta.url));

function runStats(
    root: string,
    ...arguments_: string[]
): {
    exit: number | null;
    output: string;
} {
    const result = spawnSync(process.execPath, [SCRIPT, 'stats', '--dir', 'board', ...arguments_], {
        cwd: root,
        encoding: 'utf8',
    });
    return { exit: result.status, output: result.stdout + result.stderr };
}

describe('pnpm board stats (RISK-55)', () => {
    it('refuses an unexpected positional with the usage block (RISK-55)', () => {
        // The report refuses an unexpected positional before it reads the board, so no fixture is
        // needed: any working directory proves the usage refusal.
        const { exit, output } = runStats(tmpdir(), 'extra');

        expect(exit).toBe(1);
        expect(output).toContain('Unexpected argument "extra".');
        expect(output).toContain('Usage:');
    });
});
