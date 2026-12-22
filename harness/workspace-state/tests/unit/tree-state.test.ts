/**
The shared tree primitives in `harness/workspace-state/src/tree-state.ts`, which produce a gate record's `tree` and its
per-path `treePaths` and answer the audit's and the encoding gate's path questions.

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
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
    changedFiles,
    fileMtime,
    isFingerprintExcluded,
    treeFingerprint,
    treePathDrift,
    treePaths,
    treeReport,
    untrackedDrift,
} from '../../src/index';

/**
The throwaway repository, and the working directory `treeFingerprint()` reads. An object because the
workspace lint rules forbid assigning a top-level binding from inside a test hook.
*/
const fixture = { directory: '', previous: '' };

const git = (arguments_: string[]): string =>
    execFileSync('git', arguments_, { cwd: fixture.directory, encoding: 'utf8' });

const write = async (relativePath: string, content: string): Promise<void> => {
    await writeFile(path.join(fixture.directory, relativePath), content);
};

const remove = async (relativePath: string): Promise<void> => {
    await rm(path.join(fixture.directory, relativePath), { force: true });
};

/**
A second throwaway repository, built outside the fixture with its own content, so a
root-parameterised case can pass a `root` whose answer differs from the fixture `cwd`: a reader that
ignored `root` would return the fixture's paths and red there instead of passing on two equal maps.
`tracked` paths are committed; the rest stay untracked for the `changedFiles` case.
*/
const createSecondRepository = async (
    files: Record<string, string>,
    tracked: string[] = []
): Promise<string> => {
    const directory = await mkdtemp(path.join(tmpdir(), 'tree-state-second-'));
    execFileSync('git', ['init', '--quiet'], { cwd: directory });
    // No line-ending rewriting, so the committed content is byte-identical on every machine.
    execFileSync('git', ['config', 'core.autocrlf', 'false'], { cwd: directory });
    for (const [file, content] of Object.entries(files)) {
        await writeFile(path.join(directory, file), content);
    }
    if (tracked.length > 0) {
        execFileSync('git', ['add', ...tracked], { cwd: directory });
    }
    execFileSync(
        'git',
        [
            '-c',
            'user.name=fixture',
            '-c',
            'user.email=fixture@example.com',
            'commit',
            '--quiet',
            '--allow-empty',
            '-m',
            'init',
        ],
        { cwd: directory }
    );
    return directory;
};

