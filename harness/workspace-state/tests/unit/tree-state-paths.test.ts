/**
The `treePaths` cases of the shared tree primitives in `harness/workspace-state/src/tree-state.ts`.

The per-path map the audit compares: every tracked path outside the `agent_memory/**` exclusion to
its content digest. Unlike the coarse `tree`, it must ignore untracked and ignored files — the root
`icons/` churn is what makes the coarse hash unusable for the audit — while still moving for a
non-excluded tracked file's content and recording a tracked file's absence as `null`. Each case runs
against its own throwaway repository from `tree-fixture.ts` and passes that root explicitly; the
omitted-root contract lives in `tree-state-default-root.test.ts`.
*/
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { treePaths } from '../../src/index';
import {
    createRepository,
    prepareRepositoryTemplate,
    releaseRepositoryTemplate,
} from './tree-fixture';

beforeAll(prepareRepositoryTemplate);
afterAll(releaseRepositoryTemplate);

describe('treePaths', { timeout: 20_000 }, () => {
    it('matches itself while the tree is untouched', async (context) => {
        const repository = await createRepository(context);
        expect(treePaths(repository.root)).toStrictEqual(treePaths(repository.root));
    });

    // Pins the format, not only movement: the audit reads the same digest across a process boundary,
    // so a width or algorithm change must red here. The case repository's `tracked.txt` starts dirty
    // from the template, so the content is written fresh for this case.
    it('stores sha256 of the working-tree bytes as 12 lowercase hex characters', async (context) => {
        const repository = await createRepository(context);
        await repository.write('tracked.txt', 'digest-pin\n');
        try {
            const paths = Object.entries(treePaths(repository.root));
            const tracked = paths.find(([file]) => file === 'tracked.txt');

            expect(tracked === undefined ? undefined : tracked[1]).toBe('fbedef475f63');
            for (const [, digest] of paths) {
                if (digest !== null) {
                    expect(digest).toMatch(/^[0-9a-f]{12}$/u);
                }
            }
        } finally {
            await repository.write('tracked.txt', 'one changed\n');
        }
    });

    // RISK-harness-workspace-state-05: git prints a nested path POSIX-separated and non-ASCII bytes raw,
    // so the key must be the file on disk — not a backslash form, and not git's quoted display text.
    it('keys a tracked nested non-ASCII path by the POSIX path git prints', async (context) => {
        const repository = await createRepository(context);
        const paths = treePaths(repository.root);

        expect(Object.keys(paths)).toContain('nested/café.txt');
        expect(paths['nested/café.txt']).toMatch(/^[0-9a-f]{12}$/u);
    });

    it('moves for a content edit in an already-dirty tracked file, and back on revert', async (context) => {
        const repository = await createRepository(context);
        const before = treePaths(repository.root);

        await repository.write('tracked.txt', 'one changed further\n');
        expect(treePaths(repository.root)).not.toStrictEqual(before);

        await repository.write('tracked.txt', 'one changed\n');
        expect(treePaths(repository.root)).toStrictEqual(before);
    });

    it('does not move when an untracked file is created, edited or deleted', async (context) => {
        const repository = await createRepository(context);
        const before = treePaths(repository.root);

        await repository.write('untracked.txt', 'a');
        expect(treePaths(repository.root)).toStrictEqual(before);

        await repository.write('untracked.txt', 'b');
        expect(treePaths(repository.root)).toStrictEqual(before);

        await repository.remove('untracked.txt');
        expect(treePaths(repository.root)).toStrictEqual(before);
    });

    it('records null for a tracked file deleted on disk', async (context) => {
        const repository = await createRepository(context);
        await repository.remove('tracked.txt');
        try {
            expect(JSON.stringify(treePaths(repository.root))).toContain('"tracked.txt":null');
        } finally {
            await repository.write('tracked.txt', 'one changed\n');
        }
    });
});
