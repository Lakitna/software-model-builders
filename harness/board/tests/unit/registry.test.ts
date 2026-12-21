/**
 * The command registry: unknown commands exit 2, `--help` exits 0, and a registered command is
 * reachable through the dispatcher. RISK-harness-board-15 / RISK-harness-board-16.
 */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { runCli, type CliIo } from '../../src/cli.ts';

const fixture = { roots: [] as string[] };

interface Capture {
    readonly io: CliIo;
    readonly output: () => string;
}

function capture(): Capture {
    const lines: string[] = [];
    return {
        io: {
            out: (line) => {
                lines.push(line);
            },
            err: (line) => {
                lines.push(line);
            },
        },
        output: () => lines.join('\n'),
    };
}

async function makeFixture(files: Record<string, string>): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'board-registry-'));
    fixture.roots.push(root);
    for (const [relativePath, content] of Object.entries(files)) {
        const absolute = path.join(root, relativePath);
        await mkdir(path.dirname(absolute), { recursive: true });
        await writeFile(absolute, content);
    }
    return root;
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

const LISTED = [
    '---',
    'id: "listed-00f2f7abf2"',
    'status: "todo"',
    'priority: "medium"',
    'assignee: null',
    'dueDate: null',
    'created: "2026-12-08T00:00:00.000Z"',
    'modified: "2026-12-08T00:00:00.000Z"',
    'completedAt: null',
    'labels: ["size:l"]',
    'order: "a02"',
    '---',
    '',
    '# Listed',
    '',
].join('\n');

describe('the board command registry (RISK-harness-board-15 / RISK-harness-board-16)', () => {
    it('exits 2 and names the command it cannot dispatch', () => {
        const { io, output } = capture();

        const exit = runCli(['bogus'], io);

        expect(exit).toBe(2);
        expect(output()).toContain('Unknown command "bogus"');
    });

    it('exits 0 for --help and lists the registered commands', () => {
        const { io, output } = capture();

        const exit = runCli(['--help'], io);

        expect(exit).toBe(0);
        expect(output()).toContain('Commands:');
        expect(output()).toContain('list');
    });

    it('reaches the list command through the dispatcher', async () => {
        const root = await makeFixture({ 'board/listed-00f2f7abf2.md': LISTED });
        const { io, output } = capture();

        const exit = runCli(['list', path.join(root, 'board'), '--stage', 'todo'], io);

        expect(exit).toBe(0);
        expect(output()).toContain('listed-00f2f7abf2');
    });
});
