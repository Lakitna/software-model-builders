/**
The `fileMtime` cases of the shared tree primitives in `harness/workspace-state/src/tree-state.ts`.

A file's mtime is the adjudication signal for a sibling session's write; absence and unreadability
are the same `null` the digests use. Each case runs against its own throwaway repository from
`tree-fixture.ts` and passes that root explicitly; the omitted-root contract lives in
`tree-state-default-root.test.ts`.
*/
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { fileMtime } from '../../src/index';
import {
    createRepository,
    prepareRepositoryTemplate,
    releaseRepositoryTemplate,
} from './tree-fixture';

beforeAll(prepareRepositoryTemplate);
afterAll(releaseRepositoryTemplate);

describe('fileMtime', () => {
    it('returns an ISO timestamp for a file that exists', async (context) => {
        const repository = await createRepository(context);
        const mtime = fileMtime('tracked.txt', repository.root);

        expect(String(mtime)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u);
    });

    it('returns null for an absent file', async (context) => {
        const repository = await createRepository(context);
        expect(fileMtime('gone.txt', repository.root)).toBeNull();
    });
});
