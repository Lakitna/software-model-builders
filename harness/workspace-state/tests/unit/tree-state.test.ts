/**
The `treeFingerprint` cases of the shared tree primitives in `harness/workspace-state/src/tree-state.ts`,
which produce a gate record's coarse `tree` and answer the audit's and the encoding gate's path
questions. The other primitive groups live in their own `tree-state-*.test.ts` files beside this one,
sharing the per-case repository helper in `tree-fixture.ts`. Every reader call passes its case's root
explicitly; the omitted-root contract lives in the serial `tree-state-default-root.test.ts`.

The fields are the evidence that a record describes the code on disk, so they must move for a content
edit inside an already-dirty tracked file, for an untracked file's content and deletion, and for the
staged/unstaged split — and must not crash on a path git would quote. `treePaths` additionally keeps
untracked and ignored files out (the coarse `tree` cannot, which is why the audit compares the map)
and records a tracked deletion as `null`. Each case runs against its own throwaway git repository
under the OS temp directory: the workspace tier reads the real tree for its other gates, but this one
needs a tree it may dirty.
*/
import { readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { treeFingerprint } from '../../src/index';
import {
    createRepository,
    prepareRepositoryTemplate,
    releaseRepositoryTemplate,
} from './tree-fixture';

beforeAll(prepareRepositoryTemplate);
afterAll(releaseRepositoryTemplate);

// Sixteen `execFileSync` git spawns against a temp repository, and `verify:workspace` runs beside
// `typecheck`/`lint`/`deadcode`/`deadcss`; 20 s is sized past the subprocess cost, not the fingerprint.
// See "The workspace tier's repository-building behavioural test" in `agent_memory/tests.md`.
describe('treeFingerprint', { timeout: 20_000 }, () => {
    it('matches itself while the tree is untouched', async (context) => {
        const repository = await createRepository(context);
        expect(treeFingerprint(repository.root)).toBe(treeFingerprint(repository.root));
    });

    it('moves for a content edit in an already-dirty tracked file, and back on revert', async (context) => {
        const repository = await createRepository(context);
        const before = treeFingerprint(repository.root);

        await repository.write('tracked.txt', 'one changed further\n');
        expect(treeFingerprint(repository.root)).not.toBe(before);

        await repository.write('tracked.txt', 'one changed\n');
        expect(treeFingerprint(repository.root)).toBe(before);
    });

    // RISK-harness-workspace-state-15: `execFileSync`'s default `maxBuffer` is 1 MiB, so a realistic dirty
    // tree whose unstaged `git diff` exceeds it makes the reader throw `ENOBUFS`/`SIGTERM` before the
    // gate can write a record. The buffer must read the same full diff `treeFingerprint` already hashes.
    it("reads an unstaged diff larger than Node's 1 MiB execFileSync default", async (context) => {
        const repository = await createRepository(context);
        await repository.write('tracked.txt', `${'x'.repeat(1_100_000)}\n`);
        try {
            expect(() => treeFingerprint(repository.root)).not.toThrow();
        } finally {
            await repository.write('tracked.txt', 'one changed\n');
        }
    });

    it('moves for an untracked file, its content edit and its deletion', async (context) => {
        const repository = await createRepository(context);
        const before = treeFingerprint(repository.root);

        await repository.write('untracked.txt', 'a');
        const created = treeFingerprint(repository.root);
        expect(created).not.toBe(before);

        await repository.write('untracked.txt', 'b');
        expect(treeFingerprint(repository.root)).not.toBe(created);

        await repository.remove('untracked.txt');
        expect(treeFingerprint(repository.root)).toBe(before);
    });

    // B1: HEAD's gate hashed the untracked content at full 64-hex width and sliced only the final
    // tree digest to 12; truncating the content line first changes the coarse `tree` of every
    // checkout with an untracked file. The literal is that full-width value for this fixture state.
    it('hashes the untracked content line at full sha256 width', async (context) => {
        const repository = await createRepository(context);
        await repository.write('tracked.txt', 'one changed\n');
        await repository.write('untracked.txt', 'a');
        try {
            expect(treeFingerprint(repository.root)).toBe('3ec2dbee0ede');
        } finally {
            await repository.remove('untracked.txt');
        }
    });

    it('reads a path git would quote', async (context) => {
        const repository = await createRepository(context);
        await repository.write('café.txt', 'a');
        const before = treeFingerprint(repository.root);

        await repository.write('café.txt', 'b');
        expect(treeFingerprint(repository.root)).not.toBe(before);

        await repository.remove('café.txt');
    });

    // RISK-harness-workspace-state-04: `readGitExact` throws on a failed git call, so the caller refuses the run with exit 2
    // and no record. A fixture that stayed inside a repository would never exercise that reader: this
    // case must pass a root git refuses, or it proves nothing. The assertion names the `status`
    // read, so swapping it for a swallowing reader reds here instead of passing on the next read's
    // throw; the later three reads have their own cases below.
    it('refuses a directory that is not a git repository instead of returning a hash', async () => {
        const outside = await mkdtemp(path.join(tmpdir(), 'tree-state-nongit-'));
        try {
            expect(() => treeFingerprint(outside)).toThrow(
                /cannot fingerprint the working tree: git status --porcelain .* failed/u
            );
        } finally {
            await rm(outside, { recursive: true, force: true });
        }
    });

    // RISK-harness-workspace-state-04, unstaged read: `git status --porcelain` still succeeds, but `GIT_EXTERNAL_DIFF` names a
    // command that does not exist, so `git diff` exits non-zero and `readGitExact` must throw with the
    // `diff` call's own message. The fixture's `tracked.txt` is already dirty, which is what gives the
    // external driver a change to hand off.
    it('refuses when the unstaged diff fails', async (context) => {
        const repository = await createRepository(context);
        const previous = process.env.GIT_EXTERNAL_DIFF;
        process.env.GIT_EXTERNAL_DIFF = 'tree-state-missing-diff';
        try {
            expect(() => treeFingerprint(repository.root)).toThrow(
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
    it('refuses when the staged diff fails', async (context) => {
        const repository = await createRepository(context);
        repository.git(['add', 'tracked.txt']);
        const previous = process.env.GIT_EXTERNAL_DIFF;
        process.env.GIT_EXTERNAL_DIFF = 'tree-state-missing-diff';
        try {
            expect(() => treeFingerprint(repository.root)).toThrow(
                /cannot fingerprint the working tree: git diff --cached .* failed/u
            );
        } finally {
            if (previous === undefined) {
                delete process.env.GIT_EXTERNAL_DIFF;
            } else {
                process.env.GIT_EXTERNAL_DIFF = previous;
            }
            repository.git(['reset', '--quiet']);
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
    it('does not move for a file matched by .gitignore, before or after a content edit', async (context) => {
        const repository = await createRepository(context);
        const before = treeFingerprint(repository.root);

        await repository.write('ignored.txt', 'a');
        expect(treeFingerprint(repository.root)).toBe(before);

        await repository.write('ignored.txt', 'b');
        expect(treeFingerprint(repository.root)).toBe(before);
    });
});
