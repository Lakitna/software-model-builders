/**
The gate's on-disk record and the log names beside it: `tmp/gate/<ticket>/<gate>.exit.json`,
`<gate>.log` and `verify-parallel/<task>.log`.

One module owns the shape, the directory and path spellings, the derived log names, the duration
format and the strict reader, so the writer (`gate.ts`), the verify runner (`verify.ts`) and the
entries that consume a record or a log (`wait-for-gate.ts`, `scaffold-result.ts`, `check-result`)
cannot drift. `treePaths` is tracked-only and `untracked` is its ignored-file-free companion;
`exit` stays absent until the run closes, so a caller narrows the fields it needs; `check-result`
keeps its own permissive object check because a malformed record is absent evidence to it, not a
throw.
*/
import { readFileSync } from 'node:fs';
import path from 'node:path';

import type { GateScope } from './change-scope';

export interface GateRecord {
    readonly gate: string;
    readonly ticket?: string;
    exit?: number | null;
    readonly startedAt?: string;
    finishedAt?: string;
    durationMs?: number;
    duration?: string;
    readonly head?: string;
    readonly tree?: string;
    readonly treePaths?: Record<string, string | null>;
    readonly untracked?: Record<string, string | null>;
    /**
     * The test work the run proved. Absent on a `verify` run (and on every record written before the
     * field), which the reader treats as full; a `test` run stores either the `changed` selection it
     * applied (including the no-suite selection) or `{kind: "full", reason}` when the gate fell
     * back.
     */
    readonly scope?: GateScope;
}

/**
The report `startGate` writes: `treeReport()` in `@repo/harness-workspace-state` produces all three parts, so
the record can never disagree with the tree the gate proved.
*/
export interface GateTreeReport {
    readonly tree: string;
    readonly treePaths: Record<string, string | null>;
    readonly untracked: Record<string, string | null>;
}

/**
The record a run starts with, before its exit and duration close it.

Extracted from `startGate` so the written shape — including `untracked` and a test run's `scope` —
is unit-testable without spawning a gate. `startGate` still writes every field this returns;
`exit`, `finishedAt`, `durationMs` and `duration` are present as `undefined` so the JSON gains them
when the run closes, and `scope` is absent on a verify run (a test run passes its `changed` or
full-fallback scope).
*/
export const initialGateRecord = ({
    gate,
    ticket,
    startedAt,
    head,
    report,
    scope,
}: {
    readonly gate: string;
    readonly ticket: string;
    readonly startedAt: string;
    readonly head: string;
    readonly report: GateTreeReport;
    readonly scope?: GateScope;
}): GateRecord => {
    const record: GateRecord = {
        gate,
        ticket,
        exit: undefined,
        startedAt,
        finishedAt: undefined,
        durationMs: undefined,
        duration: undefined,
        head,
        tree: report.tree,
        treePaths: report.treePaths,
        untracked: report.untracked,
    };
    // Absent on a verify run, so a verify record and a record written before `scope` existed read alike.
    return scope === undefined ? record : Object.assign(structuredClone(record), { scope });
};

/**
The record file's name inside a directory. A watcher compares the changed filename against it.
*/
export const gateRecordName = (gate: string): string => `${gate}.exit.json`;

/**
The run log's file name inside a ticket's gate directory: `gate.ts` writes it and `check-result` /
`scaffold-result` read it back, so the name is derived once.
*/
export const gateLogName = (gate: string): string => `${gate}.log`;

/**
A `verify` task's parallel log file: the task label with every `:` mapped to `-`. `verify.ts` writes
it and `check-result` reads it, so a renamed task moves the writer and the reader together.
*/
export const taskLogName = (taskName: string): string => `${taskName.replaceAll(':', '-')}.log`;

/**
The resolved directory a ticket's records live in; the writer and a reader that resolves a root share
it.
*/
export const gateDirectory = (ticket: string, root: string = process.cwd()): string =>
    path.resolve(root, 'tmp', 'gate', ticket);

/**
The directory `verify.ts` writes each task's log into, under the same ticket directory as the record.
*/
export const parallelLogDirectory = (ticket: string, root: string = process.cwd()): string =>
    path.join(gateDirectory(ticket, root), 'verify-parallel');

/**
The repo-relative, forward-slash path a record is quoted by, independent of the OS separator.
*/
export const gateRecordPath = (ticket: string, gate: string): string =>
    `tmp/gate/${ticket}/${gateRecordName(gate)}`;

/**
The record's filesystem path inside a directory a caller already holds (the writer's resolved
directory, or a fixture's temporary one).
*/
export const gateRecordFile = (directory: string, gate: string): string =>
    path.join(directory, gateRecordName(gate));

/**
A closed gate record: `gate` and `tree` name the run and its tree, `exit` and `duration` exist once
the run ends. `scaffold-result` throws on a record missing any of them.
*/
export const isGateRecord = (value: unknown): value is GateRecord =>
    typeof value === 'object' &&
    value !== null &&
    'gate' in value &&
    typeof value.gate === 'string' &&
    'exit' in value &&
    typeof value.exit === 'number' &&
    'tree' in value &&
    typeof value.tree === 'string' &&
    'duration' in value &&
    typeof value.duration === 'string';

/**
Durations are printed in the record and the `verify summary`: whole seconds under a minute, then
whole minutes and seconds over it. One formatter, so the two writers cannot spell it differently.
*/
export const formatDuration = (milliseconds: number): string => {
    const totalSeconds = Math.round(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes === 0 ? `${String(seconds)}s` : `${String(minutes)}m ${String(seconds)}s`;
};

export const readGateRecord = (directory: string, gate: string): GateRecord => {
    const text = readFileSync(gateRecordFile(directory, gate), 'utf8');
    const record: unknown = JSON.parse(text);
    if (!isGateRecord(record)) {
        throw new Error(`${gate}.exit.json is not a gate record`);
    }
    return record;
};
