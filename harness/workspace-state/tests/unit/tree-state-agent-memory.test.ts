/**
The `agent_memory` exclusion cases of the shared tree primitives in
`harness/workspace-state/src/tree-state.ts`.

`agent_memory/**` is shared mutable memory written by many roles, not source, so the producer
deliberately excludes it from `treeFingerprint`, `treePaths` and `untracked`: one role writing memory
must not stale another role's gate record or make its scoped baseline look uncovered. The accepted
trade-off is that a broken verify inside `agent_memory/` may go unnoticed; this is deliberate, not an
oversight to "fix". The exclusion is owned by the producer predicate; a fresh record simply has no
such keys, and consumers filtering a path list that still names memory (`check-result`'s added-path
detection) use `isFingerprintExcluded`, while `changedFiles` still names memory paths for scope and
encoding. Each case runs against its own throwaway repository from `tree-fixture.ts` and passes that
root explicitly; the omitted-root contract lives in `tree-state-default-root.test.ts`.
*/
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
    isFingerprintExcluded,
    treeFingerprint,
    treePathDrift,
    treePaths,
    treeReport,
    untrackedDrift,
} from '../../src/index';
import {
    createRepository,
    prepareRepositoryTemplate,
    releaseRepositoryTemplate,
} from './tree-fixture';

beforeAll(prepareRepositoryTemplate);
afterAll(releaseRepositoryTemplate);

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

    it('ignores a tracked memory edit', async (context) => {
        const repository = await createRepository(context);
        const before = {
            fingerprint: treeFingerprint(repository.root),
            paths: treePaths(repository.root),
            report: treeReport(repository.root),
        };

        await repository.write('agent_memory/note.md', 'memory changed\n');
        try {
            expect(treeFingerprint(repository.root)).toBe(before.fingerprint);
            expect(treePaths(repository.root)).toStrictEqual(before.paths);
            expect(treeReport(repository.root)).toStrictEqual(before.report);
        } finally {
            await repository.write('agent_memory/note.md', 'memory\n');
        }
    });

    it('ignores a staged memory edit', async (context) => {
        const repository = await createRepository(context);
        const before = {
            fingerprint: treeFingerprint(repository.root),
            paths: treePaths(repository.root),
            report: treeReport(repository.root),
        };

        await repository.write('agent_memory/note.md', 'memory staged\n');
        repository.git(['add', 'agent_memory/note.md']);
        try {
            expect(treeFingerprint(repository.root)).toBe(before.fingerprint);
            expect(treePaths(repository.root)).toStrictEqual(before.paths);
            expect(treeReport(repository.root)).toStrictEqual(before.report);
        } finally {
            repository.git(['reset', '--quiet']);
            await repository.write('agent_memory/note.md', 'memory\n');
        }
    });

    it('ignores an untracked memory file', async (context) => {
        const repository = await createRepository(context);
        const before = {
            fingerprint: treeFingerprint(repository.root),
            paths: treePaths(repository.root),
            report: treeReport(repository.root),
        };

        await repository.write('agent_memory/untracked-note.md', 'memory untracked\n');
        try {
            expect(treeFingerprint(repository.root)).toBe(before.fingerprint);
            expect(treePaths(repository.root)).toStrictEqual(before.paths);
            expect(treeReport(repository.root)).toStrictEqual(before.report);
        } finally {
            await repository.remove('agent_memory/untracked-note.md');
        }
    });

    it('keeps agent_memory out of the per-path map', async (context) => {
        const repository = await createRepository(context);
        const paths = Object.keys(treePaths(repository.root));
        expect(paths).not.toContain('agent_memory/note.md');
        expect(paths.some((file) => file.startsWith('agent_memory/'))).toBe(false);

        await repository.write('agent_memory/untracked-note.md', 'memory untracked\n');
        try {
            const report = treeReport(repository.root);
            expect(
                Object.keys(report.treePaths).some((file) => file.startsWith('agent_memory/'))
            ).toBe(false);
            expect(
                Object.keys(report.untracked).some((file) => file.startsWith('agent_memory/'))
            ).toBe(false);
        } finally {
            await repository.remove('agent_memory/untracked-note.md');
        }
    });

    it('returns no drift for a fresh record after a memory write', async (context) => {
        const repository = await createRepository(context);
        await repository.write('agent_memory/note.md', 'memory changed\n');
        try {
            const report = treeReport(repository.root);
            expect(treePathDrift(report.treePaths, repository.root)).toStrictEqual([]);
            expect(untrackedDrift(report.untracked, report.untracked)).toStrictEqual([]);
        } finally {
            await repository.write('agent_memory/note.md', 'memory\n');
        }
    });

    it('still moves for a non-memory tracked edit and an untracked file', async (context) => {
        const repository = await createRepository(context);
        const before = treeReport(repository.root);

        await repository.write('tracked.txt', 'one changed further\n');
        try {
            const edited = treeReport(repository.root);
            expect(edited.tree).not.toBe(before.tree);
            expect(edited.treePaths).not.toStrictEqual(before.treePaths);
        } finally {
            await repository.write('tracked.txt', 'one changed\n');
        }

        await repository.write('untracked.txt', 'a');
        try {
            const untracked = treeReport(repository.root);
            expect(untracked.tree).not.toBe(before.tree);
            expect(Object.keys(untracked.untracked)).toContain('untracked.txt');
        } finally {
            await repository.remove('untracked.txt');
        }
    });
});
