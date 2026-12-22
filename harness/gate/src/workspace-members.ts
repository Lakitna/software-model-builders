/**
The workspace membership and the script flag the changed-scope selection needs.

Membership is the committed baseline (`git ls-tree HEAD`), not the live directories, so a member added
after the last commit is unmappable and fails closed instead of being selected and proving nothing. A
member the committed list names but whose directory the working tree no longer carries (a deleted
member) has no manifest and no runnable script; the selection refuses it rather than running a filter
that matches nothing. Whether a member can run tests is read from its working-tree `package.json`,
which is the manifest pnpm executes. A missing workspace file or git listing throws: a degraded member
list would under-select, which the selection exists to avoid.
*/
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { readGitExact } from '@repo/harness-workspace-state';

/**
A committed workspace member: its directory, whether its `package.json` still exists in the working
tree, whether that manifest carries a runnable `test` script, and whether it carries a package GUI
suite (`test:e2e`). Membership comes from the committed baseline; `hasManifest` and the scripts come
from the working tree pnpm runs. A member whose manifest is gone is deleted, and the selection must
refuse it rather than run an empty filter.
*/
export interface WorkspaceMember {
    readonly directory: string;
    readonly hasManifest: boolean;
    readonly hasTestScript: boolean;
    readonly hasPackageSuite: boolean;
}

const compareStrings = (left: string, right: string): number =>
    left < right ? -1 : Number(left > right);

const PACKAGE_GLOB = /^\s*-\s*['"]?(?<glob>[^'"\s:]+)\/\*['"]?\s*$/u;

/**
Turn a workspace glob (only `*` is meaningful here) into an anchored pattern where `*` matches one
path segment, so `apps/*` matches `apps/x` but neither `apps` nor `apps/x/y`.
*/
const globToRegExp = (glob: string): RegExp =>
    new RegExp(`^${glob.replaceAll('*', '[^/]+')}$`, 'u');

/**
A value that is a plain JSON object, so its fields can be read without an assertion.
*/
const isJsonObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/**
Read a JSON object from disk, throwing for anything but a single object: the caller needs the field,
and a malformed manifest cannot be trusted either way.
*/
const readJsonObject = (file: string): Record<string, unknown> => {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    if (!isJsonObject(parsed)) {
        throw new Error(`${file} is not a JSON object`);
    }
    return parsed;
};

/**
Whether a member's working-tree `package.json` exists. A committed member whose manifest is gone is
deleted, and the selection refuses it rather than running a filter that matches nothing.
*/
const hasWorkingManifest = (root: string, directory: string): boolean =>
    existsSync(path.resolve(root, directory, 'package.json'));

/**
Whether a member's working-tree `package.json` carries a non-empty script. A missing or unreadable
manifest reads as no script, so a deleted member cannot close green on nothing.
*/
const hasScript = (root: string, directory: string, scriptName: string): boolean => {
    try {
        const { scripts } = readJsonObject(path.resolve(root, directory, 'package.json'));
        if (!isJsonObject(scripts)) {
            return false;
        }
        const script = scripts[scriptName];
        return typeof script === 'string' && script.trim() !== '';
    } catch {
        return false;
    }
};

/**
Whether a member's working-tree `package.json` carries a non-empty `test` script.
*/
const hasRunnableTestScript = (root: string, directory: string): boolean =>
    hasScript(root, directory, 'test');

/**
Whether a member's working-tree `package.json` carries a non-empty `test:e2e` script, the package
GUI suite the root `test:packages` chain runs rather than the member's own `test` script.
*/
const hasPackageSuite = (root: string, directory: string): boolean =>
    hasScript(root, directory, 'test:e2e');

/**
The root package's name, which the member run excludes so its full `test` chain never runs there.
*/
export const workspaceRootPackage = (root: string = process.cwd()): string => {
    const { name } = readJsonObject(path.resolve(root, 'package.json'));
    if (typeof name !== 'string' || name === '') {
        throw new Error('the root package.json has no name, so the member run cannot exclude it');
    }
    return name;
};

/**
The committed workspace members: directories whose `package.json` is tracked at `HEAD` and matches a
`pnpm-workspace.yaml` glob, each with whether its working-tree manifest has a runnable `test` script.
*/
export const workspaceMembers = (root: string = process.cwd()): WorkspaceMember[] => {
    const text = readFileSync(path.resolve(root, 'pnpm-workspace.yaml'), 'utf8');
    const patterns = text
        .split('\n')
        .map((line) => {
            const match = PACKAGE_GLOB.exec(line);
            const groups = match === null ? undefined : match.groups;
            return groups === undefined ? undefined : groups.glob;
        })
        .filter((glob): glob is string => glob !== undefined)
        .map((glob) => globToRegExp(`${glob}/*`));
    const committed = readGitExact(['ls-tree', '-r', '--name-only', '-z', 'HEAD'], root);
    const directories = new Set<string>();
    for (const file of committed.split('\0')) {
        if (!file.endsWith('/package.json')) {
            continue;
        }
        const directory = file.slice(0, -'/package.json'.length);
        if (patterns.some((pattern) => pattern.test(directory))) {
            directories.add(directory);
        }
    }
    return [...directories].toSorted(compareStrings).map((directory) => ({
        directory,
        hasManifest: hasWorkingManifest(root, directory),
        hasTestScript: hasRunnableTestScript(root, directory),
        hasPackageSuite: hasPackageSuite(root, directory),
    }));
};

/**
The committed member directories alone, for a caller that does not need the script flag.
*/
export const workspaceMemberDirectories = (root: string = process.cwd()): string[] =>
    workspaceMembers(root).map((member) => member.directory);
