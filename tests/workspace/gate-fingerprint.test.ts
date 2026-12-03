/**
A cross-check of `treeFingerprint()` in `scripts/gate.mjs`, which produces a gate record's `tree`.

The field is the evidence that a record describes the code on disk, so it must move for a content
edit inside an already-dirty tracked file, for an untracked file's content and deletion, and for the
staged/unstaged split — and it must not crash on a path git would quote. Each case runs against a
throwaway git repository under the OS temp directory: the workspace tier reads the real tree for its
other gates, but this one needs a tree it may dirty.
*/
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { treeFingerprint } from '../../scripts/gate.mjs';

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
    // must `chdir` somewhere git refuses, or it proves nothing.
    it('refuses a directory that is not a git repository instead of returning a hash', async () => {
        const previous = process.cwd();
        const outside = await mkdtemp(path.join(tmpdir(), 'gate-fingerprint-nongit-'));
        try {
            process.chdir(outside);
            expect(() => treeFingerprint()).toThrow(/cannot fingerprint/u);
        } finally {
            process.chdir(previous);
            await rm(outside, { recursive: true, force: true });
        }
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
