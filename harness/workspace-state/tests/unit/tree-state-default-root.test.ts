/**
The dedicated serial default-root group for the tree primitives in
`harness/workspace-state/src/tree-state.ts`.

These cases prove the omitted-root contract: a reader called without `root` reads `process.cwd()`.
They run serially in this file with no concurrent cases, each against its own throwaway repository
from `tree-fixture.ts`, and are the only cases that call `enter()` (`process.chdir`); every other
`tree-state*.test.ts` case passes its repository root explicitly and never depends on the cwd.
*/
import { rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
    changedFiles,
    fileMtime,
    treeFingerprint,
    treePathDrift,
    treePaths,
    treeReport,
} from '../../src/index';
import {
    createRepository,
    createSecondRepository,
    prepareRepositoryTemplate,
    releaseRepositoryTemplate,
} from './tree-fixture';

beforeAll(prepareRepositoryTemplate);
afterAll(releaseRepositoryTemplate);

// Serial by construction: this file declares no `.concurrent` cases, and its `enter()` calls are
// the only process-wide cwd changes in the suite.

describe('treeFingerprint', { timeout: 20_000 }, () => {
    // Root-parameterised: the second repository starts empty and gains a file, so a reader that
    // ignored `root` would return this fixture's fingerprint both times instead of the second's.
    it('reads the root it is given', async (context) => {
        const repository = await createRepository(context);
        repository.enter();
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

describe('treePaths', { timeout: 20_000 }, () => {
    // Root-parameterised: a caller can read a fixture without changing the process working directory.
    // The second repository tracks a different file, so a reader that ignored `root` would name this
    // fixture's `tracked.txt` and miss `other.txt`, instead of passing on two equal maps.
    it('reads the root it is given', async (context) => {
        const repository = await createRepository(context);
        repository.enter();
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

describe('treeReport', { timeout: 20_000 }, () => {
    // RISK-harness-workspace-state-16: `treeReport` is the one producer of the coarse tree, the tracked
    // map and the untracked map; emptying the untracked map leaves the record unable to name a
    // deliverable, so this case pins the three parts together.
    it('reports one tree, its tracked map and its untracked map', async (context) => {
        const repository = await createRepository(context);
        repository.enter();
        await repository.write('untracked.txt', 'a');
        try {
            const report = treeReport();

            expect(report.tree).toBe(treeFingerprint());
            expect(report.treePaths).toStrictEqual(treePaths());
            expect(Object.keys(report.untracked)).toContain('untracked.txt');
            expect(Object.keys(report.treePaths)).not.toContain('untracked.txt');
        } finally {
            await repository.remove('untracked.txt');
        }
    });
});

describe('changedFiles', { timeout: 20_000 }, () => {
    it('names a dirty tracked file and an untracked file, and skips an ignored one', async (context) => {
        const repository = await createRepository(context);
        repository.enter();
        // The ignored file must exist for the assertion to mean anything: an absent path is trivially
        // outside every listing, so writing it is what proves `--exclude-standard` keeps it out.
        await repository.write('ignored.txt', 'a');
        try {
            expect(changedFiles()).toContain('tracked.txt');
            expect(changedFiles()).not.toContain('ignored.txt');
        } finally {
            await repository.remove('ignored.txt');
        }

        await repository.write('untracked.txt', 'a');
        try {
            expect(changedFiles()).toContain('untracked.txt');
        } finally {
            await repository.remove('untracked.txt');
        }
    });
});

describe('treePathDrift', { timeout: 20_000 }, () => {
    // Root-parameterised: the second repository tracks `other.txt`, so a stored map from it is
    // clean only when `treePathDrift` reads that root; against the fixture cwd the absent file
    // drifts.
    it('reads the root it is given', async (context) => {
        const repository = await createRepository(context);
        repository.enter();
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

describe('fileMtime', () => {
    // Root-parameterised: `other.txt` exists only in the second repository, so a reader that ignored
    // `root` would look in the fixture, find nothing and return `null`.
    it('reads the root it is given', async (context) => {
        const repository = await createRepository(context);
        repository.enter();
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
