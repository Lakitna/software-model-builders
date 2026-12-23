/**
The changed-scope predicate (`harness/gate/src/change-scope.ts`): the one mapping from the changed set
to the test work a scoped `test` gate runs. Over-selection is cheap, under-selection is a false green,
so the cases pin the fan-out (a shared package's dependents, the root suites), the deliberate no-run
(ledger/docs/config only), and the fail-closed refusals (a root manifest or test config, the shared
harness configs and build factory, the gate's selection/closure core files, and a path naming no
member).

RISK-harness-gate-22.
*/
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { selectTestScope, testCommand, type ChangedScope } from '../../src/change-scope';
import {
    workspaceMemberDirectories,
    workspaceMembers,
    type WorkspaceMember,
} from '../../src/workspace-members';

/**
The checkout root above `harness/gate/tests/unit`.
*/
const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

/**
A synthetic workspace fixture for the predicate's cases, not the checkout inventory: generic member
names carry the shapes the cases need (testable, testless, package GUI suite, no manifest), while
`workspaceMemberDirectories` below checks the real committed list.
*/
const MEMBERS: WorkspaceMember[] = [
    { directory: 'apps/alpha', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'apps/beta', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'apps/gamma', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'packages/alpha', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'packages/beta', hasManifest: true, hasTestScript: true, hasPackageSuite: true },
    { directory: 'packages/gamma', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    {
        directory: 'packages/testless',
        hasManifest: true,
        hasTestScript: false,
        hasPackageSuite: false,
    },
    {
        directory: 'harness/node-tool-build',
        hasManifest: true,
        hasTestScript: true,
        hasPackageSuite: false,
    },
    {
        directory: 'harness/oxlint-config',
        hasManifest: true,
        hasTestScript: true,
        hasPackageSuite: false,
    },
    {
        directory: 'harness/test-config',
        hasManifest: true,
        hasTestScript: true,
        hasPackageSuite: false,
    },
    {
        directory: 'harness/typescript-config',
        hasManifest: true,
        hasTestScript: true,
        hasPackageSuite: false,
    },
    {
        directory: 'harness/workspace-state',
        hasManifest: true,
        hasTestScript: true,
        hasPackageSuite: false,
    },
    { directory: 'harness/board', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'harness/serve', hasManifest: true, hasTestScript: false, hasPackageSuite: false },
    { directory: 'harness/gate', hasManifest: true, hasTestScript: true, hasPackageSuite: false },
    { directory: 'harness/bare', hasManifest: true, hasTestScript: false, hasPackageSuite: false },
];

const selectedScope = (changed: readonly string[]): ChangedScope => {
    const selection = selectTestScope(changed, MEMBERS);
    if (selection.kind !== 'selected') {
        throw new Error(`expected a selection, got a refusal: ${selection.reason}`);
    }
    return selection.scope;
};

const refusalOf = (changed: readonly string[]) => {
    const selection = selectTestScope(changed, MEMBERS);
    if (selection.kind !== 'unmappable') {
        throw new Error('expected the predicate to refuse');
    }
    return selection;
};

const compareStrings = (left: string, right: string): number =>
    left < right ? -1 : Number(left > right);

const fixtureDirectories: string[] = [];

afterEach(async () => {
    for (const directory of fixtureDirectories.splice(0)) {
        await rm(directory, { recursive: true, force: true });
    }
});

const git = (root: string, arguments_: string[]): string =>
    execFileSync('git', arguments_, { cwd: root, encoding: 'utf8' });

/**
A throwaway git repository whose committed tree carries a workspace of the given committed members.
Each member is a directory with a `package.json`; anything written after the commit is working-tree
only, which is exactly the new/deleted-member boundary the selection must fail closed on.
*/
async function createWorkspace(members: Record<string, unknown>): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'change-scope-'));
    fixtureDirectories.push(root);
    git(root, ['init', '--quiet']);
    git(root, ['config', 'core.autocrlf', 'false']);
    await writeFile(
        path.join(root, 'pnpm-workspace.yaml'),
        "packages:\n    - 'apps/*'\n    - 'packages/*'\n    - 'tools/*'\n"
    );
    await writeFile(
        path.join(root, 'package.json'),
        JSON.stringify({ name: 'fixture-root', scripts: { test: 'pnpm test' } })
    );
    for (const [directory, manifest] of Object.entries(members)) {
        await mkdir(path.join(root, directory), { recursive: true });
        await writeFile(path.join(root, directory, 'package.json'), JSON.stringify(manifest));
    }
    git(root, ['add', '.']);
    git(root, [
        '-c',
        'user.name=fixture',
        '-c',
        'user.email=fixture@example.com',
        'commit',
        '--quiet',
        '-m',
        'init',
    ]);
    return root;
}

