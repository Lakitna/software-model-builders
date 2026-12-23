/**
The `changedFiles` cases of the shared tree primitives in `harness/workspace-state/src/tree-state.ts`.

The changed set the encoding gate scans: tracked edits against `HEAD` plus untracked, non-ignored
files. An ignored file is not the gate's business — `tmp/` scratch must not be decoded as text. Each
case runs against its own throwaway repository from `tree-fixture.ts` and passes that root
explicitly; the omitted-root contract lives in `tree-state-default-root.test.ts`.
*/
import { rm } from 'node:fs/promises';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { changedFiles } from '../../src/index';
import {
    createRepository,
    createSecondRepository,
    prepareRepositoryTemplate,
    releaseRepositoryTemplate,
} from './tree-fixture';

beforeAll(prepareRepositoryTemplate);
afterAll(releaseRepositoryTemplate);

describe('changedFiles', { timeout: 20_000 }, () => {
    // RISK-harness-workspace-state-05: without `-z` git returns the quoted display text for the `café`
    // path, so the set would name a file the encoding gate cannot open.
    it('names a dirty tracked nested non-ASCII path by the POSIX path git prints', async (context) => {
        const repository = await createRepository(context);
        await repository.write('nested/café.txt', 'b');
        try {
            expect(changedFiles(repository.root)).toContain('nested/café.txt');
        } finally {
            await repository.write('nested/café.txt', 'a');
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
