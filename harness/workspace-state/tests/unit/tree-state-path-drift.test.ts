/**
The `treePathDrift` cases of the shared tree primitives in `harness/workspace-state/src/tree-state.ts`.

The audit's comparison: a stored map's paths whose bytes no longer match. No map at all is not a
finding, and a single value that is not a digest is skipped rather than hiding another path's drift.
Each case runs against its own throwaway repository from `tree-fixture.ts` and passes that root
explicitly; the omitted-root contract lives in `tree-state-default-root.test.ts`.
*/
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { treePathDrift, treePaths } from '../../src/index';
import {
    createRepository,
    prepareRepositoryTemplate,
    releaseRepositoryTemplate,
} from './tree-fixture';

beforeAll(prepareRepositoryTemplate);
afterAll(releaseRepositoryTemplate);

describe('treePathDrift', { timeout: 20_000 }, () => {
    it('returns no drift for a matching map', async (context) => {
        const repository = await createRepository(context);
        expect(treePathDrift(treePaths(repository.root), repository.root)).toStrictEqual([]);
    });

    it('ignores a missing or invalid map', async (context) => {
        const repository = await createRepository(context);
        expect(treePathDrift(undefined, repository.root)).toStrictEqual([]);
        // oxlint-disable-next-line unicorn/no-null -- a record's JSON null is the missing map.
        expect(treePathDrift(null, repository.root)).toStrictEqual([]);
        expect(treePathDrift([], repository.root)).toStrictEqual([]);
        expect(treePathDrift('a string', repository.root)).toStrictEqual([]);
    });

    // RISK-harness-workspace-state-14: a malformed value must not short-circuit the whole comparison, so
    // a drift beside it is still named instead of the corrupt record reading as clean.
    it('skips a malformed value without hiding another path’s drift', async (context) => {
        const repository = await createRepository(context);
        expect(
            treePathDrift({ 'tracked.txt': 42, 'gone.txt': 'fbedef475f63' }, repository.root)
        ).toStrictEqual(['gone.txt']);
    });

    it('names a tracked path whose content drifted after the map was stored', async (context) => {
        const repository = await createRepository(context);
        const stored = treePaths(repository.root);

        await repository.write('tracked.txt', 'drifted\n');
        try {
            expect(treePathDrift(stored, repository.root)).toStrictEqual(['tracked.txt']);
        } finally {
            await repository.write('tracked.txt', 'one changed\n');
        }
    });

    it('names a path the map stores but the checkout no longer has', async (context) => {
        const repository = await createRepository(context);
        expect(treePathDrift({ 'gone.txt': 'fbedef475f63' }, repository.root)).toStrictEqual([
            'gone.txt',
        ]);
    });
});