describe('selectTestScope (RISK-harness-gate-22)', () => {
    // RISK-harness-gate-22: an app-local code change runs that app (its unit and e2e scripts) and the
    // site suite whose assembled input the app is.
    it('selects an app and the site suite for an app-local code change', () => {
        const scope = selectedScope(['apps/alpha/src/index.ts']);

        expect(scope.members).toStrictEqual([{ directory: 'apps/alpha', hasDependents: true }]);
        expect(scope.suites).toStrictEqual(['test:site']);
        expect(scope.changed).toStrictEqual(['apps/alpha/src/index.ts']);
    });

    // RISK-harness-gate-22: a shared package change runs every dependent too (pnpm resolves the fan-out
    // from `...{<dir>}`), and the site assembles the apps that consume it.
    it('selects a shared package and its dependents for a code change', () => {
        const scope = selectedScope(['packages/alpha/src/index.ts']);

        expect(scope.members).toStrictEqual([{ directory: 'packages/alpha', hasDependents: true }]);
        expect(scope.suites).toStrictEqual(['test:packages', 'test:site']);
    });

    // RISK-harness-gate-22: a package that is a root devDependency would make `...{<dir>}` select
    // the root package, whose `test` is the full chain. The member run excludes it and the root
    // suites are appended explicitly, so the record's scope matches what actually runs.
    it('selects a package and excludes the root package from its dependent fan-out', () => {
        const scope = selectedScope(['packages/gamma/src/index.ts']);

        expect(scope.members).toStrictEqual([{ directory: 'packages/gamma', hasDependents: true }]);
        expect(scope.suites).toStrictEqual(['test:packages', 'test:site']);
        expect(testCommand(scope, 'example-root')).toBe(
            'pnpm run test:prepare && pnpm -r --workspace-concurrency=4 --filter "...{packages/gamma}" --filter "!example-root" --filter "!./apps/*" test && pnpm -r --workspace-concurrency=1 --filter "...{packages/gamma}" --filter "!example-root" --filter "!./packages/*" --filter "!./harness/*" --filter "!./tools/*" test && pnpm test:packages && pnpm test:site'
        );
    });

    // RISK-harness-gate-22: harness/typescript-config is the other root devDependency whose fan-out
    // reaches the root; it is excluded the same way, and the shared preset adds the package GUI
    // and site suites because every app and package config bootstraps through it.
    it('selects harness/typescript-config and excludes the root package', () => {
        const scope = selectedScope(['harness/typescript-config/base.json']);

        expect(scope.members).toStrictEqual([
            { directory: 'harness/typescript-config', hasDependents: true },
        ]);
        expect(scope.suites).toStrictEqual(['test:packages', 'test:site']);
        expect(testCommand(scope, 'example-root')).toContain('--filter "!example-root"');
        expect(testCommand(scope, 'example-root')).toContain(
            'test && pnpm test:packages && pnpm test:site'
        );
    });

    // RISK-harness-gate-22: harness/test-config owns createServeCommand and both factory halves, the
    // shared config every GUI suite boots through; its delta refuses and names the full gate.
    it('refuses a harness/test-config delta, naming the full gate', () => {
        const refusal = refusalOf(['harness/test-config/src/index.ts']);

        expect(refusal.paths).toStrictEqual(['harness/test-config/src/index.ts']);
        expect(refusal.reason).toContain('the full test gate runs instead');
    });

    // RISK-harness-gate-22: harness/node-tool-build is the shared CLI bundling factory every bundle
    // build boots through; its delta refuses and names the full gate too.
    it('refuses a harness/node-tool-build delta, naming the full gate', () => {
        const refusal = refusalOf(['harness/node-tool-build/src/index.ts']);

        expect(refusal.paths).toStrictEqual(['harness/node-tool-build/src/index.ts']);
        expect(refusal.reason).toContain('the full test gate runs instead');
    });

    // RISK-harness-gate-22: a spec edit cannot break a dependent, so only the owning member's suite
    // runs.
    it("selects a test-only change's member alone, with no dependents", () => {
        const scope = selectedScope(['packages/gamma/tests/unit/model.test.ts']);

        expect(scope.members).toStrictEqual([
            { directory: 'packages/gamma', hasDependents: false },
        ]);
        expect(scope.suites).toStrictEqual([]);
    });

    // RISK-harness-gate-22: a package with a GUI suite keeps it in the root `test:packages` chain, so
    // a spec edit there must add that suite, not just the package's unit script.
    it('selects the component suite for a package GUI-suite test change', () => {
        const scope = selectedScope(['packages/beta/tests/e2e/chrome.spec.ts']);

        expect(scope.members).toStrictEqual([{ directory: 'packages/beta', hasDependents: false }]);
        expect(scope.suites).toStrictEqual(['test:packages']);
    });

    // RISK-harness-gate-22: a ledger or docs-only delta selects no suite and records why; it never
    // becomes a vacuous `0 passed` run.
    it('selects nothing and says why for a ledger or docs-only change', () => {
        const scope = selectedScope(['agent_memory/tests.md', 'tests/RISKS.md']);

        expect(scope.members).toStrictEqual([]);
        expect(scope.suites).toStrictEqual([]);
        expect(scope.reason).toContain('no test suite reads the changed paths');
        expect(testCommand(scope, 'example-root')).toBeUndefined();
    });

    // RISK-harness-gate-22: the root formatter configs are no-test paths: an oxfmt config delta
    // selects no suite and records why rather than failing closed.
    it('selects nothing and says why for an oxfmt config change', () => {
        const scope = selectedScope([
            '.oxfmtrc.json',
            '.oxfmtrc.jsonc',
            'oxfmt.config.ts',
            'oxfmt.config.mts',
        ]);

        expect(scope.members).toStrictEqual([]);
        expect(scope.suites).toStrictEqual([]);
        expect(scope.reason).toContain('no test suite reads the changed paths');
    });

    // RISK-harness-gate-22: the boundary engine config files are root configs too; neither the
    // TypeScript config nor the JSON fallback runs a test tier.
    it('selects nothing and says why for an oxcruise config change', () => {
        const scope = selectedScope(['oxcruise.config.ts', '.oxcruiserc.json']);

        expect(scope.members).toStrictEqual([]);
        expect(scope.suites).toStrictEqual([]);
        expect(scope.reason).toContain('no test suite reads the changed paths');
    });

    // RISK-harness-gate-22: an oxlint root config (TS config or JSON fallback) selects no suite.
    it('selects nothing and says why for an oxlint config change', () => {
        const scope = selectedScope(['oxlint.config.ts', '.oxlintrc.json']);

        expect(scope.members).toStrictEqual([]);
        expect(scope.suites).toStrictEqual([]);
        expect(scope.reason).toContain('no test suite reads the changed paths');
    });

    // RISK-harness-gate-22: a harness member with no dependents and no app suite runs only itself.
    it('selects a harness member alone, with no app suite', () => {
        const scope = selectedScope(['harness/board/src/cli.ts']);

        expect(scope.members).toStrictEqual([{ directory: 'harness/board', hasDependents: true }]);
        expect(scope.suites).toStrictEqual([]);
    });

    // RISK-harness-gate-22: a member with no runnable test script and no root suite must refuse
    // the selection rather than report a vacuous pass.
    it('refuses a member delta whose test script is missing', () => {
        const refusal = refusalOf(['harness/bare/src/index.ts']);

        expect(refusal.paths).toStrictEqual(['harness/bare']);
        expect(refusal.reason).toContain(
            'no selected workspace member has a runnable `test` script'
        );
    });

    // RISK-harness-gate-22: the root manifest, lockfile and test configs reach the whole tier through a
    // mechanism the predicate cannot map, so they refuse and name the full gate.
    it('refuses a root manifest, lockfile or test config, naming the full gate', () => {
        const refusal = refusalOf(['playwright.config.ts', 'package.json', 'pnpm-lock.yaml']);

        expect(refusal.paths).toStrictEqual([
            'package.json',
            'playwright.config.ts',
            'pnpm-lock.yaml',
        ]);
        expect(refusal.reason).toContain('the full test gate runs instead');
    });

    const CORE_GATE_FILES = [
        'harness/gate/src/change-scope-classify.ts',
        'harness/gate/src/change-scope.ts',
        'harness/gate/src/check-result.ts',
        'harness/gate/src/check-result/analyse.ts',
        'harness/gate/src/check-result/collect.ts',
        'harness/gate/src/check-result/findings-record.ts',
        'harness/gate/src/check-result/findings-result.ts',
        'harness/gate/src/check-result/parse.ts',
        'harness/gate/src/check-result/scope.ts',
        'harness/gate/src/gate-plan.ts',
        'harness/gate/src/gate.ts',
        'harness/gate/src/test-baseline.ts',
        'harness/gate/src/ticket-scope.ts',
        'harness/gate/src/workspace-members.ts',
    ];

    // RISK-harness-gate-22: the shared harness configs, the build factory, the gate's selection/closure
    // core and an unknown path are all fail-closed, even when another path in the delta is scoped.
    it('refuses the shared harness configs, the build factory, the gate and an unknown path', () => {
        const refusal = refusalOf([
            'apps/alpha/src/index.ts',
            'harness/node-tool-build/src/index.ts',
            'unknown/file.ts',
            'harness/serve/src/serve.ts',
            'harness/test-config/src/index.ts',
            ...CORE_GATE_FILES,
        ]);

        expect(refusal.paths).toStrictEqual([
            ...CORE_GATE_FILES,
            'harness/node-tool-build/src/index.ts',
            'harness/serve/src/serve.ts',
            'harness/test-config/src/index.ts',
            'unknown/file.ts',
        ]);
    });

    // RISK-harness-gate-22: harness/gate is a leaf member; a non-selection gate change scopes to it
    // alone with no dependents and no root suite.
    it('selects the harness/gate member for a non-selection gate change', () => {
        const scope = selectedScope(['harness/gate/src/verify.ts']);

        expect(scope.members).toStrictEqual([{ directory: 'harness/gate', hasDependents: true }]);
        expect(scope.suites).toStrictEqual([]);
    });

    // RISK-harness-gate-22: a gate spec edit is test-only, so only the harness/gate member's suite
    // runs, with no dependents.
    it('selects the harness/gate member alone for a test-only gate change', () => {
        const scope = selectedScope(['harness/gate/tests/unit/gate-tree.test.ts']);

        expect(scope.members).toStrictEqual([{ directory: 'harness/gate', hasDependents: false }]);
        expect(scope.suites).toStrictEqual([]);
    });

    // RISK-harness-gate-22: the gate's own vitest config is code, not a selection core file; it scopes
    // to the harness/gate member and adds no root suite.
    it('selects the harness/gate member for a gate vitest config change', () => {
        const scope = selectedScope(['harness/gate/vitest.config.ts']);

        expect(scope.members).toStrictEqual([{ directory: 'harness/gate', hasDependents: true }]);
        expect(scope.suites).toStrictEqual([]);
    });

    // RISK-harness-gate-22: a path under a workspace tier that names no member is a new or deleted
    // member; it must refuse, not yield an empty selection the run would report as `0 passed`.
    it('refuses a path that names no workspace member, not an empty selection', () => {
        const refusal = refusalOf(['apps/ghost/src/index.ts']);

        expect(refusal.paths).toStrictEqual(['apps/ghost/src/index.ts']);
    });

    // RISK-harness-gate-22: an unknown root path is not silently docs; it refuses.
    it('refuses an unknown root path', () => {
        expect(refusalOf(['Makefile']).paths).toStrictEqual(['Makefile']);
    });

    // RISK-harness-gate-22: an empty delta proves nothing, so a default changed run fails closed to the
    // full gate.
    it('refuses an empty changed set', () => {
        const refusal = refusalOf([]);

        expect(refusal.paths).toStrictEqual([]);
        expect(refusal.reason).toContain('the full test gate runs instead');
    });
});

