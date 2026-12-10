/**
Print the current working tree and, optionally, how it differs from a ticket's gate records and
review snapshot.

Usage: pnpm gate:tree [--ticket <board-ticket-id>]

With no arguments the command prints the current `tree`, the tracked and untracked counts and the
unstaged `git diff` byte length. With `--ticket <id>` it adds the current `treeReport()` as JSON
(what a reviewer pastes into `tmp/review/<id>/verified.json`) and one block per artifact:
`tmp/gate/<id>/verify.exit.json`, `tmp/gate/<id>/test.exit.json` and
`tmp/review/<id>/verified.json`. Each block names the artifact's `tree`, its `finishedAt` (or the
snapshot's `verdictTime`) and every tracked or untracked path that has drifted.

The command is read-only: it never writes a file, takes no checkout lock and spawns no gate, suite or
server. `treeReport()` and the record readers are the single owners of the digest, the untracked
listing and the record paths, so the inspector cannot disagree with the gate that wrote them.
*/
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { TICKET } from './gate-constants';
import {
    gateDirectory,
    gateRecordFile,
    gateRecordPath,
    readGateRecord,
    type GateRecord,
} from './gate-record';
import { readGitExact, treePathDrift, treeReport, untrackedDrift } from '@repo/workspace-state';

interface TreeState {
    readonly tree: string;
    readonly treePaths: Record<string, string | null>;
    readonly untracked: Record<string, string | null>;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

type RecordRead =
    | { readonly kind: 'present'; readonly record: GateRecord }
    | { readonly kind: 'absent' }
    | { readonly kind: 'unreadable' };

/**
Read one gate record, telling a missing file (absent) from a present file the strict reader rejects
(unreadable). A missing record is normal before a gate runs; a malformed one must not crash the
inspector.
*/
const readRecord = (directory: string, gate: string): RecordRead => {
    if (!existsSync(gateRecordFile(directory, gate))) {
        return { kind: 'absent' };
    }
    try {
        return { kind: 'present', record: readGateRecord(directory, gate) };
    } catch {
        return { kind: 'unreadable' };
    }
};

type SnapshotRead =
    | { readonly kind: 'present'; readonly snapshot: Record<string, unknown> }
    | { readonly kind: 'absent' }
    | { readonly kind: 'unreadable' };

const snapshotPath = (ticket: string): string => `tmp/review/${ticket}/verified.json`;

/**
Read `tmp/review/<id>/verified.json`, the re-review snapshot `code-reviewer.md` writes. Its shape is
a reviewer's, not a `GateRecord`'s, so the fields are read defensively; anything that is not a JSON
object is unreadable.
*/
const readSnapshot = (root: string, ticket: string): SnapshotRead => {
    const file = path.resolve(root, snapshotPath(ticket));
    if (!existsSync(file)) {
        return { kind: 'absent' };
    }
    try {
        const value: unknown = JSON.parse(readFileSync(file, 'utf8'));
        return isPlainObject(value) ? { kind: 'present', snapshot: value } : { kind: 'unreadable' };
    } catch {
        return { kind: 'unreadable' };
    }
};

const driftLines = (tracked: string[], untracked: string[]): string[] =>
    tracked.length === 0 && untracked.length === 0
        ? ['  drift: none']
        : [
              ...tracked.map((file) => `  tracked drift: ${file}`),
              ...untracked.map((file) => `  untracked drift: ${file}`),
          ];

const recordArtifact = (
    root: string,
    ticket: string,
    gate: string,
    current: TreeState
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
    return [
        `artifact ${relative}`,
        `  tree: ${record.tree ?? '(absent)'}`,
        `  time: ${record.finishedAt ?? '(absent)'}`,
        ...driftLines(
            treePathDrift(record.treePaths, root),
            untrackedDrift(record.untracked, current.untracked)
        ),
    ];
};

const snapshotArtifact = (root: string, ticket: string, current: TreeState): string[] => {
    const relative = snapshotPath(ticket);
    const read = readSnapshot(root, ticket);
    if (read.kind === 'absent') {
        return [`artifact ${relative}`, '  absent'];
    }
    if (read.kind === 'unreadable') {
        return [`artifact ${relative}`, '  unreadable'];
    }
    const { snapshot } = read;
    const tree = typeof snapshot.tree === 'string' ? snapshot.tree : '(absent)';
    const time = typeof snapshot.verdictTime === 'string' ? snapshot.verdictTime : '(absent)';
    return [
        `artifact ${relative}`,
        `  tree: ${tree}`,
        `  time: ${time}`,
        ...driftLines(
            treePathDrift(snapshot.treePaths, root),
            untrackedDrift(snapshot.untracked, current.untracked)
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
}: {
    readonly root?: string;
    readonly ticket?: string;
} = {}): string => {
    const current: TreeState = treeReport(root);
    const lines = [
        `tree: ${current.tree}`,
        `tracked: ${String(Object.keys(current.treePaths).length)}`,
        `untracked: ${String(Object.keys(current.untracked).length)}`,
        `unstaged diff: ${String(Buffer.byteLength(readGitExact(['diff'], root), 'utf8'))} bytes`,
    ];
    if (ticket !== undefined) {
        lines.push(
            '',
            'current:',
            JSON.stringify(current, undefined, 4),
            ...recordArtifact(root, ticket, 'verify', current),
            ...recordArtifact(root, ticket, 'test', current),
            ...snapshotArtifact(root, ticket, current)
        );
    }
    return `${lines.join('\n')}\n`;
};

interface Arguments {
    readonly ticket?: string;
    readonly error?: string;
}

const parseArguments = (arguments_: readonly string[]): Arguments => {
    let ticket: string | undefined;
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
        } else {
            return { error: `unknown argument: ${argument}` };
        }
    }
    return ticket === undefined || TICKET.test(ticket)
        ? { ticket }
        : { error: `--ticket must be a path-safe ticket id, got "${ticket}"` };
};

const main = (): void => {
    const { ticket, error } = parseArguments(process.argv.slice(2));
    if (error !== undefined) {
        console.error(`error: ${error}`);
        console.error('usage: pnpm gate:tree [--ticket <board-ticket-id>]');
        process.exitCode = 2;
        return;
    }
    try {
        process.stdout.write(renderTreeReport({ ticket }));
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