beforeAll(async () => {
    fixture.previous = process.cwd();
    fixture.directory = await mkdtemp(path.join(tmpdir(), 'tree-state-'));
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
    // A tracked nested non-ASCII path: git prints it POSIX-separated and raw, so a key normalised to a
    // backslash or read as git's quoted display text names no file on disk. Clean, so the status and
    // untracked parts of the coarse tree do not move. `write()` creates no parent, so `mkdir` first.
    await mkdir(path.join(fixture.directory, 'nested'));
    await write('nested/café.txt', 'a');
    // A committed memory file: clean tracked content under `agent_memory/`, so the exclusion cases
    // exercise tracked, staged and untracked memory writes without moving the clean fixture's value.
    await mkdir(path.join(fixture.directory, 'agent_memory'));
    await write('agent_memory/note.md', 'memory\n');
    // The real checkout ignores `tmp/`; the tracked `.gitignore` stays as it is so the `treeFingerprint`
    // literal case keeps its value, and `--exclude-standard` reads this exclude rule the same way.
    await write('.git/info/exclude', 'tmp/\n');
    git(['add', 'tracked.txt', '.gitignore', 'nested/café.txt', 'agent_memory/note.md']);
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
    await remove('agent_memory/untracked-note.md');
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

    // RISK-harness-workspace-state-15: `execFileSync`'s default `maxBuffer` is 1 MiB, so a realistic dirty
    // tree whose unstaged `git diff` exceeds it makes the reader throw `ENOBUFS`/`SIGTERM` before the
    // gate can write a record. The buffer must read the same full diff `treeFingerprint` already hashes.
    it("reads an unstaged diff larger than Node's 1 MiB execFileSync default", async () => {
        await write('tracked.txt', `${'x'.repeat(1_100_000)}\n`);
        try {
            expect(() => treeFingerprint()).not.toThrow();
        } finally {
            await write('tracked.txt', 'one changed\n');
        }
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

    // B1: HEAD's gate hashed the untracked content at full 64-hex width and sliced only the final
    // tree digest to 12; truncating the content line first changes the coarse `tree` of every
    // checkout with an untracked file. The literal is that full-width value for this fixture state.
    it('hashes the untracked content line at full sha256 width', async () => {
        await write('tracked.txt', 'one changed\n');
        await write('untracked.txt', 'a');
        try {
            expect(treeFingerprint()).toBe('3ec2dbee0ede');
        } finally {
            await remove('untracked.txt');
        }
    });

    it('reads a path git would quote', async () => {
        await write('café.txt', 'a');
        const before = treeFingerprint();

        await write('café.txt', 'b');
        expect(treeFingerprint()).not.toBe(before);

        await remove('café.txt');
    });

    // RISK-harness-workspace-state-04: `readGitExact` throws on a failed git call, so the caller refuses the run with exit 2
    // and no record. A fixture that stayed inside a repository would never exercise that reader: this
    // case must `chdir` somewhere git refuses, or it proves nothing. The assertion names the `status`
    // read, so swapping it for a swallowing reader reds here instead of passing on the next read's
    // throw; the later three reads have their own cases below.
    it('refuses a directory that is not a git repository instead of returning a hash', async () => {
        const previous = process.cwd();
        const outside = await mkdtemp(path.join(tmpdir(), 'tree-state-nongit-'));
        try {
            process.chdir(outside);
            expect(() => treeFingerprint()).toThrow(
                /cannot fingerprint the working tree: git status --porcelain .* failed/u
            );
        } finally {
            process.chdir(previous);
            await rm(outside, { recursive: true, force: true });
        }
    });

    // RISK-harness-workspace-state-04, unstaged read: `git status --porcelain` still succeeds, but `GIT_EXTERNAL_DIFF` names a
    // command that does not exist, so `git diff` exits non-zero and `readGitExact` must throw with the
    // `diff` call's own message. The fixture's `tracked.txt` is already dirty, which is what gives the
    // external driver a change to hand off.
    it('refuses when the unstaged diff fails', () => {
        const previous = process.env.GIT_EXTERNAL_DIFF;
        process.env.GIT_EXTERNAL_DIFF = 'tree-state-missing-diff';
        try {
            expect(() => treeFingerprint()).toThrow(
                /cannot fingerprint the working tree: git diff .* failed/u
            );
        } finally {
            if (previous === undefined) {
                delete process.env.GIT_EXTERNAL_DIFF;
            } else {
                process.env.GIT_EXTERNAL_DIFF = previous;
            }
        }
    });

    // RISK-harness-workspace-state-04, staged read: staging `tracked.txt` makes the worktree equal the index, so the unstaged
    // `git diff` has nothing to hand the external driver and only `git diff --cached` reaches it. The
    // assertion names `--cached`, so a variable that never reached the staged read would show up as
    // "did not throw", not a false pass.
    it('refuses when the staged diff fails', () => {
        git(['add', 'tracked.txt']);
        const previous = process.env.GIT_EXTERNAL_DIFF;
        process.env.GIT_EXTERNAL_DIFF = 'tree-state-missing-diff';
        try {
            expect(() => treeFingerprint()).toThrow(
                /cannot fingerprint the working tree: git diff --cached .* failed/u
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

    // RISK-harness-workspace-state-04, untracked read: a shape proof, not a behavioural one. `git ls-files --others` shares the
    // index and repository with `status` and both diffs, so no fixture can fail it while they succeed;
    // the one way left to pin the site is the source. The module has no swallowing reader, and every
    // read goes through `readGitExact`.
    it('keeps the ls-files read on the throwing reader', () => {
        const source = readFileSync(new URL('../../src/tree-state.ts', import.meta.url), 'utf8');

        expect(source).toMatch(/\breadGitExact\(\s*\[\s*'ls-files', '--others'/u);
    });

    // RISK-harness-workspace-state-11: `ls-files --others --exclude-standard` keeps a file the repository ignores out of the
    // untracked half. Dropping the flag would make every gate's own `tmp/` scratch enter the tree.
    it('does not move for a file matched by .gitignore, before or after a content edit', async () => {
        const before = treeFingerprint();

        await write('ignored.txt', 'a');
        expect(treeFingerprint()).toBe(before);

        await write('ignored.txt', 'b');
        expect(treeFingerprint()).toBe(before);
    });

    // Root-parameterised: the second repository starts empty and gains a file, so a reader that
    // ignored `root` would return this fixture's fingerprint both times instead of the second's.
    it('reads the root it is given', async () => {
        const second = await createSecondRepository({});
        try {
            const before = treeFingerprint(second);

            expect(before).not.toBe(treeFingerprint());

            await writeFile(path.join(second, 'other.txt'), 'second repo\n');
            expect(treeFingerprint(second)).not.toBe(before);
        } finally {
            await rm(second, { recursive: true, force: true });
        }
    });
});

/**
The per-path map the audit compares: every tracked path outside the `agent_memory/**` exclusion to
its content digest. Unlike the coarse `tree`, it must ignore untracked and ignored files — the root
`icons/` churn is what makes the coarse hash unusable for the audit — while still moving for a
non-excluded tracked file's content and recording a tracked file's absence as `null`.
*/
describe('treePaths', { timeout: 20_000 }, () => {
    it('matches itself while the tree is untouched', () => {
        expect(treePaths()).toStrictEqual(treePaths());
    });

    // Pins the format, not only movement: the audit reads the same digest across a process boundary,
    // so a width or algorithm change must red here. The fixture's `tracked.txt` is already dirty from
    // the `treeFingerprint` cases, so the content is written fresh for this case.
    it('stores sha256 of the working-tree bytes as 12 lowercase hex characters', async () => {
        await write('tracked.txt', 'digest-pin\n');
        try {
            const paths = Object.entries(treePaths());
            const tracked = paths.find(([file]) => file === 'tracked.txt');

            expect(tracked === undefined ? undefined : tracked[1]).toBe('fbedef475f63');
            for (const [, digest] of paths) {
                if (digest !== null) {
                    expect(digest).toMatch(/^[0-9a-f]{12}$/u);
                }
            }
        } finally {
            await write('tracked.txt', 'one changed\n');
        }
    });

    // RISK-harness-workspace-state-05: git prints a nested path POSIX-separated and non-ASCII bytes raw,
    // so the key must be the file on disk — not a backslash form, and not git's quoted display text.
    it('keys a tracked nested non-ASCII path by the POSIX path git prints', () => {
        const paths = treePaths();

        expect(Object.keys(paths)).toContain('nested/café.txt');
        expect(paths['nested/café.txt']).toMatch(/^[0-9a-f]{12}$/u);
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

    it('records null for a tracked file deleted on disk', async () => {
        await remove('tracked.txt');
        try {
            expect(JSON.stringify(treePaths())).toContain('"tracked.txt":null');
        } finally {
            await write('tracked.txt', 'one changed\n');
        }
    });

    // Root-parameterised: a caller can read a fixture without changing the process working directory.
    // The second repository tracks a different file, so a reader that ignored `root` would name this
    // fixture's `tracked.txt` and miss `other.txt`, instead of passing on two equal maps.
    it('reads the root it is given', async () => {
        const second = await createSecondRepository({ 'other.txt': 'second repo\n' }, [
            'other.txt',
        ]);
        try {
            const paths = treePaths(second);

            expect(Object.keys(paths)).toContain('other.txt');
            expect(Object.keys(paths)).not.toContain('tracked.txt');
            expect(paths).not.toStrictEqual(treePaths());
        } finally {
            await rm(second, { recursive: true, force: true });
        }
    });
});

/**
The one call a gate record is built from: the coarse tree, the tracked map and the untracked map
together. `treeReport()` must agree with `treeFingerprint()` and `treePaths()` (their cases pin them)
while carrying an untracked digest the record can name, and leave ignored paths out.
*/
describe('treeReport', { timeout: 20_000 }, () => {
    // RISK-harness-workspace-state-16: `treeReport` is the one producer of the coarse tree, the tracked
    // map and the untracked map; emptying the untracked map leaves the record unable to name a
    // deliverable, so this case pins the three parts together.
    it('reports one tree, its tracked map and its untracked map', async () => {
        await write('untracked.txt', 'a');
        try {
            const report = treeReport();

            expect(report.tree).toBe(treeFingerprint());
            expect(report.treePaths).toStrictEqual(treePaths());
            expect(Object.keys(report.untracked)).toContain('untracked.txt');
            expect(Object.keys(report.treePaths)).not.toContain('untracked.txt');
        } finally {
            await remove('untracked.txt');
        }
    });

    // RISK-harness-workspace-state-16: the untracked map stores the same 12-character digest as
    // `treePaths`, and it follows the file's bytes, so a dropped digest or a stale one reds here.
    it('records a 12-character digest for an untracked file and follows its bytes', async () => {
        await write('untracked.txt', 'a');
        try {
            const before = treeReport().untracked['untracked.txt'];

            expect(before).toMatch(/^[0-9a-f]{12}$/u);

            await write('untracked.txt', 'b');
            expect(treeReport().untracked['untracked.txt']).not.toBe(before);
        } finally {
            await remove('untracked.txt');
        }
    });

    // RISK-harness-workspace-state-05: the untracked listing is `-z`, so a path git would quote is the
    // file on disk — the same POSIX key the tracked map uses, not git's quoted display text.
    it('keys a quoted untracked path by the POSIX path git prints', async () => {
        await write('café.txt', 'a');
        try {
            expect(Object.keys(treeReport().untracked)).toContain('café.txt');
        } finally {
            await remove('café.txt');
        }
    });

    // RISK-harness-workspace-state-11: `--exclude-standard` keeps an ignored file and the gate's own
    // `tmp/` scratch out of the untracked map, so neither is ever named as a deliverable.
    it('excludes an ignored file and the tmp/ scratch', async () => {
        await write('ignored.txt', 'a');
        await mkdir(path.join(fixture.directory, 'tmp'), { recursive: true });
        await write('tmp/scratch.txt', 'a');
        try {
            const { untracked } = treeReport();

            expect(Object.keys(untracked)).not.toContain('ignored.txt');
            expect(Object.keys(untracked)).not.toContain('tmp/scratch.txt');
        } finally {
            await remove('ignored.txt');
            await rm(path.join(fixture.directory, 'tmp'), { recursive: true, force: true });
        }
    });

    // Root-parameterised: the second repository tracks a different file and has its own untracked
    // one, so a reader that ignored `root` would name this fixture's paths instead.
    it('reads the root it is given', async () => {
        const second = await createSecondRepository(
            { 'other.txt': 'second repo\n', 'untracked.txt': 'second untracked\n' },
            ['other.txt']
        );
        try {
            const report = treeReport(second);

            expect(Object.keys(report.treePaths)).toContain('other.txt');
            expect(Object.keys(report.treePaths)).not.toContain('tracked.txt');
            expect(Object.keys(report.untracked)).toStrictEqual(['untracked.txt']);
        } finally {
            await rm(second, { recursive: true, force: true });
        }
    });
});

/**
`agent_memory/**` is shared mutable memory written by many roles, not source, so the producer
deliberately excludes it from `treeFingerprint`, `treePaths` and `untracked`: one role writing memory
must not stale another role's gate record or make its scoped baseline look uncovered. The accepted
trade-off is that a broken verify inside `agent_memory/` may go unnoticed; this is deliberate, not an
oversight to "fix". The exclusion is owned by the producer predicate; a fresh record simply has no
such keys, and consumers filtering a path list that still names memory (`check-result`'s added-path
detection) use `isFingerprintExcluded`, while `changedFiles` still names memory paths for scope and
encoding.
*/
// RISK-harness-workspace-state-35: an `agent_memory` write must not move the record's tree, treePaths
// or untracked, or every live record stales and another role's close blocks.
describe('agent_memory exclusion', { timeout: 20_000 }, () => {
    it('matches only paths under agent_memory', () => {
        expect(isFingerprintExcluded('agent_memory/build.md')).toBe(true);
        expect(isFingerprintExcluded('agent_memory')).toBe(false);
        expect(isFingerprintExcluded(String.raw`C:\repo\agent_memory\build.md`)).toBe(false);
        expect(isFingerprintExcluded(String.raw`.\agent_memory\build.md`)).toBe(true);
        expect(isFingerprintExcluded('agent_memory-archive/build.md')).toBe(false);
        expect(isFingerprintExcluded('harness/gate/src/tree-state.ts')).toBe(false);
    });

    it('ignores a tracked memory edit', async () => {
        const before = {
            fingerprint: treeFingerprint(),
            paths: treePaths(),
            report: treeReport(),
        };

        await write('agent_memory/note.md', 'memory changed\n');
        try {
            expect(treeFingerprint()).toBe(before.fingerprint);
            expect(treePaths()).toStrictEqual(before.paths);
            expect(treeReport()).toStrictEqual(before.report);
        } finally {
            await write('agent_memory/note.md', 'memory\n');
        }
    });

    it('ignores a staged memory edit', async () => {
        const before = {
            fingerprint: treeFingerprint(),
            paths: treePaths(),
            report: treeReport(),
        };

        await write('agent_memory/note.md', 'memory staged\n');
        git(['add', 'agent_memory/note.md']);
        try {
            expect(treeFingerprint()).toBe(before.fingerprint);
            expect(treePaths()).toStrictEqual(before.paths);
            expect(treeReport()).toStrictEqual(before.report);
        } finally {
            git(['reset', '--quiet']);
            await write('agent_memory/note.md', 'memory\n');
        }
    });

    it('ignores an untracked memory file', async () => {
        const before = {
            fingerprint: treeFingerprint(),
            paths: treePaths(),
            report: treeReport(),
        };

        await write('agent_memory/untracked-note.md', 'memory untracked\n');
        try {
            expect(treeFingerprint()).toBe(before.fingerprint);
            expect(treePaths()).toStrictEqual(before.paths);
            expect(treeReport()).toStrictEqual(before.report);
        } finally {
            await remove('agent_memory/untracked-note.md');
        }
    });

    it('keeps agent_memory out of the per-path map', async () => {
        const paths = Object.keys(treePaths());
        expect(paths).not.toContain('agent_memory/note.md');
        expect(paths.some((file) => file.startsWith('agent_memory/'))).toBe(false);

        await write('agent_memory/untracked-note.md', 'memory untracked\n');
        try {
            const report = treeReport();
            expect(
                Object.keys(report.treePaths).some((file) => file.startsWith('agent_memory/'))
            ).toBe(false);
            expect(
                Object.keys(report.untracked).some((file) => file.startsWith('agent_memory/'))
            ).toBe(false);
        } finally {
            await remove('agent_memory/untracked-note.md');
        }
    });

    it('returns no drift for a fresh record after a memory write', async () => {
        await write('agent_memory/note.md', 'memory changed\n');
        try {
            const report = treeReport();
            expect(treePathDrift(report.treePaths)).toStrictEqual([]);
            expect(untrackedDrift(report.untracked, report.untracked)).toStrictEqual([]);
        } finally {
            await write('agent_memory/note.md', 'memory\n');
        }
    });

    it('still moves for a non-memory tracked edit and an untracked file', async () => {
        const before = treeReport();

        await write('tracked.txt', 'one changed further\n');
        try {
            const edited = treeReport();
            expect(edited.tree).not.toBe(before.tree);
            expect(edited.treePaths).not.toStrictEqual(before.treePaths);
        } finally {
            await write('tracked.txt', 'one changed\n');
        }

        await write('untracked.txt', 'a');
        try {
            const untracked = treeReport();
            expect(untracked.tree).not.toBe(before.tree);
            expect(Object.keys(untracked.untracked)).toContain('untracked.txt');
        } finally {
            await remove('untracked.txt');
        }
    });
});

/**
The comparison the gate, `check-result` and `board audit` share: two untracked maps, and the paths that
agree in neither membership nor digest. A path only the record has was deleted; a path only the
checkout has was added after the gate.
*/
describe('untrackedDrift', () => {
    // RISK-harness-workspace-state-16: `untrackedDrift` names a changed digest and a path present in
    // only one map; returning `[]` would read a drifted record as clean.
    it('names a changed, a deleted and an added untracked path', () => {
        const stored = { 'changed.txt': 'aaaaaaaaaaaa', 'deleted.txt': 'bbbbbbbbbbbb' };
        const current = { 'changed.txt': 'cccccccccccc', 'added.txt': 'dddddddddddd' };

        expect(untrackedDrift(stored, current)).toStrictEqual([
            'added.txt',
            'changed.txt',
            'deleted.txt',
        ]);
    });
});

/**
The audit's comparison: a stored map's paths whose bytes no longer match. No map at all is not a
finding, and a single value that is not a digest is skipped rather than hiding another path's drift.
*/
describe('treePathDrift', { timeout: 20_000 }, () => {
    it('returns no drift for a matching map', () => {
        expect(treePathDrift(treePaths())).toStrictEqual([]);
    });

    it('ignores a missing or invalid map', () => {
        expect(treePathDrift()).toStrictEqual([]);
        // oxlint-disable-next-line unicorn/no-null -- a record's JSON null is the missing map.
        expect(treePathDrift(null)).toStrictEqual([]);
        expect(treePathDrift([])).toStrictEqual([]);
        expect(treePathDrift('a string')).toStrictEqual([]);
    });

    // RISK-harness-workspace-state-14: a malformed value must not short-circuit the whole comparison, so
    // a drift beside it is still named instead of the corrupt record reading as clean.
    it('skips a malformed value without hiding another path’s drift', () => {
        expect(treePathDrift({ 'tracked.txt': 42, 'gone.txt': 'fbedef475f63' })).toStrictEqual([
            'gone.txt',
        ]);
    });

    it('names a tracked path whose content drifted after the map was stored', async () => {
        const stored = treePaths();

        await write('tracked.txt', 'drifted\n');
        try {
            expect(treePathDrift(stored)).toStrictEqual(['tracked.txt']);
        } finally {
            await write('tracked.txt', 'one changed\n');
        }
    });

    it('names a path the map stores but the checkout no longer has', () => {
        expect(treePathDrift({ 'gone.txt': 'fbedef475f63' })).toStrictEqual(['gone.txt']);
    });

    // Root-parameterised: the second repository tracks `other.txt`, so a stored map from it is
    // clean only when `treePathDrift` reads that root; against the fixture cwd the absent file
    // drifts.
    it('reads the root it is given', async () => {
        const second = await createSecondRepository({ 'other.txt': 'second repo\n' }, [
            'other.txt',
        ]);
        try {
            const stored = treePaths(second);

            expect(treePathDrift(stored, second)).toStrictEqual([]);
            expect(treePathDrift(stored)).toStrictEqual(['other.txt']);
        } finally {
            await rm(second, { recursive: true, force: true });
        }
    });
});

/**
The changed set the encoding gate scans: tracked edits against `HEAD` plus untracked, non-ignored
files. An ignored file is not the gate's business — `tmp/` scratch must not be decoded as text.
*/
describe('changedFiles', { timeout: 20_000 }, () => {
    it('names a dirty tracked file and an untracked file, and skips an ignored one', async () => {
        // The ignored file must exist for the assertion to mean anything: an absent path is trivially
        // outside every listing, so writing it is what proves `--exclude-standard` keeps it out.
        await write('ignored.txt', 'a');
        try {
            expect(changedFiles()).toContain('tracked.txt');
            expect(changedFiles()).not.toContain('ignored.txt');
        } finally {
            await remove('ignored.txt');
        }

        await write('untracked.txt', 'a');
        try {
            expect(changedFiles()).toContain('untracked.txt');
        } finally {
            await remove('untracked.txt');
        }
    });

    // RISK-harness-workspace-state-05: without `-z` git returns the quoted display text for the `café`
    // path, so the set would name a file the encoding gate cannot open.
    it('names a dirty tracked nested non-ASCII path by the POSIX path git prints', async () => {
        await write('nested/café.txt', 'b');
        try {
            expect(changedFiles()).toContain('nested/café.txt');
        } finally {
            await write('nested/café.txt', 'a');
        }
    });

    // Root-parameterised: the second repository's dirty file differs, so a reader that ignored `root`
    // would name this fixture's `tracked.txt` and miss `other-dirty.txt`.
    it('reads the root it is given', async () => {
        const second = await createSecondRepository({ 'other-dirty.txt': 'a\n' });
        try {
            const changed = changedFiles(second);

            expect(changed).toContain('other-dirty.txt');
            expect(changed).not.toContain('tracked.txt');
        } finally {
            await rm(second, { recursive: true, force: true });
        }
    });
});

/**
A file's mtime is the adjudication signal for a sibling session's write; absence and unreadability
are the same `null` the digests use.
*/
describe('fileMtime', () => {
    it('returns an ISO timestamp for a file that exists', () => {
        const mtime = fileMtime('tracked.txt');

        expect(String(mtime)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u);
    });

    it('returns null for an absent file', () => {
        expect(fileMtime('gone.txt')).toBeNull();
    });

    // Root-parameterised: `other.txt` exists only in the second repository, so a reader that ignored
    // `root` would look in the fixture, find nothing and return `null`.
    it('reads the root it is given', async () => {
        const second = await createSecondRepository({ 'other.txt': 'second repo\n' }, [
            'other.txt',
        ]);
        try {
            const mtime = fileMtime('other.txt', second);

            expect(String(mtime)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u);
            expect(fileMtime('other.txt')).toBeNull();
        } finally {
            await rm(second, { recursive: true, force: true });
        }
    });
});
