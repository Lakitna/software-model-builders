/**
`pnpm board stats` refuses an unexpected positional with the usage block: `runStats()` parses its
arguments and returns the refusal before it calls `readBoard()`, so the board is never read. That is
the one case this file holds, and the ordering is why the case needs no fixture — any working
directory proves the refusal.
*/
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../../../../harness/dist/cli.js', import.meta.url));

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
