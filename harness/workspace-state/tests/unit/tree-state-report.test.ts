/**
The `treeReport` cases of the shared tree primitives in `harness/workspace-state/src/tree-state.ts`.

The one call a gate record is built from: the coarse tree, the tracked map and the untracked map
together. `treeReport()` must agree with `treeFingerprint()` and `treePaths()` (their cases pin them)
while carrying an untracked digest the record can name, and leave ignored paths out. Each case runs
against its own throwaway repository from `tree-fixture.ts` and passes that root explicitly; the
omitted-root contract lives in `tree-state-default-root.test.ts`.
*/
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { treeReport } from '../../src/index';
import {
    createRepository,
    createSecondRepository,
    prepareRepositoryTemplate,
    releaseRepositoryTemplate,
} from './tree-fixture';

beforeAll(prepareRepositoryTemplate);
afterAll(releaseRepositoryTemplate);

describe('treeReport', { timeout: 20_000 }, () => {
    // RISK-harness-workspace-state-16: the untracked map stores the same 12-character digest as
    // `treePaths`, and it follows the file's bytes, so a dropped digest or a stale one reds here.
    it('records a 12-character digest for an untracked file and follows its bytes', async (context) => {
        const repository = await createRepository(context);
        await repository.write('untracked.txt', 'a');
        try {
            const before = treeReport(repository.root).untracked['untracked.txt'];

            expect(before).toMatch(/^[0-9a-f]{12}$/u);

            await repository.write('untracked.txt', 'b');
            expect(treeReport(repository.root).untracked['untracked.txt']).not.toBe(before);
        } finally {
            await repository.remove('untracked.txt');
        }
    });

    // RISK-harness-workspace-state-05: the untracked listing is `-z`, so a path git would quote is the
    // file on disk — the same POSIX key the tracked map uses, not git's quoted display text.
    it('keys a quoted untracked path by the POSIX path git prints', async (context) => {
        const repository = await createRepository(context);
        await repository.write('café.txt', 'a');
        try {
            expect(Object.keys(treeReport(repository.root).untracked)).toContain('café.txt');
        } finally {
            await repository.remove('café.txt');
        }
    });

    // RISK-harness-workspace-state-11: `--exclude-standard` keeps an ignored file and the gate's own
    // `tmp/` scratch out of the untracked map, so neither is ever named as a deliverable.
    it('excludes an ignored file and the tmp/ scratch', async (context) => {
        const repository = await createRepository(context);
        await repository.write('ignored.txt', 'a');
        await mkdir(path.join(repository.root, 'tmp'), { recursive: true });
        await repository.write('tmp/scratch.txt', 'a');
        try {
            const { untracked } = treeReport(repository.root);

            expect(Object.keys(untracked)).not.toContain('ignored.txt');
            expect(Object.keys(untracked)).not.toContain('tmp/scratch.txt');
        } finally {
            await repository.remove('ignored.txt');
            await rm(path.join(repository.root, 'tmp'), { recursive: true, force: true });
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
