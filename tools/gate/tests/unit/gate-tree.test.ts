/**
`tools/gate/src/gate-tree.ts`: the read-only tree inspector the Developer and Reviewer run to learn
the current `tree`, its tracked and untracked counts and the unstaged diff size, and — with
`--ticket <id>` — how the checkout today differs from that ticket's gate records and review
snapshot.

Every read is against a throwaway git repository, so the comparison uses the real `treeReport()`
maps. One CLI case spawns the built entry; the read-only case proves the command writes nothing and
takes no lock. RISK-tool-gate-21.
*/
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { readGitExact, treeReport } from '@repo/workspace-state';
import { renderTreeReport } from '../../src/gate-tree';

const SCRIPT = fileURLToPath(new URL('../../dist/gate-tree.js', import.meta.url));

const fixture = { directories: [] as string[] };

const git = (root: string, arguments_: string[]): string =>
    execFileSync('git', arguments_, { cwd: root, encoding: 'utf8' });

/**
A fresh repository with three tracked files (two text files and a `.gitignore` that keeps `tmp/`
out of the untracked list), one modified tracked file and one new untracked file.
*/
async function createRepository(): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'gate-tree-'));
    fixture.directories.push(root);
    git(root, ['init', '--quiet']);
    git(root, ['config', 'core.autocrlf', 'false']);
    await writeFile(path.join(root, '.gitignore'), 'tmp/\n');
    await writeFile(path.join(root, 'tracked-one.txt'), 'one\n');
    await writeFile(path.join(root, 'tracked-two.txt'), 'two\n');
    git(root, ['add', '.']);
    git(root, [
        '-c',
        'user.name=fixture',
        '-c',
        'user.email=fixture@example.com',
        'commit',
        '--quiet',
        '-m',
        'init',
    ]);
    await writeFile(path.join(root, 'tracked-two.txt'), 'two changed\n');
    await writeFile(path.join(root, 'untracked-new.txt'), 'new\n');
    return root;
}

/**
The bytes of every file under the given `tmp/` directories, keyed by repo-relative path, so a write
by the command is visible even when the content length is unchanged.
*/
function snapshotTemporaryTree(root: string): Record<string, string> {
    const files: Record<string, string> = {};
    const walk = (directory: string): void => {
        const entries = readdirSync(directory, { withFileTypes: true });
        for (const entry of entries) {
            const full = path.join(directory, entry.name);
            if (entry.isDirectory()) {
                walk(full);
            } else if (entry.isFile()) {
                files[path.relative(root, full)] = readFileSync(full).toString('base64');
            }
        }
    };
    for (const subdirectory of ['tmp/gate', 'tmp/review']) {
        const directory = path.join(root, subdirectory);
        if (existsSync(directory)) {
            walk(directory);
        }
    }
    return files;
}

afterEach(async () => {
    for (const directory of fixture.directories.splice(0)) {
        await rm(directory, { recursive: true, force: true });
    }
});