describe('testCommand (RISK-harness-gate-22)', () => {
    // RISK-harness-gate-22: the member run uses one directory-scoped filter per changed member, so the
    // plain `...[HEAD]` selector (which reaches the root) is never used, excludes the root package
    // itself, and the root suites append after it.
    it('scopes the member run, excludes the root and appends the root suites', () => {
        const scope = selectedScope(['apps/alpha/src/index.ts']);

        expect(testCommand(scope, 'example-root')).toBe(
            'pnpm run test:prepare && pnpm -r --workspace-concurrency=1 --filter "...{apps/alpha}" --filter "!example-root" --filter "!./packages/*" --filter "!./harness/*" --filter "!./tools/*" test && pnpm test:site'
        );
    });

    // RISK-harness-gate-22: a test-only change runs the member alone, with no dependent fan-out.
    it('runs the member alone for a test-only change', () => {
        const scope = selectedScope(['packages/gamma/tests/unit/model.test.ts']);

        expect(testCommand(scope, 'example-root')).toBe(
            'pnpm run test:prepare && pnpm -r --workspace-concurrency=4 --filter "{packages/gamma}" --filter "!example-root" --filter "!./apps/*" test'
        );
    });

    // RISK-harness-gate-37: an app test-only change selects its app alone, but the app phase still
    // runs because the guard keeps the `apps/` disjunct beside `hasDependents`.
    it('runs the app phase for an app test-only change', () => {
        const scope = selectedScope(['apps/alpha/tests/unit/x.test.ts']);

        expect(scope.members).toStrictEqual([{ directory: 'apps/alpha', hasDependents: false }]);
        expect(scope.suites).toStrictEqual([]);
        expect(testCommand(scope, 'example-root')).toBe(
            'pnpm run test:prepare && pnpm -r --workspace-concurrency=1 --filter "{apps/alpha}" --filter "!example-root" --filter "!./packages/*" --filter "!./harness/*" --filter "!./tools/*" test'
        );
    });
});

