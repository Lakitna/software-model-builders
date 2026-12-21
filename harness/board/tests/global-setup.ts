/**
Builds the compiled board CLI once before any spec runs. The `kanban-*.test.ts` specs spawn
`harness/dist/cli.js`; the suite runs spec files serially, so `board-script.test.ts`'s `pnpm board`
launch cases that rebuild the entry never overlap another spec's spawn.
*/
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { expect } from 'vitest';

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url));

export default function setup(): void {
    const result = spawnSync('pnpm', ['--filter', '@repo/harness-board', 'run', 'build:cli'], {
        cwd: REPO_ROOT,
        shell: process.platform === 'win32',
        encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
}
