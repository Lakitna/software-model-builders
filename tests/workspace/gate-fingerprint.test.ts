/**
A cross-check of `treeFingerprint()` and `treePaths()` in `scripts/gate.mjs`, which produce a gate
record's `tree` and its per-path `treePaths`.

The fields are the evidence that a record describes the code on disk, so they must move for a content
edit inside an already-dirty tracked file, for an untracked file's content and deletion, and for the
staged/unstaged split — and must not crash on a path git would quote. `treePaths` additionally keeps
untracked and ignored files out (the coarse `tree` cannot, which is why the audit compares the map)
and records a tracked deletion as `null`. Each case runs against a throwaway git repository under the
OS temp directory: the workspace tier reads the real tree for its other gates, but this one needs a
tree it may dirty.
*/
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { treeFingerprint, treePaths } from '../../scripts/gate.mjs';

/**
The throwaway repository, and the working directory `treeFingerprint()` reads. An object because the
workspace lint rules forbid assigning a top-level binding from inside a test hook.
*/
const fixture = { directory: '', previous: '' };

const git = (arguments_: string[]): string =>
    execFileSync('git', arguments_, { cwd: fixture.directory, encoding: 'utf8' });

const write = async (relativePath: string, content: string): Promise<void> =>
    writeFile(path.join(fixture.directory, relativePath), content);

const remove = async (relativePath: string): Promise<void> =>
    rm(path.join(fixture.directory, relativePath), { force: true });

beforeAll(async () => {
    fixture.previous = process.cwd();
    fixture.directory = await mkdtemp(path.join(tmpdir(), 'gate-fingerprint-'));
    process.chdir(fixture.directory);
    git(['init', '--quiet']);
    // Deterministic on every machine: no line-ending rewriting, and non-ASCII paths are quoted, so
    // the `café.txt` case really exercises git's display escaping.
    git(['config', 'core.autocrlf', 'false']);
    git(['config', 'core.quotePath', 'true']);
    await write('tracked.txt', 'one\n');
    // A committed ignore rule, so the ignored-file case below pins `--exclude-standard` rather than
    // the absence of any ignore file.
    await write('.gitignore', 'ignored.txt\n');
    git(['add', 'tracked.txt', '.gitignore']);
    git([
        '-c',
        'user.name=fixture',
        '-c',
        'user.email=fixture@example.com',
        'commit',
        '--quiet',
        '-m',
        'init',
    ]);
    // Already dirty before the readings, which is the case the old field could not see.
    await write('tracked.txt', 'one changed\n');
});

afterAll(async () => {
    process.chdir(fixture.previous);
    await rm(fixture.directory, { recursive: true, force: true });
});

// An untracked file a failing assertion left behind would change every later reading; the fixture is
// one repository, not one per test.
afterEach(async () => {
    await remove('untracked.txt');
    await remove('café.txt');
    await remove('ignored.txt');
});

