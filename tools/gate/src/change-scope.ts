/**
Map a changed-file set to the test work the `test` gate can prove, or refuse a delta it cannot map.

`pnpm gate test --full` runs every tier, which is the wall-clock cost the sprint surveys name. The
default `pnpm gate test` runs a changed scope, so the same gate runs only the workspace members the
delta reaches (and, through pnpm's own `...{<dir>}` filter, every dependent), plus the root suites the
delta reaches. The mapping is one predicate so a reviewer can read it and its cases and decide the
logic is sound; the record stores the selection it applied (`GateRecord.scope`).

Soundness is the point: over-selection is cheap, under-selection is a false green. A delta the tier
reads but this predicate cannot map — the root manifest, the lockfile, the root test configs, the
shared test/build config, the build family, the assembled site, the gate itself, or a new/deleted
member — refuses and names the full `pnpm gate test --full`; `gate.ts` then fails closed to the full
suite.
A path no suite in the tier reads (a ledger, `agent_memory/`, a lint/knip/depcruise config) selects
nothing and records why.

The package closure is not re-derived here: `members` is the workspace member list read from
`pnpm-workspace.yaml`, and the command lets pnpm resolve each changed member's dependents. The delta
is `changedFiles()` in `@repo/workspace-state`, never a second git listing.
*/
import type { WorkspaceMember } from './workspace-members';

/**
A workspace member directory (POSIX, repo-relative) and whether its dependents must run too.
*/
export interface SelectedMember {
    readonly directory: string;
    readonly hasDependents: boolean;
}

/**
The root suite scripts the scoped run adds after the member tests.
*/
export type TestSuite = 'test:packages' | 'test:site';

/**
The selection a default `test` run applied; stored on the gate record as `scope`.
*/
export interface ChangedScope {
    readonly kind: 'changed';
    readonly changed: readonly string[];
    readonly members: readonly SelectedMember[];
    readonly suites: readonly TestSuite[];
    readonly reason: string;
}

/**
A run that proved the whole test tier. An older record with no `scope` also reads as full.
*/
export interface FullScope {
    readonly kind: 'full';
    readonly reason?: string;
}

export type GateScope = FullScope | ChangedScope;

/**
A value that is a plain JSON object, so a malformed `scope` read off a record is classified rather
than thrown on.
*/
const isJsonObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/**
Whether `scope` marks a full run: an absent scope (a record written before the field existed) or a
`kind: "full"` fallback. Anything else — a `kind: "changed"` selection, a string, `null` — is not
full, so a present-but-malformed scope can never read as one.
*/
export const isFullScope = (scope: unknown): scope is FullScope | undefined =>
    scope === undefined || (isJsonObject(scope) && scope.kind === 'full');

/**
Whether `scope` is a well-formed changed selection: string paths, members carrying a directory and a
dependents flag, and the two root-suite names. A present scope that fails this is malformed evidence
and fails closed, never a full run and never a throw.
*/
export const isChangedScope = (scope: unknown): scope is ChangedScope =>
    isJsonObject(scope) &&
    scope.kind === 'changed' &&
    Array.isArray(scope.changed) &&
    scope.changed.every((path) => typeof path === 'string') &&
    Array.isArray(scope.members) &&
    scope.members.every(
        (member) =>
            isJsonObject(member) &&
            typeof member.directory === 'string' &&
            typeof member.hasDependents === 'boolean'
    ) &&
    Array.isArray(scope.suites) &&
    scope.suites.every((suite) => suite === 'test:packages' || suite === 'test:site') &&
    typeof scope.reason === 'string';

/**
The predicate's answer: a reviewable selection, or the paths that force the full gate.
*/
export type ScopeSelection =
    | { readonly kind: 'selected'; readonly scope: ChangedScope }
    | { readonly kind: 'unmappable'; readonly paths: readonly string[]; readonly reason: string };

const FULL_GATE = 'pnpm gate test --full';

/**
Root paths the test tier reads through a mechanism the predicate cannot map.
*/
const REFUSED_ROOT_FILES = new Set([
    'package.json',
    'pnpm-workspace.yaml',
    'pnpm-lock.yaml',
    'playwright.config.ts',
    'vitest.config.ts',
]);

/**
Paths whose own suite is the root chain or every GUI suite's server: the build family, the two
shared configs a suite boots through, the assembled site, and the gate/selection machinery. A delta
here fails closed rather than trusting the selection.
*/
const REFUSED_PREFIXES = [
    'packages/test-config/',
    'packages/build-config/',
    'tools/build/',
    'tools/gate/',
    'site/',
    'tests/site/',
];

