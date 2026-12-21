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
import { pathToFileURL } from 'node:url';

import { TICKET } from './gate-constants';
import { gateDirectory } from './gate-record';
import { readRecord, readSnapshot } from './gate-tree-read';
import { renderContentBlock } from './gate-tree-content';
import {
    recordArtifact,
    snapshotArtifact,
    ticketWriteSet,
    type TreeState,
} from './gate-tree-artifacts';
import {
    readGitExact,
    treePathDrift,
    treeReport,
    untrackedDrift,
} from '@repo/harness-workspace-state';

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