describe('renderTreeReport (RISK-tool-gate-21)', () => {
    it('prints the tree, both counts and the unstaged diff byte length', async () => {
        const root = await createRepository();
        const report = treeReport(root);
        const diffBytes = Buffer.byteLength(readGitExact(['diff'], root), 'utf8');

        const output = renderTreeReport({ root });

        expect(output).toContain(`tree: ${report.tree}`);
        expect(output).toContain(`tracked: ${String(Object.keys(report.treePaths).length)}`);
        expect(output).toContain(`untracked: ${String(Object.keys(report.untracked).length)}`);
        expect(output).toContain(`unstaged diff: ${String(diffBytes)} bytes`);
    });

    it('spawns the built entry and exits 0', async () => {
        const root = await createRepository();

        const result = spawnSync(process.execPath, [SCRIPT], { cwd: root, encoding: 'utf8' });

        expect(result.status).toBe(0);
        expect(result.stdout).toContain('tree:');
        expect(result.stderr).toBe('');
    });

    it('names the tracked and untracked paths that differ from a gate record', async () => {
        const root = await createRepository();
        const id = 'alpha-ticket';
        const directory = path.join(root, 'tmp', 'gate', id);
        await mkdir(directory, { recursive: true });
        await writeFile(
            path.join(directory, 'verify.exit.json'),
            JSON.stringify({
                gate: 'verify',
                ticket: id,
                exit: 0,
                startedAt: '2026-01-01T00:00:00.000Z',
                finishedAt: '2026-01-01T00:01:00.000Z',
                duration: '1s',
                tree: 'aaaa1111bbbb',
                treePaths: { 'tracked-two.txt': '000000000000' },
                untracked: { 'untracked-gone.txt': '111111111111' },
            })
        );

        const output = renderTreeReport({ root, ticket: id });

        expect(output).toContain(`artifact tmp/gate/${id}/verify.exit.json`);
        expect(output).toContain('tree: aaaa1111bbbb');
        expect(output).toContain('time: 2026-01-01T00:01:00.000Z');
        expect(output).toContain('tracked drift: tracked-two.txt');
        expect(output).toContain('untracked drift: untracked-new.txt');
        expect(output).toContain('untracked drift: untracked-gone.txt');
    });

    it('prints an absent record as absent', async () => {
        const root = await createRepository();

        const output = renderTreeReport({ root, ticket: 'beta-ticket' });

        expect(output).toContain('artifact tmp/gate/beta-ticket/verify.exit.json');
        expect(output).toContain('artifact tmp/review/beta-ticket/verified.json');
        expect(output).toContain('  absent');
    });

    it('prints a malformed record as unreadable', async () => {
        const root = await createRepository();
        const id = 'gamma-ticket';
        const directory = path.join(root, 'tmp', 'gate', id);
        await mkdir(directory, { recursive: true });
        await writeFile(path.join(directory, 'verify.exit.json'), 'not a json record\n');

        const output = renderTreeReport({ root, ticket: id });

        expect(output).toContain(`artifact tmp/gate/${id}/verify.exit.json`);
        expect(output).toContain('  unreadable');
    });

    it('prints the snapshot delta when verified.json is present', async () => {
        const root = await createRepository();
        const id = 'delta-ticket';
        const directory = path.join(root, 'tmp', 'review', id);
        await mkdir(directory, { recursive: true });
        await writeFile(
            path.join(directory, 'verified.json'),
            JSON.stringify({
                ticket: id,
                tree: 'cccc2222dddd',
                treePaths: { 'tracked-one.txt': '000000000000' },
                untracked: {},
                verified: ['tracked-one.txt'],
                verdictTime: '2026-01-02T00:00:00.000Z',
            })
        );

        const output = renderTreeReport({ root, ticket: id });

        expect(output).toContain(`artifact tmp/review/${id}/verified.json`);
        expect(output).toContain('tree: cccc2222dddd');
        expect(output).toContain('time: 2026-01-02T00:00:00.000Z');
        expect(output).toContain('tracked drift: tracked-one.txt');
    });

    it('writes nothing and takes no lock', async () => {
        const root = await createRepository();
        const id = 'epsilon-ticket';
        const recordDirectory = path.join(root, 'tmp', 'gate', id);
        const reviewDirectory = path.join(root, 'tmp', 'review', id);
        await mkdir(recordDirectory, { recursive: true });
        await mkdir(reviewDirectory, { recursive: true });
        await writeFile(
            path.join(recordDirectory, 'verify.exit.json'),
            JSON.stringify({
                gate: 'verify',
                ticket: id,
                exit: 0,
                duration: '1s',
                tree: 'eeee3333ffff',
                treePaths: { 'tracked-one.txt': '000000000000' },
                untracked: {},
            })
        );
        await writeFile(
            path.join(reviewDirectory, 'verified.json'),
            JSON.stringify({ ticket: id, treePaths: {}, untracked: {} })
        );
        const before = snapshotTemporaryTree(root);
        const statusBefore = git(root, ['status', '--short']);

        renderTreeReport({ root, ticket: id });

        expect(snapshotTemporaryTree(root)).toStrictEqual(before);
        expect(git(root, ['status', '--short'])).toBe(statusBefore);
        expect(existsSync(path.join(root, 'tmp', 'gate', 'gate.lock'))).toBe(false);
        const source = readFileSync(new URL('../../src/gate-tree.ts', import.meta.url), 'utf8');
        expect(source).not.toContain('runGate');
        expect(source).not.toContain('acquireGateLock');
    });
});