// Sixteen `execFileSync` git spawns against a temp repository, and `verify:workspace` runs beside
// `typecheck`/`lint`/`deadcode`/`deadcss`; 20 s is sized past the subprocess cost, not the fingerprint.
// See "The workspace tier's repository-building behavioural test" in `agent_memory/tests.md`.
describe('treeFingerprint', { timeout: 20_000 }, () => {
    it('matches itself while the tree is untouched', () => {
        expect(treeFingerprint()).toBe(treeFingerprint());
    });

    it('moves for a content edit in an already-dirty tracked file, and back on revert', async () => {
        const before = treeFingerprint();

        await write('tracked.txt', 'one changed further\n');
        expect(treeFingerprint()).not.toBe(before);

        await write('tracked.txt', 'one changed\n');
        expect(treeFingerprint()).toBe(before);
    });

    it('moves for an untracked file, its content edit and its deletion', async () => {
        const before = treeFingerprint();

        await write('untracked.txt', 'a');
        const created = treeFingerprint();
        expect(created).not.toBe(before);

        await write('untracked.txt', 'b');
        expect(treeFingerprint()).not.toBe(created);

        await remove('untracked.txt');
        expect(treeFingerprint()).toBe(before);
    });

    it('reads a path git would quote', async () => {
        await write('café.txt', 'a');
        const before = treeFingerprint();

        await write('café.txt', 'b');
        expect(treeFingerprint()).not.toBe(before);

        await remove('café.txt');
    });

    it('moves when the staged/unstaged split changes', () => {
        const before = treeFingerprint();

        git(['add', 'tracked.txt']);
        expect(treeFingerprint()).not.toBe(before);

        git(['reset', '--quiet']);
        expect(treeFingerprint()).toBe(before);
    });

    // RISK-11: `readGitExact` throws on a failed git call, so `main()` refuses the run with exit 2 and
    // no record. A fixture that stayed inside a repository would never exercise that reader: this case
    // must `chdir` somewhere git refuses, or it proves nothing. The assertion names the `status` read,
    // so swapping it for the swallowing `readGit` reds here instead of passing on the next read's
    // throw; the later three reads have their own cases below.
    it('refuses a directory that is not a git repository instead of returning a hash', async () => {
        const previous = process.cwd();
        const outside = await mkdtemp(path.join(tmpdir(), 'gate-fingerprint-nongit-'));
        try {
            process.chdir(outside);
            expect(() => treeFingerprint()).toThrow(
                /cannot fingerprint the working tree: git status --porcelain failed/u
            );
        } finally {
            process.chdir(previous);
            await rm(outside, { recursive: true, force: true });
        }
    });

    // RISK-11, unstaged read: `git status --porcelain` still succeeds, but `GIT_EXTERNAL_DIFF` names a
    // command that does not exist, so `git diff` exits non-zero and `readGitExact` must throw with the
    // `diff` call's own message. The fixture's `tracked.txt` is already dirty, which is what gives the
    // external driver a change to hand off.
    it('refuses when the unstaged diff fails', () => {
        const previous = process.env.GIT_EXTERNAL_DIFF;
        process.env.GIT_EXTERNAL_DIFF = 'gate-fingerprint-missing-diff';
        try {
            expect(() => treeFingerprint()).toThrow(
                /cannot fingerprint the working tree: git diff failed/u
            );
        } finally {
            if (previous === undefined) {
                delete process.env.GIT_EXTERNAL_DIFF;
            } else {
                process.env.GIT_EXTERNAL_DIFF = previous;
            }
        }
    });

    // RISK-11, staged read: staging `tracked.txt` makes the worktree equal the index, so the unstaged
    // `git diff` has nothing to hand the external driver and only `git diff --cached` reaches it. The
    // assertion names `--cached`, so a variable that never reached the staged read would show up as
    // "did not throw", not a false pass.
    it('refuses when the staged diff fails', () => {
        git(['add', 'tracked.txt']);
        const previous = process.env.GIT_EXTERNAL_DIFF;
        process.env.GIT_EXTERNAL_DIFF = 'gate-fingerprint-missing-diff';
        try {
            expect(() => treeFingerprint()).toThrow(
                /cannot fingerprint the working tree: git diff --cached failed/u
            );
        } finally {
            if (previous === undefined) {
                delete process.env.GIT_EXTERNAL_DIFF;
            } else {
                process.env.GIT_EXTERNAL_DIFF = previous;
            }
            git(['reset', '--quiet']);
        }
    });

    // RISK-11, untracked read: a shape proof, not a behavioural one. `git ls-files --others` shares the
    // index and repository with `status` and both diffs, so no fixture can fail it while they succeed;
    // the one way left to pin the site is the source. `readGit` is called only for `rev-parse`, so a
    // swap of the `ls-files` read for the swallowing reader reds here, while `readGitExact(` does not
    // match the pattern.
    it('keeps the ls-files read on the throwing reader, not the swallowing one', () => {
        const source = readFileSync(new URL('../../scripts/gate.mjs', import.meta.url), 'utf8');

        expect(source).not.toMatch(/\breadGit\(\s*\[\s*'ls-files'/u);
    });

    // RISK-12: `ls-files --others --exclude-standard` keeps a file the repository ignores out of the
    // untracked half. Dropping the flag would make every gate's own `tmp/` scratch enter the tree.
    it('does not move for a file matched by .gitignore, before or after a content edit', async () => {
        const before = treeFingerprint();

        await write('ignored.txt', 'a');
        expect(treeFingerprint()).toBe(before);

        await write('ignored.txt', 'b');
        expect(treeFingerprint()).toBe(before);
    });
});

/**
The per-path map the audit compares: every tracked path to its content digest. Unlike the coarse
`tree`, it must ignore untracked and ignored files — the root `icons/` churn is what makes the coarse
hash unusable for the audit — while still moving for a tracked file's content and recording a tracked
file's absence as `null`.
*/
describe('treePaths', { timeout: 20_000 }, () => {
    it('matches itself while the tree is untouched', () => {
        expect(treePaths()).toStrictEqual(treePaths());
    });

    // Pins the format, not only movement: the audit reimplements this digest on the other side of a
    // process boundary, so a width or algorithm change must red here. The fixture's `tracked.txt` is
    // already dirty from the `treeFingerprint` cases, so the content is written fresh for this case.
    it('stores sha256 of the working-tree bytes as 12 lowercase hex characters', async () => {
        await write('tracked.txt', 'digest-pin\n');
        try {
            const paths = Object.entries(treePaths());

            expect(paths.find(([file]) => file === 'tracked.txt')?.[1]).toBe('fbedef475f63');
            for (const [, digest] of paths) {
                if (digest !== null) {
                    expect(digest).toMatch(/^[0-9a-f]{12}$/u);
                }
            }
        } finally {
            await write('tracked.txt', 'one changed\n');
        }
    });

    it('moves for a content edit in an already-dirty tracked file, and back on revert', async () => {
        const before = treePaths();

        await write('tracked.txt', 'one changed further\n');
        expect(treePaths()).not.toStrictEqual(before);

        await write('tracked.txt', 'one changed\n');
        expect(treePaths()).toStrictEqual(before);
    });

    it('does not move when an untracked file is created, edited or deleted', async () => {
        const before = treePaths();

        await write('untracked.txt', 'a');
        expect(treePaths()).toStrictEqual(before);

        await write('untracked.txt', 'b');
        expect(treePaths()).toStrictEqual(before);

        await remove('untracked.txt');
        expect(treePaths()).toStrictEqual(before);
    });

    it('does not move for a file matched by .gitignore', async () => {
        const before = treePaths();

        await write('ignored.txt', 'a');
        expect(treePaths()).toStrictEqual(before);

        await write('ignored.txt', 'b');
        expect(treePaths()).toStrictEqual(before);
    });

    it('records null for a tracked file deleted on disk', async () => {
        await remove('tracked.txt');
        try {
            expect(JSON.stringify(treePaths())).toContain('"tracked.txt":null');
        } finally {
            await write('tracked.txt', 'one changed\n');
        }
    });
});