/**
Member tiers whose GUI suite is the root `test:packages` chain, not the member's `test` script.
*/
const PACKAGE_SUITE_MEMBERS = new Set(['packages/ui', 'packages/svg', 'packages/e2e-support']);

/**
A tool change with a reader outside pnpm's graph: `packages/typescript-config` spawns the
scaffolder from its tests, and no `package.json` edge records that.
*/
const MEMBER_READERS: Readonly<Record<string, readonly string[]>> = {
    'tools/scaffold': ['packages/typescript-config'],
};

const ROOT_CONFIG_FILES = new Set(['.gitignore', '.prettierignore']);
const ROOT_CONFIG_PREFIXES = ['.prettierrc', 'eslint.config.', 'knip.json', '.dependency-cruiser.'];

const compareStrings = (left: string, right: string): number =>
    left < right ? -1 : Number(left > right);

const toPosix = (value: string): string => value.replaceAll('\\', '/').replace(/^\.\//u, '');

const isRootConfig = (road: string): boolean =>
    !road.includes('/') &&
    (ROOT_CONFIG_FILES.has(road) ||
        ROOT_CONFIG_PREFIXES.some((prefix) => road.startsWith(prefix)) ||
        /^tsconfig.*\.json$/u.test(road));

/**
A path whose bytes no suite in the test tier reads: docs and ledgers, the agents' memory and
instructions, root lint/format/type configs, and the workspace-conformance tier (which `verify`
runs, not `test`). This is the deliberate no-run case, not an unmapped one.
*/
const isNoTestPath = (road: string): boolean =>
    road.endsWith('.md') ||
    road === 'LICENSE' ||
    road.startsWith('agent_memory/') ||
    road.startsWith('.agents/') ||
    road.startsWith('.opencode/') ||
    road.startsWith('.vscode/') ||
    road.startsWith('.github/') ||
    road.startsWith('tests/workspace/') ||
    isRootConfig(road);

type Classification =
    | { readonly kind: 'no-test' }
    | { readonly kind: 'refused' }
    | {
          readonly kind: 'member';
          readonly member: WorkspaceMember;
          readonly isTestOnly: boolean;
      };

const classify = (road: string, members: readonly WorkspaceMember[]): Classification => {
    if (isNoTestPath(road)) {
        return { kind: 'no-test' };
    }
    if (
        REFUSED_ROOT_FILES.has(road) ||
        REFUSED_PREFIXES.some((prefix) => road.startsWith(prefix))
    ) {
        return { kind: 'refused' };
    }
    const member = members.find(
        (candidate) => road === candidate.directory || road.startsWith(`${candidate.directory}/`)
    );
    if (member !== undefined) {
        // A member the baseline names but whose manifest the working tree no longer carries is
        // deleted: its filter matches nothing, so selecting it would record a run that never happened.
        if (!member.hasManifest) {
            return { kind: 'refused' };
        }
        const rest = road.slice(member.directory.length).replace(/^\//u, '');
        return { kind: 'member', member, isTestOnly: rest.startsWith('tests/') };
    }
    // A path under a workspace tier that names no committed member is a new member, whose scripts the
    // baseline cannot describe; anything else outside the tiers is unmapped too.
    return { kind: 'refused' };
};

const plural = (count: number, singular: string): string =>
    `${String(count)} ${singular}${count === 1 ? '' : 's'}`;

const selectionReason = (members: number, suites: number): string =>
    `changed scope: ${plural(members, 'member')}, ${plural(suites, 'root suite')}`;

const addMember = (
    members: Map<string, SelectedMember>,
    directory: string,
    hasDependents: boolean
): void => {
    const existing = members.get(directory);
    if (existing === undefined || (hasDependents && !existing.hasDependents)) {
        members.set(directory, { directory, hasDependents });
    }
};

const addSuites = (suites: Set<TestSuite>, road: string, isTestOnly: boolean): void => {
    const isPackage = road.startsWith('packages/');
    if (!isTestOnly && isPackage) {
        suites.add('test:packages');
        suites.add('test:site');
        return;
    }
    if (isPackage && PACKAGE_SUITE_MEMBERS.has(road)) {
        suites.add('test:packages');
        return;
    }
    if (!isTestOnly && road.startsWith('apps/')) {
        suites.add('test:site');
    }
};

/**
Select the test work `changed` needs, or refuse the paths the tier cannot map.

`members` is the committed workspace member list (`workspaceMembers()`); it is an explicit argument
so the predicate is pure and its cases are synthetic. A test-only change (under a member's `tests/`)
selects that member alone unless it is a component suite (`test:packages`); a spec edit cannot break
a dependent. A code change selects the member and its dependents through pnpm. A delta of only
no-test paths selects nothing and says why; an empty delta, a path under a workspace tier that names
no member, a committed member whose working-tree manifest is gone (deleted), or a selection whose
every member lacks a runnable `test` script while no root suite runs refuses rather than reporting a
vacuous pass.
*/
export const selectTestScope = (
    changed: readonly string[],
    members: readonly WorkspaceMember[]
): ScopeSelection => {
    const paths = [
        ...new Set(changed.map((road) => toPosix(road)).filter((road) => road !== '')),
    ].toSorted(compareStrings);
    if (paths.length === 0) {
        return {
            kind: 'unmappable',
            paths: [],
            reason: `the changed set is empty, so no scope can be proven; run the full \`${FULL_GATE}\``,
        };
    }

    const refused: string[] = [];
    const selected = new Map<string, SelectedMember>();
    const suites = new Set<TestSuite>();
    let hasRunnableMember = false;
    for (const road of paths) {
        const classification = classify(road, members);
        if (classification.kind === 'refused') {
            refused.push(road);
            continue;
        }
        if (classification.kind === 'no-test') {
            continue;
        }
        const { member, isTestOnly } = classification;
        addMember(selected, member.directory, !isTestOnly);
        hasRunnableMember ||= member.hasTestScript;
        addSuites(suites, member.directory, isTestOnly);
        const readers = MEMBER_READERS[member.directory] ?? [];
        for (const readerDirectory of readers) {
            const reader = members.find((candidate) => candidate.directory === readerDirectory);
            if (reader === undefined) {
                continue;
            }
            addMember(selected, reader.directory, false);
            hasRunnableMember ||= reader.hasTestScript;
        }
    }

    if (refused.length > 0) {
        return {
            kind: 'unmappable',
            paths: refused,
            reason: `the delta touches ${plural(refused.length, 'path')} the test tier cannot map (${refused.join(', ')}); run the full \`${FULL_GATE}\``,
        };
    }

    const orderedSuites = (['test:packages', 'test:site'] as const).filter((suite) =>
        suites.has(suite)
    );
    if (selected.size === 0 && orderedSuites.length === 0) {
        return {
            kind: 'selected',
            scope: {
                kind: 'changed',
                changed: paths,
                members: [],
                suites: [],
                reason: 'no test suite reads the changed paths (ledger, docs or config only)',
            },
        };
    }

    if (!hasRunnableMember && selected.size > 0 && orderedSuites.length === 0) {
        const directories = selected.keys().toArray().toSorted(compareStrings);
        return {
            kind: 'unmappable',
            paths: directories,
            reason: `no selected workspace member has a runnable \`test\` script and no root suite is selected (${directories.join(', ')}); run the full \`${FULL_GATE}\``,
        };
    }

    return {
        kind: 'selected',
        scope: {
            kind: 'changed',
            changed: paths,
            members: selected
                .values()
                .toArray()
                .toSorted((left, right) => compareStrings(left.directory, right.directory)),
            suites: orderedSuites,
            reason: selectionReason(selected.size, orderedSuites.length),
        },
    };
};

/**
The shell command a selection runs, or `undefined` when no suite reads the delta.

`pnpm run build:tools` is the same pre-step `pnpm test` runs; the member run is
`pnpm -r --workspace-concurrency=1` with one directory-scoped filter per changed member. `...{<dir>}`
adds every dependent; `{<dir>}` is the member alone (a test-only change). `--filter "!<root>"`
removes the workspace root, which devDepends on the shared config packages and whose `test` script is
the full chain; the root suites the delta reaches are appended explicitly, so excluding it neither
drops a suite nor records a scope that omits the full run.
*/
export const testCommand = (scope: ChangedScope, rootPackage: string): string | undefined => {
    const { members, suites } = scope;
    if (members.length === 0 && suites.length === 0) {
        return undefined;
    }
    const parts = ['pnpm run build:tools'];
    if (members.length > 0) {
        const filters = [
            ...members.map((member) => {
                const filter = member.hasDependents
                    ? `...{${member.directory}}`
                    : `{${member.directory}}`;
                return `--filter "${filter}"`;
            }),
            `--filter "!${rootPackage}"`,
        ].join(' ');
        parts.push(`pnpm -r --workspace-concurrency=1 ${filters} test`);
    }
    for (const suite of suites) {
        parts.push(`pnpm ${suite}`);
    }
    return parts.join(' && ');
};
