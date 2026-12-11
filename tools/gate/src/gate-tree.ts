/**
Print the current working tree and, optionally, how it differs from a ticket's gate records and
review snapshot.

Usage: pnpm gate:tree [--ticket <board-ticket-id>] [--verbose | --json]

Exit codes: `0` clean (or a `--ticket`-less report), `1` a drift finding (which outranks everything),
`2` a usage error, `3` no snapshot yet (a first review) with no drift, `4` an artifact that exists
but could not be read (which outranks an absent snapshot).

With no arguments the command prints the current `tree`, the tracked and untracked counts and the
unstaged `git diff` byte length. With `--ticket <id>` it adds one block per artifact:
`tmp/gate/<id>/verify.exit.json`, `tmp/gate/<id>/test.exit.json` and
`tmp/review/<id>/verified.json`. Each block names the artifact's `tree`, its `finishedAt` (or the
snapshot's `verdictTime`), its drift count and every tracked or untracked path that has drifted. A
missing gate record prints `absent`; an absent snapshot, which is the normal first-review state,
prints `no snapshot yet — first review`.

`--verbose` appends the current `{ tree, treePaths, untracked }` maps to that human report. `--json`
prints only that object, the shape a reviewer pastes into `tmp/review/<id>/verified.json`; the two are
mutually exclusive. The output format never changes the exit code: `--json --ticket <id>` uses the
same mapping as the human report.

The command is read-only: it never writes a file, takes no checkout lock and spawns no gate, suite or
server. `treeReport()` and the record readers are the single owners of the digest, the untracked
listing and the record paths, so the inspector cannot disagree with the gate that wrote them.
*/
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { GATES, TICKET } from './gate-constants';
import { gateDirectory, gateRecordPath } from './gate-record';
import { readRecord, readSnapshot, snapshotPath } from './gate-tree-read';
import { renderContentBlock } from './gate-tree-content';
import { findTicketFile } from './check-result/collect';
import { parseResult, ticketPathsOf, type GateRecordEntry } from './check-result/parse';
import {
    changedFiles,
    fileMtime,
    readGitExact,
    treePathDrift,
    treeReport,
    untrackedDrift,
} from '@repo/workspace-state';

interface TreeState {
    readonly tree: string;
    readonly treePaths: Record<string, string | null>;
    readonly untracked: Record<string, string | null>;
}

interface Reference {
    readonly label: string;
    readonly time?: string;
}

/**
The ticket's write set: the `## Work` edit targets, `### Changed` claims and Result citations the
`check-result` parser already derives, resolved against the changed files and the gate records this
ticket left. Read-only; a run for a ticket with no board file has an empty set rather than a guess.
*/
const ticketWriteSet = (root: string, ticket: string): Set<string> => {
    const ticketFile = findTicketFile(root, ticket);
    const ticketBody =
        ticketFile === undefined ? '' : readFileSync(path.resolve(root, ticketFile), 'utf8');
    const records: GateRecordEntry[] = [];
    for (const gate of GATES) {
        const read = readRecord(gateDirectory(ticket, root), gate);
        if (read.kind === 'present') {
            records.push({ gate, record: read.record });
        }
    }
    return ticketPathsOf(
        { ticketBody, changed: changedFiles(root), records },
        parseResult(ticketBody)
    );
};

/**
One drifted path's attribution: the class (`ticket-path`, `sibling-pre-record`,
`sibling-post-record`) beside the mtime and the artifact's own reference time. A missing path prints
`mtime: absent` with no class, and a non-ticket path with no reference is `unknown` rather than a
guessed side of the record.
*/
const attributionLine = (
    root: string,
    ticketPaths: ReadonlySet<string>,
    reference: Reference,
    file: string
): string => {
    const mtime = fileMtime(file, root);
    const referenceText =
        reference.time === undefined
            ? `${reference.label} (absent)`
            : `${reference.label} ${reference.time}`;
    if (mtime === null) {
        return `  attribution: mtime: absent; reference: ${referenceText}`;
    }
    if (ticketPaths.has(file)) {
        return `  attribution: ticket-path; mtime: ${mtime}; reference: ${referenceText}`;
    }
    const referenceTime = reference.time;
    if (referenceTime === undefined) {
        return `  attribution: unknown; mtime: ${mtime}; reference: ${referenceText}`;
    }
    const label = mtime > referenceTime ? 'sibling-post-record' : 'sibling-pre-record';
    return `  attribution: ${label}; mtime: ${mtime}; reference: ${referenceText}`;
};

