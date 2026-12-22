/**
The git and working-tree primitives every gate-side tool shares.

A gate record's `tree` and `treePaths` and the audit that compares them must agree on what "the
working tree" means — which git commands, which -z reads, which digest width, and which absences
become `null` — so this module is the one owner of that meaning. It knows no board, ticket or gate:
callers pass the root (default `process.cwd()`), so a fixture and the real checkout use the same
code. `harness/gate` and `harness/board` import the primitives through `@repo/harness-workspace-state`; the
boundaries gate cruises `apps`, `harness`, `packages` and `tools`, so `.agents` sits outside every cruised root
and is not a package boundary.

The digest is sha256 of a file's working-tree bytes, lowercase hex, first 12 characters; a tracked
path absent or unreadable on disk is `null`, so a deletion is still a state a comparison can notice.
`treePaths` is built from `git ls-files` only (tracked paths), while `treeFingerprint` also hashes
the sorted untracked list, so the untracked `icons/` churn can never redden the per-path map.

`agent_memory/**` is deliberately outside the fingerprint: it is shared mutable memory written by
many roles, not source, so one role's memory write must not stale another role's gate record. The
accepted trade-off is that a genuinely broken verify inside `agent_memory/` may go unnoticed; do
not "fix" this as an oversight or add a stored-map exemption. `changedFiles` still names it, and a
consumer filtering paths against the exclusion (`check-result`'s added-path detection) uses
`isFingerprintExcluded` rather than a second literal.
*/
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/**
A `git diff` over a realistic dirty tree can exceed Node's 1 MiB `execFileSync` default, which ends
in `ENOBUFS` before a record can be written. 64 MiB is past any such tree for this repo, so every
exact read returns the same bytes it already hashes.
*/
const MAX_GIT_OUTPUT_BYTES = 64 * 1024 * 1024;

/**
The one owner of the `agent_memory/**` exclusion: shared mutable memory, not source, so a memory
write never moves the fingerprint or stales another role's gate record. Git pathspec form keeps the
exclusion at the producer; no stored-map comparison needs a path exception.
*/
const MEMORY_DIRECTORY = 'agent_memory';
const MEMORY_EXCLUSION = ['--', `:(exclude)${MEMORY_DIRECTORY}/**`];

