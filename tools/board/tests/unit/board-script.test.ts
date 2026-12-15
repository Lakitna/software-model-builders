/**
`pnpm board` runs the compiled CLI from the shared `tools/dist/` folder, never a `.ts` source. The
root `board` script builds the tool's one entry with its scoped `build:cli` and then runs it; board
has no bare `build` script, so `build:tools`'s `pnpm -r --filter "./tools/*" build` skips it. The
scoped build targets `TOOLS_OUT_DIR` with no clean, so a board call beside a live gate cannot lose
its entry.

No `RISK-*` citation: no ledger row exists for this failure (the gap is recorded in the Result).
*/
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const PACKAGE = fileURLToPath(new URL('../../../../package.json', import.meta.url));
const TOOL_PACKAGE = fileURLToPath(new URL('../../package.json', import.meta.url));
const TSDOWN_CONFIG = fileURLToPath(new URL('../../tsdown.config.ts', import.meta.url));
const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

/**
Fixture roots are removed after each test; an object keeps the hook's writes out of module state.
*/
const fixture = { roots: [] as string[] };

function readScripts(manifest: unknown): Record<string, string> {
    const scripts: Record<string, string> = {};
    if (typeof manifest !== 'object' || manifest === null || !('scripts' in manifest)) {
        return scripts;
    }
    const candidate: unknown = manifest.scripts;
    if (typeof candidate !== 'object' || candidate === null) {
        return scripts;
    }
    for (const [name, command] of Object.entries(candidate)) {
        if (typeof command === 'string') {
            scripts[name] = command;
        }
    }
    return scripts;
}

async function readManifest(file: string): Promise<unknown> {
    return JSON.parse(await readFile(file, 'utf8')) as unknown;
}

async function makeFixture(id: string, status: string): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'board-script-'));
    fixture.roots.push(root);
    const ticket = [
        '---',
        `id: "${id}"`,
        `status: "${status}"`,
        'priority: "medium"',
        'assignee: null',
        'dueDate: null',
        'created: "2026-12-08T00:00:00.000Z"',
        'modified: "2026-12-08T00:00:00.000Z"',
        'completedAt: null',
        'labels: []',
        'order: "a00"',
        '---',
        '',
        `# ${id}`,
        '',
    ].join('\n');
    await writeFile(path.join(root, `${id}.md`), ticket);
    return root;
}

// Knip resolves `pnpm` script names against the test's own package manifest, so a literal `'board'`
// here reads as an unlisted binary instead of the root script; the constant keeps the invocation
// correct without the false positive.
const BOARD_SCRIPT = 'board';

function runBoard(arguments_: readonly string[]) {
    return spawnSync('pnpm', [BOARD_SCRIPT, ...arguments_], {
        cwd: REPO_ROOT,
        shell: process.platform === 'win32',
        encoding: 'utf8',
        timeout: 60_000,
    });
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

describe('pnpm board launch', () => {
    it('runs the compiled CLI from the shared folder, not a `.ts` source', async () => {
        const command = readScripts(await readManifest(PACKAGE)).board;

        expect(command).toContain('node tools/dist/cli.js');
        expect(command).not.toMatch(/\.ts\b/u);
        expect(command).not.toContain('build:tools');
        expect(command).toContain('pnpm --filter @repo/tool-board run build:cli');
    });

    it('the board config targets tools/dist without a clean', async () => {
        const scripts = readScripts(await readManifest(TOOL_PACKAGE));
        const config = await readFile(TSDOWN_CONFIG, 'utf8');

        expect(config).toContain("cli: 'src/cli.ts'");
        expect(config).toContain('outDir: TOOLS_OUT_DIR');
        expect(config).not.toMatch(/clean\s*:\s*true/u);
        expect(config).not.toContain('dist-wait');
        expect(config.match(/'src\/[^']+\.ts'/gu)).toHaveLength(1);
        expect(scripts.build).toBeUndefined();
        expect(scripts['build:cli']).toBe('tsdown');
        expect(Object.keys(scripts).filter((name) => name.startsWith('build'))).toEqual([
            'build:cli',
        ]);
    });

    it("the gate's `build:tools` never targets the board output", async () => {
        const rootScripts = readScripts(await readManifest(PACKAGE));
        const boardScripts = readScripts(await readManifest(TOOL_PACKAGE));

        expect(rootScripts['build:tools']).toBe('pnpm -r --filter "./tools/*" build');
        expect(boardScripts.build).toBeUndefined();
    });

    it('lists under the new root command', async () => {
        const root = await makeFixture('fixture-list', 'todo');

        const result = runBoard(['list', root, '--stage', 'todo']);

        expect(result.status).toBe(0);
        expect(result.stdout).toContain('fixture-list');
    }, 60_000);

    it('dispatches `--help` and `move` through the compiled CLI', async () => {
        const help = runBoard(['--help']);
        expect(help.status).toBe(0);
        expect(help.stdout).toContain('Commands:');

        const root = await makeFixture('fixture-move', 'to-analyze');
        const move = runBoard(['move', 'fixture-move', 'todo', '--dir', root]);
        expect(move.status).toBe(0);
        const moved = await readFile(path.join(root, 'fixture-move.md'), 'utf8');
        expect(moved).toContain('status: "todo"');
    }, 60_000);
});
