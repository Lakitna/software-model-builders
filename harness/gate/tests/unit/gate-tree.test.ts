/**
`harness/gate/src/gate-tree.ts`: the read-only tree inspector the Developer and Reviewer run to learn
the current `tree`, its tracked and untracked counts and the unstaged diff size, and — with
`--ticket <id>` — how the checkout today differs from that ticket's gate records and review
snapshot.

Every read is against a throwaway git repository, so the comparison uses the real `treeReport()`
maps. One CLI case spawns the built entry; the read-only case proves the command writes nothing and
takes no lock. RISK-harness-gate-21.
*/
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { TestContext } from 'vitest';

import { describe, expect, it } from 'vitest';

import { readGitExact, treeReport } from '@repo/harness-workspace-state';
import { renderTreeReport } from '../../src/gate-tree';

const SCRIPT = fileURLToPath(new URL('../../../dist/gate-tree.js', import.meta.url));

const git = (root: string, arguments_: string[]): string =>
    execFileSync('git', arguments_, { cwd: root, encoding: 'utf8' });

const gitAsync = async (root: string, arguments_: string[]): Promise<void> => {
    await new Promise<void>((resolve, reject) => {
        execFile('git', arguments_, { cwd: root, encoding: 'utf8' }, (error) => {
            if (error) {
                reject(new Error(error.message));
            } else {
                resolve();
            }
        });
    });
};

