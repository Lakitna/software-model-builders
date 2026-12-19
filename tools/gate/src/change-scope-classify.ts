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
export const PACKAGE_SUITE_MEMBERS = new Set([
    'packages/ui',
    'packages/svg',
    'packages/e2e-support',
]);

/**
A tool change with a reader outside pnpm's graph: `packages/typescript-config` spawns the
scaffolder from its tests, and no `package.json` edge records that.
*/
export const MEMBER_READERS: Readonly<Record<string, readonly string[]>> = {
    'tools/scaffold': ['packages/typescript-config'],
};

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
    'eslint.config.',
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
