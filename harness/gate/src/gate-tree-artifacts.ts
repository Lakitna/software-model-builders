/**
The artifact-report half of `gate-tree`: build each record/snapshot drift block and attribute a
drifted path to the ticket set, the sibling pre-record or the sibling post-record.
*/
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { GATES } from './gate-constants';
import { gateDirectory, gateRecordPath } from './gate-record';
import { readRecord, readSnapshot, snapshotPath } from './gate-tree-read';
import { findTicketFile } from './check-result/collect';
import { parseResult, ticketPathsOf, type GateRecordEntry } from './check-result/parse';
import {
    changedFiles,
    fileMtime,
    treePathDrift,
    untrackedDrift,
} from '@repo/harness-workspace-state';

export interface TreeState {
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
export const ticketWriteSet = (root: string, ticket: string): Set<string> => {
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

export const recordArtifact = (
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

export const snapshotArtifact = (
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