/**
A fresh repository with three tracked files (two text files and a `.gitignore` that keeps `tmp/`
out of the untracked list), one modified tracked file and one new untracked file.
*/
async function createRepository(context: TestContext): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'gate-tree-'));
    context.onTestFinished(async () => {
        await rm(root, { recursive: true, force: true });
    });
    await gitAsync(root, ['init', '--quiet']);
    await gitAsync(root, ['config', 'core.autocrlf', 'false']);
    await writeFile(path.join(root, '.gitignore'), 'tmp/\n.devtool/\n');
    await writeFile(path.join(root, 'tracked-one.txt'), 'one\n');
    await writeFile(path.join(root, 'tracked-two.txt'), 'two\n');
    await gitAsync(root, ['add', '.']);
    await gitAsync(root, [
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

/**
 The `attribution:` line the report prints immediately after the named drift line, so a case can
 assert on one path's class without another drifted path's line in the way.
 */
function attributionFor(output: string, driftLine: string): string {
    const lines = output.split('\n');
    const index = lines.indexOf(driftLine);
    if (index === -1) {
        throw new Error(`the report does not name ${driftLine}`);
    }
    return lines[index + 1] ?? '';
}

async function setMtime(file: string, iso: string): Promise<void> {
    const time = new Date(iso);
    await utimes(file, time, time);
}

describe.concurrent('renderTreeReport (RISK-harness-gate-21)', () => {
    it('prints the tree, both counts and the unstaged diff byte length', async (context) => {
        const root = await createRepository(context);
        const report = treeReport(root);
        const diffBytes = Buffer.byteLength(readGitExact(['diff'], root), 'utf8');

        const output = renderTreeReport({ root });

        expect(output).toContain(`tree: ${report.tree}`);
        expect(output).toContain(`tracked: ${String(Object.keys(report.treePaths).length)}`);
        expect(output).toContain(`untracked: ${String(Object.keys(report.untracked).length)}`);
        expect(output).toContain(`unstaged diff: ${String(diffBytes)} bytes`);
    });

    it('default output names each drift and counts it without the full maps', async (context) => {
        const root = await createRepository(context);
        const id = 'zeta-ticket';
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
                untracked: { 'untracked-new.txt': '111111111111' },
            })
        );

        const output = renderTreeReport({ root, ticket: id });

        expect(output).toContain('drift: 2');
        expect(output).toContain('tracked drift: tracked-two.txt');
        expect(output).toContain('untracked drift: untracked-new.txt');
        expect(output).not.toContain('"treePaths": {');
    });

    it('spawns the built entry and exits 0', async (context) => {
        const root = await createRepository(context);

        const result = spawnSync(process.execPath, [SCRIPT], { cwd: root, encoding: 'utf8' });

        expect(result.status).toBe(0);
        expect(result.stdout).toContain('tree:');
        expect(result.stdout).not.toContain('"treePaths": {');
        expect(result.stderr).toBe('');
    });

    it('a drifted record exits with the drift code', async (context) => {
        const root = await createRepository(context);
        const id = 'drift-exit-ticket';
        const directory = path.join(root, 'tmp', 'gate', id);
        await mkdir(directory, { recursive: true });
        const report = treeReport(root);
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
                untracked: report.untracked,
            })
        );

        const result = spawnSync(process.execPath, [SCRIPT, '--ticket', id], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toBe('');
        expect(result.stdout).toContain('tracked drift: tracked-two.txt');
    });

    it('a first review exits with the no-snapshot code', async (context) => {
        const root = await createRepository(context);
        const id = 'first-review-exit-ticket';
        const directory = path.join(root, 'tmp', 'gate', id);
        await mkdir(directory, { recursive: true });
        const report = treeReport(root);
        await writeFile(
            path.join(directory, 'verify.exit.json'),
            JSON.stringify({
                gate: 'verify',
                ticket: id,
                exit: 0,
                startedAt: '2026-01-01T00:00:00.000Z',
                finishedAt: '2026-01-01T00:01:00.000Z',
                duration: '1s',
                tree: report.tree,
                treePaths: report.treePaths,
                untracked: report.untracked,
            })
        );

        const result = spawnSync(process.execPath, [SCRIPT, '--ticket', id], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(3);
        expect(result.stderr).toBe('');
        expect(result.stdout).toContain('no snapshot yet — first review');
    });

    it('an unreadable snapshot exits with its own code', async (context) => {
        const root = await createRepository(context);
        const id = 'unreadable-snapshot-exit-ticket';
        const recordDirectory = path.join(root, 'tmp', 'gate', id);
        const reviewDirectory = path.join(root, 'tmp', 'review', id);
        await mkdir(recordDirectory, { recursive: true });
        await mkdir(reviewDirectory, { recursive: true });
        const report = treeReport(root);
        await writeFile(
            path.join(recordDirectory, 'verify.exit.json'),
            JSON.stringify({
                gate: 'verify',
                ticket: id,
                exit: 0,
                startedAt: '2026-01-01T00:00:00.000Z',
                finishedAt: '2026-01-01T00:01:00.000Z',
                duration: '1s',
                tree: report.tree,
                treePaths: report.treePaths,
                untracked: report.untracked,
            })
        );
        await writeFile(path.join(reviewDirectory, 'verified.json'), 'not a json snapshot\n');

        const result = spawnSync(process.execPath, [SCRIPT, '--ticket', id], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(4);
        expect(result.stderr).toBe('');
        expect(result.stdout).toContain('  unreadable');
    });

    it('an unreadable record exits with its own code', async (context) => {
        const root = await createRepository(context);
        const id = 'unreadable-record-exit-ticket';
        const directory = path.join(root, 'tmp', 'gate', id);
        await mkdir(directory, { recursive: true });
        await writeFile(path.join(directory, 'verify.exit.json'), 'not a json record\n');

        const result = spawnSync(process.execPath, [SCRIPT, '--ticket', id], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(4);
        expect(result.stderr).toBe('');
        expect(result.stdout).toContain('  unreadable');
        expect(result.stdout).toContain('no snapshot yet — first review');
    });

    it('a drift finding outranks an unreadable artifact', async (context) => {
        const root = await createRepository(context);
        const id = 'drift-over-unreadable-ticket';
        const recordDirectory = path.join(root, 'tmp', 'gate', id);
        const reviewDirectory = path.join(root, 'tmp', 'review', id);
        await mkdir(recordDirectory, { recursive: true });
        await mkdir(reviewDirectory, { recursive: true });
        const report = treeReport(root);
        await writeFile(
            path.join(recordDirectory, 'verify.exit.json'),
            JSON.stringify({
                gate: 'verify',
                ticket: id,
                exit: 0,
                startedAt: '2026-01-01T00:00:00.000Z',
                finishedAt: '2026-01-01T00:01:00.000Z',
                duration: '1s',
                tree: 'aaaa1111bbbb',
                treePaths: { 'tracked-two.txt': '000000000000' },
                untracked: report.untracked,
            })
        );
        await writeFile(path.join(reviewDirectory, 'verified.json'), 'not a json snapshot\n');

        const result = spawnSync(process.execPath, [SCRIPT, '--ticket', id], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toBe('');
        expect(result.stdout).toContain('tracked drift: tracked-two.txt');
    });

    it('--json --ticket keeps the no-snapshot code for a first review', async (context) => {
        const root = await createRepository(context);
        const id = 'json-first-review-ticket';
        const directory = path.join(root, 'tmp', 'gate', id);
        await mkdir(directory, { recursive: true });
        const report = treeReport(root);
        await writeFile(
            path.join(directory, 'verify.exit.json'),
            JSON.stringify({
                gate: 'verify',
                ticket: id,
                exit: 0,
                startedAt: '2026-01-01T00:00:00.000Z',
                finishedAt: '2026-01-01T00:01:00.000Z',
                duration: '1s',
                tree: report.tree,
                treePaths: report.treePaths,
                untracked: report.untracked,
            })
        );

        const result = spawnSync(process.execPath, [SCRIPT, '--json', '--ticket', id], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(3);
        expect(result.stderr).toBe('');
        JSON.parse(result.stdout);
    });

    it('--json --ticket keeps the drift code for a drifted record', async (context) => {
        const root = await createRepository(context);
        const id = 'json-drift-ticket';
        const directory = path.join(root, 'tmp', 'gate', id);
        await mkdir(directory, { recursive: true });
        const report = treeReport(root);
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
                untracked: report.untracked,
            })
        );

        const result = spawnSync(process.execPath, [SCRIPT, '--json', '--ticket', id], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toBe('');
        JSON.parse(result.stdout);
    });

    it('a matching record and snapshot exit clean with drift: none', async (context) => {
        const root = await createRepository(context);
        const id = 'clean-exit-ticket';
        const report = treeReport(root);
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
                startedAt: '2026-01-01T00:00:00.000Z',
                finishedAt: '2026-01-01T00:01:00.000Z',
                duration: '1s',
                tree: report.tree,
                treePaths: report.treePaths,
                untracked: report.untracked,
            })
        );
        await writeFile(
            path.join(reviewDirectory, 'verified.json'),
            JSON.stringify({
                ticket: id,
                tree: report.tree,
                treePaths: report.treePaths,
                untracked: report.untracked,
                verdictTime: '2026-01-02T00:00:00.000Z',
            })
        );

        const result = spawnSync(process.execPath, [SCRIPT, '--ticket', id], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(0);
        expect(result.stderr).toBe('');
        expect(result.stdout).toContain('drift: none');
        expect(result.stdout).not.toContain('attribution:');
    });

    it('the usage line names every exit code after an unknown flag', async (context) => {
        const root = await createRepository(context);

        const result = spawnSync(process.execPath, [SCRIPT, '--unknown'], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(2);
        expect(result.stderr).toContain('exit 0');
        expect(result.stderr).toContain('1 drift');
        expect(result.stderr).toContain('2 usage');
        expect(result.stderr).toContain('3 no snapshot yet');
        expect(result.stderr).toContain('4 unreadable');
        expect(result.stderr).toContain('--json does not change the code');
    });

    it('--verbose prints the full maps beside the summary', async (context) => {
        const root = await createRepository(context);

        const result = spawnSync(process.execPath, [SCRIPT, '--verbose'], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(0);
        expect(result.stderr).toBe('');
        expect(result.stdout).toContain('tree:');
        expect(result.stdout).toContain('current:');
        expect(result.stdout).toContain('"treePaths": {');
    });

    it('--json prints only the snapshot object and parses', async (context) => {
        const root = await createRepository(context);

        const result = spawnSync(process.execPath, [SCRIPT, '--json'], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(0);
        expect(result.stderr).toBe('');
        const parsed: unknown = JSON.parse(result.stdout);
        if (parsed === null || typeof parsed !== 'object') {
            throw new Error('--json did not print a JSON object');
        }
        expect(
            Object.keys(parsed).toSorted((left, right) => left.localeCompare(right))
        ).toStrictEqual(['tree', 'treePaths', 'untracked']);

        const both = spawnSync(process.execPath, [SCRIPT, '--json', '--verbose'], {
            cwd: root,
            encoding: 'utf8',
        });
        expect(both.status).toBe(2);
        expect(both.stderr).toContain('mutually exclusive');
    });

    it('names the tracked and untracked paths that differ from a gate record', async (context) => {
        const root = await createRepository(context);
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

    it('prints an absent record as absent', async (context) => {
        const root = await createRepository(context);

        const output = renderTreeReport({ root, ticket: 'beta-ticket' });

        expect(output).toContain('artifact tmp/gate/beta-ticket/verify.exit.json');
        expect(output).toContain('artifact tmp/review/beta-ticket/verified.json');
        expect(output).toContain('  absent');
    });

    it('a first review names the absent snapshot instead of a bare absent', async (context) => {
        const root = await createRepository(context);
        const id = 'first-review-ticket';

        const output = renderTreeReport({ root, ticket: id });

        const lines = output.split('\n');
        const labelIndex = lines.findIndex((line) => line.includes('no snapshot yet'));
        const snapshotIndex = lines.indexOf(`artifact tmp/review/${id}/verified.json`);
        expect(snapshotIndex).toBeGreaterThan(-1);
        expect(labelIndex).toBe(snapshotIndex + 1);
        expect(lines[labelIndex]).toBe('  no snapshot yet — first review');
        expect(lines.filter((line) => line === '  absent')).toHaveLength(2);
    });

    it('prints a malformed record as unreadable', async (context) => {
        const root = await createRepository(context);
        const id = 'gamma-ticket';
        const directory = path.join(root, 'tmp', 'gate', id);
        await mkdir(directory, { recursive: true });
        await writeFile(path.join(directory, 'verify.exit.json'), 'not a json record\n');

        const output = renderTreeReport({ root, ticket: id });

        expect(output).toContain(`artifact tmp/gate/${id}/verify.exit.json`);
        expect(output).toContain('  unreadable');
    });

    it('prints the snapshot delta when verified.json is present', async (context) => {
        const root = await createRepository(context);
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

    it('a ticket Work path is attributed ticket-path', async (context) => {
        const root = await createRepository(context);
        const id = 'attributed-ticket';
        const recordDirectory = path.join(root, 'tmp', 'gate', id);
        const boardDirectory = path.join(root, '.devtool', 'features');
        await mkdir(recordDirectory, { recursive: true });
        await mkdir(boardDirectory, { recursive: true });
        await writeFile(
            path.join(boardDirectory, `${id}.md`),
            `# ticket\n\n## Work\n\n- Edit \`tracked-two.txt\`.\n`
        );
        await writeFile(
            path.join(recordDirectory, 'verify.exit.json'),
            JSON.stringify({
                gate: 'verify',
                ticket: id,
                exit: 0,
                startedAt: '2026-01-01T00:00:00.000Z',
                finishedAt: '2026-01-01T00:01:00.000Z',
                duration: '1s',
                tree: 'aaaa1111bbbb',
                treePaths: { 'tracked-two.txt': '000000000000' },
                untracked: {},
            })
        );
        await setMtime(path.join(root, 'tracked-two.txt'), '2026-06-01T00:00:00.000Z');

        const output = renderTreeReport({ root, ticket: id });
        const attribution = attributionFor(output, '  tracked drift: tracked-two.txt');

        expect(attribution).toContain('attribution: ticket-path');
        expect(attribution).toContain('mtime: 2026-06-01T00:00:00.000Z');
        expect(attribution).toContain('reference: startedAt 2026-01-01T00:00:00.000Z');
    });

    it('a path written after the record is sibling-post-record', async (context) => {
        const root = await createRepository(context);
        const id = 'post-record-ticket';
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
                untracked: {},
            })
        );
        await setMtime(path.join(root, 'tracked-two.txt'), '2026-06-01T00:00:00.000Z');

        const output = renderTreeReport({ root, ticket: id });
        const attribution = attributionFor(output, '  tracked drift: tracked-two.txt');

        expect(attribution).toContain('attribution: sibling-post-record');
        expect(attribution).toContain('mtime: 2026-06-01T00:00:00.000Z');
        expect(attribution).toContain('reference: startedAt 2026-01-01T00:00:00.000Z');
    });

    it('a path older than the record is sibling-pre-record', async (context) => {
        const root = await createRepository(context);
        const id = 'pre-record-ticket';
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
                untracked: {},
            })
        );
        await setMtime(path.join(root, 'tracked-two.txt'), '2025-06-01T00:00:00.000Z');

        const output = renderTreeReport({ root, ticket: id });
        const attribution = attributionFor(output, '  tracked drift: tracked-two.txt');

        expect(attribution).toContain('attribution: sibling-pre-record');
        expect(attribution).toContain('mtime: 2025-06-01T00:00:00.000Z');
        expect(attribution).toContain('reference: startedAt 2026-01-01T00:00:00.000Z');
    });

    it('a deleted path prints mtime absent', async (context) => {
        const root = await createRepository(context);
        const id = 'deleted-path-ticket';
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
                treePaths: { 'gone.txt': '000000000000' },
                untracked: {},
            })
        );

        const output = renderTreeReport({ root, ticket: id });
        const attribution = attributionFor(output, '  tracked drift: gone.txt');

        expect(attribution).toContain('mtime: absent');
        expect(attribution).not.toContain('ticket-path');
        expect(attribution).not.toContain('sibling-');
    });

    it('a present snapshot attributes against its verdictTime', async (context) => {
        const root = await createRepository(context);
        const id = 'snapshot-attribution-ticket';
        const directory = path.join(root, 'tmp', 'review', id);
        await mkdir(directory, { recursive: true });
        await writeFile(
            path.join(directory, 'verified.json'),
            JSON.stringify({
                ticket: id,
                tree: 'cccc2222dddd',
                treePaths: { 'tracked-two.txt': '000000000000' },
                untracked: {},
                verdictTime: '2026-02-01T00:00:00.000Z',
            })
        );
        await setMtime(path.join(root, 'tracked-two.txt'), '2026-06-01T00:00:00.000Z');

        const output = renderTreeReport({ root, ticket: id });
        const attribution = attributionFor(output, '  tracked drift: tracked-two.txt');

        expect(attribution).toContain('attribution: sibling-post-record');
        expect(attribution).toContain('mtime: 2026-06-01T00:00:00.000Z');
        expect(attribution).toContain('reference: verdictTime 2026-02-01T00:00:00.000Z');
    });

    it('writes nothing and takes no lock', async (context) => {
        const root = await createRepository(context);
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
        renderTreeReport({ root, ticket: id, isVerbose: true });

        expect(snapshotTemporaryTree(root)).toStrictEqual(before);
        expect(git(root, ['status', '--short'])).toBe(statusBefore);
        expect(existsSync(path.join(root, 'tmp', 'gate', 'gate.lock'))).toBe(false);
        const source = readFileSync(new URL('../../src/gate-tree.ts', import.meta.url), 'utf8');
        expect(source).not.toContain('runGate');
        expect(source).not.toContain('acquireGateLock');
    });
});