const driftLines = (
    tracked: string[],
    untracked: string[],
    attribution: (file: string) => string
): string[] => {
    const count = tracked.length + untracked.length;
    if (count === 0) {
        return ['  drift: none'];
    }
    return [
        `  drift: ${String(count)}`,
        ...tracked.flatMap((file) => [`  tracked drift: ${file}`, attribution(file)]),
        ...untracked.flatMap((file) => [`  untracked drift: ${file}`, attribution(file)]),
    ];
};

const recordArtifact = (
    root: string,
    ticket: string,
    gate: string,
    current: TreeState,
    ticketPaths: ReadonlySet<string>
): string[] => {
    const relative = gateRecordPath(ticket, gate);
    const read = readRecord(gateDirectory(ticket, root), gate);
    if (read.kind === 'absent') {
        return [`artifact ${relative}`, '  absent'];
    }
    if (read.kind === 'unreadable') {
        return [`artifact ${relative}`, '  unreadable'];
    }
    const { record } = read;
    const reference: Reference = {
        label: record.startedAt === undefined ? 'finishedAt' : 'startedAt',
        time: record.startedAt ?? record.finishedAt,
    };
    return [
        `artifact ${relative}`,
        `  tree: ${record.tree ?? '(absent)'}`,
        `  time: ${record.finishedAt ?? '(absent)'}`,
        ...driftLines(
            treePathDrift(record.treePaths, root),
            untrackedDrift(record.untracked, current.untracked),
            (file) => attributionLine(root, ticketPaths, reference, file)
        ),
    ];
};

const snapshotArtifact = (
    root: string,
    ticket: string,
    current: TreeState,
    ticketPaths: ReadonlySet<string>
): string[] => {
    const relative = snapshotPath(ticket);
    const read = readSnapshot(root, ticket);
    if (read.kind === 'absent') {
        return [`artifact ${relative}`, '  no snapshot yet — first review'];
    }
    if (read.kind === 'unreadable') {
        return [`artifact ${relative}`, '  unreadable'];
    }
    const { snapshot } = read;
    const tree = typeof snapshot.tree === 'string' ? snapshot.tree : '(absent)';
    const time = typeof snapshot.verdictTime === 'string' ? snapshot.verdictTime : '(absent)';
    const reference: Reference = {
        label: 'verdictTime',
        time: typeof snapshot.verdictTime === 'string' ? snapshot.verdictTime : undefined,
    };
    return [
        `artifact ${relative}`,
        `  tree: ${tree}`,
        `  time: ${time}`,
        ...driftLines(
            treePathDrift(snapshot.treePaths, root),
            untrackedDrift(snapshot.untracked, current.untracked),
            (file) => attributionLine(root, ticketPaths, reference, file)
        ),
    ];
};

/**
The read-only report. `root` is the checkout root (default `process.cwd()`, as the other gate entries
and `gateRecordPath` resolve it); `ticket` adds the drift blocks.
*/
export const renderTreeReport = ({
    root = process.cwd(),
    ticket,
    isVerbose = false,
    isJson = false,
}: {
    readonly root?: string;
    readonly ticket?: string;
    readonly isVerbose?: boolean;
    readonly isJson?: boolean;
} = {}): string => {
    const current: TreeState = treeReport(root);
    if (isJson) {
        return `${JSON.stringify(current)}\n`;
    }
    const lines = [
        `tree: ${current.tree}`,
        `tracked: ${String(Object.keys(current.treePaths).length)}`,
        `untracked: ${String(Object.keys(current.untracked).length)}`,
        `unstaged diff: ${String(Buffer.byteLength(readGitExact(['diff'], root), 'utf8'))} bytes`,
    ];
    if (ticket !== undefined) {
        const ticketPaths = ticketWriteSet(root, ticket);
        lines.push(
            '',
            ...recordArtifact(root, ticket, 'verify', current, ticketPaths),
            ...recordArtifact(root, ticket, 'test', current, ticketPaths),
            ...snapshotArtifact(root, ticket, current, ticketPaths),
            '',
            ...renderContentBlock({ root, ticket })
        );
    }
    if (isVerbose) {
        lines.push('', 'current:', JSON.stringify(current, undefined, 4));
    }
    return `${lines.join('\n')}\n`;
};

interface Arguments {
    readonly ticket?: string;
    readonly isVerbose?: boolean;
    readonly isJson?: boolean;
    readonly error?: string;
}