/**
Whether a repo-relative path falls under the fingerprint's `agent_memory/**` exclusion. Beside the
pathspec so a consumer that filters a path list still containing `agent_memory` (notably
`check-result`'s added-path detection over `changedFiles`) agrees with the producer and needs no
second literal.
*/
export const isFingerprintExcluded = (file: string): boolean => {
    const normalized = file.replaceAll('\\', '/').replace(/^\.\//u, '');
    return normalized.startsWith(`${MEMORY_DIRECTORY}/`);
};

/**
Read a git command's stdout exactly as written, byte-preserving and untrimmed: a path list must not be
read as git's *display* text (which quotes non-ASCII and control characters), and trailing whitespace
inside a diff is content. A failing call throws, so a caller refuses to record a fingerprint that
proves nothing rather than hashing an empty string.
*/
export const readGitExact = (arguments_: string[], root: string = process.cwd()): string => {
    try {
        return execFileSync('git', arguments_, {
            encoding: 'utf8',
            cwd: root,
            maxBuffer: MAX_GIT_OUTPUT_BYTES,
        });
    } catch (error) {
        throw new Error(`cannot fingerprint the working tree: git ${arguments_.join(' ')} failed`, {
            cause: error,
        });
    }
};

const sortedArguments = (arguments_: string): string[] =>
    arguments_
        .split('\0')
        .filter((file) => file !== '')
        .toSorted((left, right) => (left < right ? -1 : Number(left > right)));

/**
The untracked, non-ignored paths, NUL-separated and sorted so the fingerprint's content lines and
`treeReport`'s map come from one listing. A path git would quote is still the file on disk.
`agent_memory/**` is excluded by the producer pathspec.
*/
const untrackedPaths = (root: string): string[] =>
    sortedArguments(
        readGitExact(
            ['ls-files', '--others', '--exclude-standard', '-z', ...MEMORY_EXCLUSION],
            root
        )
    );

const fullDigest = (bytes: Uint8Array | string): string =>
    createHash('sha256').update(bytes).digest('hex');

const digestBytes = (bytes: Uint8Array | string): string => fullDigest(bytes).slice(0, 12);

const fileDigest = (file: string, root: string): string | null => {
    try {
        return digestBytes(readFileSync(path.resolve(root, file)));
    } catch {
        // oxlint-disable-next-line unicorn/no-null -- a record stores JSON null for an absent path.
        return null;
    }
};

/**
Fingerprint the working tree a run is about to prove.

`git status --porcelain` alone names paths and status letters, so it cannot see a content edit inside a
file that is already dirty. Four deterministic parts close that gap: the status text (the path set and
the staged/unstaged split), the unstaged tracked diff, the staged diff, and one `\0`-separated line per
untracked file holding its path and the sha256 of its bytes, sorted so the input is order-independent.
The untracked list is read NUL-separated (`-z`) and untrimmed, so a path git would quote or a name with
leading/trailing spaces is still the file on disk. `tmp/` is gitignored, so the gate's own scratch
never contributes. `agent_memory/**` is deliberately outside the fingerprint — shared mutable
memory, not source — so a memory write cannot stale another role's record; the accepted trade-off
is that a broken verify inside `agent_memory/` may go unnoticed.
*/
export const treeFingerprint = (root: string = process.cwd()): string => {
    const parts = [
        readGitExact(['status', '--porcelain', ...MEMORY_EXCLUSION], root),
        readGitExact(['diff', ...MEMORY_EXCLUSION], root),
        readGitExact(['diff', '--cached', ...MEMORY_EXCLUSION], root),
    ];
    const untracked = untrackedPaths(root);
    for (const file of untracked) {
        const content = readFileSync(path.resolve(root, file));
        parts.push(`${file}\0${fullDigest(content)}`);
    }
    return digestBytes(parts.join('\n'));
};

/**
The per-path companion to `treeFingerprint()`: a map from every tracked path outside the
`agent_memory/**` exclusion to a digest of the working-tree bytes behind it.

`tree` is one coarse hash over status, both diffs and the untracked list; that makes it drift for
reasons unrelated to the code — notably the root `icons/` directory a live outside process writes —
so the audit cannot compare it path by path. This map is built only from `git ls-files` (tracked
paths), so untracked and ignored files are absent by construction: `icons/` cannot contribute, and a
path created untracked after the gate is not this map's business. A tracked path that is absent or
unreadable on disk is recorded as `null`, so a deletion still reads as a state the audit can notice.
`agent_memory/**` is deliberately outside the map — shared mutable memory, not source — so a
memory write cannot stale another role's record; the accepted trade-off is that a broken verify
inside `agent_memory/` may go unnoticed.

The list is read NUL-separated (`-z`) and untrimmed, so a path git would quote is still the file on
disk; keys are the POSIX paths git prints. `readGitExact` throws on a failed call, so the caller
refuses the run rather than fingerprinting nothing.
*/
export const treePaths = (root: string = process.cwd()): Record<string, string | null> => {
    const tracked = sortedArguments(readGitExact(['ls-files', '-z', ...MEMORY_EXCLUSION], root));
    const paths: Record<string, string | null> = {};
    for (const file of tracked) {
        paths[file] = fileDigest(file, root);
    }
    return paths;
};

/**
The whole working-tree report in one call: the coarse `tree`, the per-path tracked `treePaths`, and the
untracked map the gate record also carries.

`tree` and `treePaths` keep the meanings their own functions define. `untracked` is built from the
same `git ls-files --others --exclude-standard -z` listing `treeFingerprint()` hashes, so a record can
name an untracked deliverable (a spec added after the last commit) and its 12-character digest beside
the tracked map. Ignored paths (`tmp/`, `.devtool/`) are absent by construction. `agent_memory/**`
is deliberately outside all three parts — shared mutable memory, not source — so a memory write
never moves a record; the accepted trade-off is that a broken verify inside `agent_memory/` may go
unnoticed. `harness/gate` and `harness/board` consume this producer, so no caller re-implements the
listing or the digest.
*/
export const treeReport = (
    root: string = process.cwd()
): {
    tree: string;
    treePaths: Record<string, string | null>;
    untracked: Record<string, string | null>;
} => {
    const untracked: Record<string, string | null> = {};
    for (const file of untrackedPaths(root)) {
        untracked[file] = fileDigest(file, root);
    }
    return { tree: treeFingerprint(root), treePaths: treePaths(root), untracked };
};

/**
The changed set: tracked edits against `HEAD` plus untracked, non-ignored files, NUL-separated so a
path git would quote is still the file on disk.
*/
export const changedFiles = (root: string = process.cwd()): string[] => {
    const tracked = readGitExact(['diff', '--name-only', '-z', 'HEAD'], root);
    const untracked = readGitExact(['ls-files', '--others', '--exclude-standard', '-z'], root);
    return [...new Set([...tracked.split('\0'), ...untracked.split('\0')])].filter(
        (file) => file !== ''
    );
};

const isPathMap = (stored: unknown): stored is Record<string, unknown> =>
    stored !== null && typeof stored === 'object' && !Array.isArray(stored);

/**
A stored path map whose every value is a string digest or `null`: the only shape `untrackedDrift`
compares. Anything else is a record written before the field, or a malformed one, and is history.
*/
const isDigestMap = (stored: unknown): stored is Record<string, string | null> =>
    isPathMap(stored) &&
    Object.values(stored).every((digest) => typeof digest === 'string' || digest === null);

/**
The paths a stored per-path map no longer matches, or `[]`.

Only `treePaths` is compared, never the coarse `tree`: that hash includes the untracked list, so the
root `icons/` directory a live outside process writes would redden every record for a reason
unrelated to the code. A record without the map (everything written before it existed), a `null`
map, or any other shape is treated as having no paths and is not a finding. A value that is neither
a digest nor `null` is skipped on its own, so one malformed entry cannot hide a drift beside it.
Each remaining path is re-hashed from `root`, and a path whose digest differs from the stored value
— including a file now missing or unreadable where a digest was stored — is reported.
*/
export const treePathDrift = (stored?: unknown, root: string = process.cwd()): string[] => {
    if (!isPathMap(stored)) {
        return [];
    }
    const entries = Object.entries(stored);
    return entries
        .filter(([, digest]) => typeof digest === 'string' || digest === null)
        .filter(([file, digest]) => fileDigest(file, root) !== digest)
        .map(([file]) => file);
};

/**
The untracked paths a stored map no longer matches `current`, or `[]`.

The same absences as `treePathDrift`: a record without the map (everything written before it existed),
a `null` map or any other shape is history, not a finding. Both sides are maps the producer built, so
a path present in only one — added after the record, or gone from the checkout — is named, as is a
path whose 12-character digest differs. Sorted so two callers name the same first path.
*/
export const untrackedDrift = (stored: unknown, current: Record<string, string | null>): string[] =>
    isDigestMap(stored)
        ? [...new Set([...Object.keys(stored), ...Object.keys(current)])]
              .filter((file) => stored[file] !== current[file])
              .toSorted((left, right) => (left < right ? -1 : Number(left > right)))
        : [];

/**
A file's modification time as an ISO timestamp, or `null` when it is absent or unreadable.

The same `null` absence as the digests, and directly comparable with a gate record's `startedAt`, so
a reviewer can adjudicate a single file a sibling session touched without treating the whole tree as
drifted.
*/
export const fileMtime = (file: string, root: string = process.cwd()): string | null => {
    try {
        return statSync(path.resolve(root, file)).mtime.toISOString();
    } catch {
        // oxlint-disable-next-line unicorn/no-null -- absent and unreadable share the record's null.
        return null;
    }
};