/**
The content half: a ticket's `verify` task rows and exits, a red task's failing line, and the `test`
gate's totals and titles. Every fixture record proves the checkout it was written on, so the content
cases do not also carry drift. RISK-harness-gate-21.
*/
const matchingRecord = (
    root: string,
    id: string,
    gate: string,
    exit: number
): Record<string, unknown> => {
    const report = treeReport(root);
    return {
        gate,
        ticket: id,
        exit,
        startedAt: '2026-01-01T00:00:00.000Z',
        finishedAt: '2026-01-01T00:01:00.000Z',
        duration: '1s',
        tree: report.tree,
        treePaths: report.treePaths,
        untracked: report.untracked,
    };
};

const writeRecordFile = async (
    root: string,
    id: string,
    gate: string,
    exit: number
): Promise<string> => {
    const directory = path.join(root, 'tmp', 'gate', id);
    await mkdir(directory, { recursive: true });
    await writeFile(
        path.join(directory, `${gate}.exit.json`),
        JSON.stringify(matchingRecord(root, id, gate, exit))
    );
    return directory;
};

describe.concurrent('content block (RISK-harness-gate-21)', () => {
    it('renders task exits, the firstFillTab reason and the summed test totals', async (context) => {
        const root = await createRepository(context);
        const id = 'content-ticket';
        const directory = await writeRecordFile(root, id, 'verify', 1);
        await writeRecordFile(root, id, 'test', 0);
        await mkdir(path.join(directory, 'verify-parallel'), { recursive: true });
        await writeFile(
            path.join(directory, 'verify.log'),
            [
                'verify summary',
                '  deadcode               7s  FAILED (exit 1)',
                '  format:check           9s  ok',
                '',
            ].join('\n')
        );
        await writeFile(
            path.join(directory, 'verify-parallel', 'deadcode.log'),
            [
                '$ knip',
                'Unused exports (1)',
                'firstFillTab  packages/alpha/src/example.ts:26:10',
                '[ELIFECYCLE] Command failed with exit code 1.',
            ].join('\n')
        );
        await writeFile(
            path.join(directory, 'test.log'),
            [
                ' Test Files  1 failed (1)',
                '      Tests  2 passed (2)',
                '  1 failed (0.1s)',
                ' FAIL  tests/example.test.ts > suite > fails here',
            ].join('\n')
        );

        const output = renderTreeReport({ root, ticket: id });

        expect(output).toContain('verify: exit 1');
        expect(output).toContain('deadcode');
        expect(output).toContain('FAILED (exit 1)');
        expect(output).toContain('format:check');
        expect(output).toContain('reason: firstFillTab  packages/alpha/src/example.ts:26:10');
        expect(output).not.toContain('reason: Unused exports (1)');
        expect(output).toContain('test: exit 0');
        expect(output).toContain('passed: 2');
        expect(output).toContain('failed: 1');
        expect(output).toContain('failure: tests/example.test.ts > suite > fails here');
    });

    it('prefers a real path:line over a dotted host:port in a red task log', async (context) => {
        const root = await createRepository(context);
        const id = 'content-host-port-ticket';
        const directory = await writeRecordFile(root, id, 'verify', 1);
        await mkdir(path.join(directory, 'verify-parallel'), { recursive: true });
        await writeFile(
            path.join(directory, 'verify.log'),
            ['verify summary', '  deadcode               7s  FAILED (exit 1)', ''].join('\n')
        );
        await writeFile(
            path.join(directory, 'verify-parallel', 'deadcode.log'),
            [
                'Server listening on https://example.com:3000',
                'firstFillTab  packages/alpha/src/example.ts:26:10',
                '[ELIFECYCLE] Command failed with exit code 1.',
            ].join('\n')
        );

        const output = renderTreeReport({ root, ticket: id });

        expect(output).toContain('reason: firstFillTab  packages/alpha/src/example.ts:26:10');
        expect(output).not.toContain('reason: Server listening on https://example.com:3000');
    });

    it('reads a bare file.ts:12 as a path:line reason', async (context) => {
        const root = await createRepository(context);
        const id = 'content-bare-path-ticket';
        const directory = await writeRecordFile(root, id, 'verify', 1);
        await mkdir(path.join(directory, 'verify-parallel'), { recursive: true });
        await writeFile(
            path.join(directory, 'verify.log'),
            ['verify summary', '  deadcode               7s  FAILED (exit 1)', ''].join('\n')
        );
        await writeFile(
            path.join(directory, 'verify-parallel', 'deadcode.log'),
            [
                'Unused exports (1)',
                'file.ts:12',
                '[ELIFECYCLE] Command failed with exit code 1.',
            ].join('\n')
        );

        const output = renderTreeReport({ root, ticket: id });

        expect(output).toContain('reason: file.ts:12');
        expect(output).not.toContain('reason: Unused exports (1)');
    });

    it('renders a red verify record and names an absent test record, keeping exit 3', async (context) => {
        const root = await createRepository(context);
        const id = 'content-no-test-ticket';
        const directory = await writeRecordFile(root, id, 'verify', 1);
        await mkdir(path.join(directory, 'verify-parallel'), { recursive: true });
        await writeFile(
            path.join(directory, 'verify.log'),
            ['verify summary', '  deadcode               7s  FAILED (exit 1)', ''].join('\n')
        );
        await writeFile(
            path.join(directory, 'verify-parallel', 'deadcode.log'),
            'firstFillTab  packages/alpha/src/example.ts:26:10\n'
        );

        const result = spawnSync(process.execPath, [SCRIPT, '--ticket', id], {
            cwd: root,
            encoding: 'utf8',
        });

        expect(result.status).toBe(3);
        expect(result.stderr).toBe('');
        expect(result.stdout).toContain('verify: exit 1');
        expect(result.stdout).toContain('test: absent');
    });

    it('names an absent verify.log and an absent task log instead of crashing', async (context) => {
        const root = await createRepository(context);
        const missingLog = 'content-missing-log-ticket';
        await writeRecordFile(root, missingLog, 'verify', 0);
        await writeRecordFile(root, missingLog, 'test', 0);

        const missingOutput = renderTreeReport({ root, ticket: missingLog });

        expect(missingOutput).toContain('verify.log: absent');
        expect(missingOutput).toContain('test.log: absent');

        const missingTask = 'content-missing-task-ticket';
        const directory = await writeRecordFile(root, missingTask, 'verify', 1);
        await writeFile(
            path.join(directory, 'verify.log'),
            ['verify summary', '  deadcode               7s  FAILED (exit 1)', ''].join('\n')
        );

        const taskOutput = renderTreeReport({ root, ticket: missingTask });

        expect(taskOutput).toContain('deadcode');
        expect(taskOutput).toContain('verify-parallel/deadcode.log: absent');
    });
});
