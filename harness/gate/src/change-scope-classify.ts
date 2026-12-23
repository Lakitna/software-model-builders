/**
The path classification half of `change-scope`: decide whether a path is no-test, refused, or
inside a committed workspace member, and format the selection wording.
*/
import type { WorkspaceMember } from './workspace-members';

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
Path prefixes whose own suite is the root chain or every GUI suite's server: the shared configs a
suite boots through, the shared CLI bundling factory and the static server. A delta here fails
closed rather than trusting the selection.
*/
const REFUSED_PREFIXES = ['harness/test-config/', 'harness/node-tool-build/', 'harness/serve/'];

/**
The gate's selection and closure core: the changed-scope predicate, the declared-delta resolver,
the planner/runner, the member and baseline readers and the `check-result` closure module. They
judge whether a scoped record covers the delta, so a delta here fails closed; every other
non-doc `harness/gate/**` path falls through to the leaf `harness/gate` member branch (a `.md` doc or
ledger under it is no-test first).
*/
const REFUSED_FILES = new Set([
    'harness/gate/src/change-scope.ts',
    'harness/gate/src/change-scope-classify.ts',
    'harness/gate/src/ticket-scope.ts',
    'harness/gate/src/gate-plan.ts',
    'harness/gate/src/gate.ts',
    'harness/gate/src/workspace-members.ts',
    'harness/gate/src/test-baseline.ts',
    'harness/gate/src/check-result.ts',
    'harness/gate/src/check-result/analyse.ts',
    'harness/gate/src/check-result/collect.ts',
    'harness/gate/src/check-result/findings-record.ts',
    'harness/gate/src/check-result/findings-result.ts',
    'harness/gate/src/check-result/parse.ts',
    'harness/gate/src/check-result/scope.ts',
]);

const ROOT_CONFIG_FILES = new Set([
    '.gitignore',
    '.oxfmtrc.json',
    '.oxfmtrc.jsonc',
    '.oxcruiserc.json',
]);
const ROOT_CONFIG_PREFIXES = [
    'oxfmt.config.',
    'oxlint.config.',
    '.oxlintrc.',
    'knip.json',
    'oxcruise.config.',
];

export const compareStrings = (left: string, right: string): number =>
    left < right ? -1 : Number(left > right);

export const toPosix = (value: string): string => value.replaceAll('\\', '/').replace(/^\.\//u, '');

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

export type Classification =
    | { readonly kind: 'no-test' }
    | { readonly kind: 'refused' }
    | {
          readonly kind: 'member';
          readonly member: WorkspaceMember;
          readonly isTestOnly: boolean;
      };

export const classify = (road: string, members: readonly WorkspaceMember[]): Classification => {
    if (isNoTestPath(road)) {
        return { kind: 'no-test' };
    }
    if (
        REFUSED_ROOT_FILES.has(road) ||
        REFUSED_FILES.has(road) ||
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

export const plural = (count: number, singular: string): string =>
    `${String(count)} ${singular}${count === 1 ? '' : 's'}`;

export const selectionReason = (members: number, suites: number): string =>
    `changed scope: ${plural(members, 'member')}, ${plural(suites, 'root suite')}`;