describe('workspaceMemberDirectories (RISK-harness-gate-22)', () => {
    // RISK-harness-gate-22: the member list comes from the one workspace source, in sorted order, and
    // never includes the root package.
    it('lists the workspace members and excludes the root', () => {
        const directories = workspaceMemberDirectories(ROOT);

        expect(directories.length).toBeGreaterThan(0);
        expect(directories.some((directory) => directory.startsWith('apps/'))).toBe(true);
        expect(directories.some((directory) => directory.startsWith('harness/'))).toBe(true);
        expect(directories.some((directory) => directory.startsWith('packages/'))).toBe(true);
        expect(directories).not.toContain('.');
        expect(directories).toStrictEqual(directories.toSorted(compareStrings));
    });
});

describe('workspaceMembers from the committed baseline (RISK-harness-gate-22)', () => {
    // RISK-harness-gate-22: the member list is the committed tree, so a directory added only to the
    // working tree is not a member and its delta is refused instead of selected and proven empty.
    it('does not list a member that exists only in the working tree, so its delta is refused', async () => {
        const root = await createWorkspace({
            'tools/existing': { name: 'existing', scripts: { test: 'vitest run' } },
        });
        await mkdir(path.join(root, 'tools/new'), { recursive: true });
        await writeFile(
            path.join(root, 'tools/new/package.json'),
            JSON.stringify({ name: 'new', scripts: { test: 'vitest run' } })
        );

        const members = workspaceMembers(root);
        expect(members).toStrictEqual([
            {
                directory: 'tools/existing',
                hasManifest: true,
                hasTestScript: true,
                hasPackageSuite: false,
            },
        ]);

        const selection = selectTestScope(['tools/new/src/index.ts'], members);
        expect(selection.kind).toBe('unmappable');
    });

    // RISK-harness-gate-22: a committed member whose manifest has no `test` script and whose delta selects
    // no root suite must refuse, not close green with nothing run.
    it('refuses when no selected member has a test script and no suite is selected', async () => {
        const root = await createWorkspace({
            'packages/bare': { name: 'bare', scripts: { lint: 'oxlint' } },
        });

        const members = workspaceMembers(root);
        expect(members).toStrictEqual([
            {
                directory: 'packages/bare',
                hasManifest: true,
                hasTestScript: false,
                hasPackageSuite: false,
            },
        ]);

        const selection = selectTestScope(['packages/bare/tests/unit/model.test.ts'], members);
        expect(selection.kind).toBe('unmappable');
        if (selection.kind === 'unmappable') {
            expect(selection.paths).toStrictEqual(['packages/bare']);
        }
    });

    // RISK-harness-gate-22: a member deleted from the working tree still appears in the committed list
    // but has no manifest and no runnable script, so its delta refuses rather than selecting a filter
    // that matches nothing and exits 0.
    it('refuses a member deleted from the working tree, though the baseline still names it', async () => {
        const root = await createWorkspace({
            'tools/gone': { name: 'gone', scripts: { test: 'vitest run' } },
        });
        await rm(path.join(root, 'tools/gone'), { recursive: true, force: true });

        const members = workspaceMembers(root);
        expect(members).toStrictEqual([
            {
                directory: 'tools/gone',
                hasManifest: false,
                hasTestScript: false,
                hasPackageSuite: false,
            },
        ]);

        const selection = selectTestScope(['tools/gone/src/index.ts'], members);
        expect(selection.kind).toBe('unmappable');
    });

    // RISK-harness-gate-22: a deleted package still yields a `packages/` path, which would otherwise add
    // `test:packages`/`test:site`, so the missing manifest must refuse it before suites are added.
    it('refuses a packages member deleted from the working tree, despite its suites', async () => {
        const root = await createWorkspace({
            'packages/gone': { name: 'gone', scripts: { test: 'vitest run' } },
        });
        await rm(path.join(root, 'packages/gone'), { recursive: true, force: true });

        const members = workspaceMembers(root);
        expect(members).toStrictEqual([
            {
                directory: 'packages/gone',
                hasManifest: false,
                hasTestScript: false,
                hasPackageSuite: false,
            },
        ]);

        const selection = selectTestScope(['packages/gone/src/index.ts'], members);
        expect(selection.kind).toBe('unmappable');
        if (selection.kind === 'unmappable') {
            expect(selection.paths).toStrictEqual(['packages/gone/src/index.ts']);
        }
    });

    // RISK-harness-gate-22: a member whose manifest carries a package GUI suite is flagged for the
    // root `test:packages` chain from that script, not from a product name in the gate.
    it('marks a member with a package GUI suite from its manifest', async () => {
        const root = await createWorkspace({
            'packages/suite': {
                name: 'suite',
                scripts: { test: 'vitest run', 'test:e2e': 'playwright test' },
            },
        });

        expect(workspaceMembers(root)).toStrictEqual([
            {
                directory: 'packages/suite',
                hasManifest: true,
                hasTestScript: true,
                hasPackageSuite: true,
            },
        ]);
    });

    // RISK-harness-gate-22: a deleted app would otherwise add `test:site` and run it against a stale
    // assembly; the missing manifest refuses its delta like a deleted package.
    it('refuses an apps member deleted from the working tree, despite its suite', async () => {
        const root = await createWorkspace({
            'apps/gone': { name: 'gone', scripts: { test: 'vitest run' } },
        });
        await rm(path.join(root, 'apps/gone'), { recursive: true, force: true });

        const members = workspaceMembers(root);
        expect(members).toStrictEqual([
            {
                directory: 'apps/gone',
                hasManifest: false,
                hasTestScript: false,
                hasPackageSuite: false,
            },
        ]);

        const selection = selectTestScope(['apps/gone/src/index.ts'], members);
        expect(selection.kind).toBe('unmappable');
        if (selection.kind === 'unmappable') {
            expect(selection.paths).toStrictEqual(['apps/gone/src/index.ts']);
        }
    });
});