const hasDrift = (tracked: string[], untracked: string[]): boolean =>
    tracked.length > 0 || untracked.length > 0;

type RecordOutcome = 'drift' | 'unreadable' | 'clean';

const recordOutcome = (
    root: string,
    ticket: string,
    gate: string,
    current: TreeState
): RecordOutcome => {
    const read = readRecord(gateDirectory(ticket, root), gate);
    if (read.kind === 'unreadable') {
        return 'unreadable';
    }
    return read.kind === 'present' &&
        hasDrift(
            treePathDrift(read.record.treePaths, root),
            untrackedDrift(read.record.untracked, current.untracked)
        )
        ? 'drift'
        : 'clean';
};

/**
The documented exit code: usage errors are handled before this point (2), a `--ticket`-less report
makes no artifact comparison (0), a drift finding in any artifact outranks everything (1), an
artifact that exists but could not be read has its own code (4), and a first review with no snapshot
and no drift has its own code (3). Severity is drift > unreadable > absent snapshot > clean, so a
clean snapshot cannot hide a record the command could not read. The output format never changes the
state: `--json --ticket <id>` exits on the same mapping as the human report.
*/
const reportExitCode = ({
    root = process.cwd(),
    ticket,
}: {
    readonly root?: string;
    readonly ticket?: string;
}): number => {
    if (ticket === undefined) {
        return 0;
    }
    const current = treeReport(root);
    const snapshot = readSnapshot(root, ticket);
    const hasSnapshotDrift =
        snapshot.kind === 'present' &&
        hasDrift(
            treePathDrift(snapshot.snapshot.treePaths, root),
            untrackedDrift(snapshot.snapshot.untracked, current.untracked)
        );
    const verifyOutcome = recordOutcome(root, ticket, 'verify', current);
    const testOutcome = recordOutcome(root, ticket, 'test', current);
    if (hasSnapshotDrift || verifyOutcome === 'drift' || testOutcome === 'drift') {
        return 1;
    }
    if (
        verifyOutcome === 'unreadable' ||
        testOutcome === 'unreadable' ||
        snapshot.kind === 'unreadable'
    ) {
        return 4;
    }
    return snapshot.kind === 'absent' ? 3 : 0;
};

const parseArguments = (arguments_: readonly string[]): Arguments => {
    let ticket: string | undefined;
    let isVerbose = false;
    let isJson = false;
    for (let index = 0; index < arguments_.length; index += 1) {
        const argument = arguments_[index];
        if (argument === '--ticket') {
            const value = arguments_.at(index + 1);
            if (value === undefined || value.startsWith('--')) {
                return { error: '--ticket needs a value' };
            }
            ticket = value;
            index += 1;
        } else if (argument.startsWith('--ticket=')) {
            ticket = argument.slice('--ticket='.length);
        } else if (argument === '--verbose') {
            isVerbose = true;
        } else if (argument === '--json') {
            isJson = true;
        } else {
            return { error: `unknown argument: ${argument}` };
        }
    }
    if (isVerbose && isJson) {
        return { error: '--json and --verbose are mutually exclusive' };
    }
    return ticket === undefined || TICKET.test(ticket)
        ? { ticket, isVerbose, isJson }
        : { error: `--ticket must be a path-safe ticket id, got "${ticket}"` };
};

const main = (): void => {
    const { ticket, isVerbose, isJson, error } = parseArguments(process.argv.slice(2));
    if (error !== undefined) {
        console.error(`error: ${error}`);
        console.error(
            'usage: pnpm gate:tree [--ticket <board-ticket-id>] [--verbose | --json] (exit 0 clean or no --ticket, 1 drift, 2 usage, 3 no snapshot yet, 4 unreadable artifact; --json does not change the code)'
        );
        process.exitCode = 2;
        return;
    }
    try {
        process.stdout.write(renderTreeReport({ ticket, isVerbose, isJson }));
        process.exitCode = reportExitCode({ ticket });
    } catch (error_) {
        console.error(`error: ${error_ instanceof Error ? error_.message : String(error_)}`);
        process.exitCode = 1;
    }
};

// This entry is not imported by another entry, so the module identity is the guard: a test importing
// `renderTreeReport` must not run the CLI, and `defineNodeToolBuild` keeps each entry self-contained.
const entry = process.argv.at(1);
if (entry !== undefined && pathToFileURL(entry).href === import.meta.url) {
    main();
}
