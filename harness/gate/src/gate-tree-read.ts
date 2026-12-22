/**
Read the artifacts the read-only tree inspector compares against: a ticket's `verify`/`test` gate
records and the `tmp/review/<id>/verified.json` snapshot `code-reviewer.md` writes.

The readers live here so `gate-tree.ts` stays inside the per-file line budget while owning the
report and the exit code. Each reader tells a missing artifact (absent) from a present file the
strict reader rejects (unreadable), so the inspector can neither crash nor certify a tree it could
not read. `treeReport()` and `gate-record.ts` remain the single owners of the maps and the record
paths.
*/
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { gateRecordFile, readGateRecord, type GateRecord } from './gate-record';

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

export type RecordRead =
    | { readonly kind: 'present'; readonly record: GateRecord }
    | { readonly kind: 'absent' }
    | { readonly kind: 'unreadable' };

/**
Read one gate record, telling a missing file (absent) from a present file the strict reader rejects
(unreadable). A missing record is normal before a gate runs; a malformed one must not crash the
inspector.
*/
export const readRecord = (directory: string, gate: string): RecordRead => {
    if (!existsSync(gateRecordFile(directory, gate))) {
        return { kind: 'absent' };
    }
    try {
        return { kind: 'present', record: readGateRecord(directory, gate) };
    } catch {
        return { kind: 'unreadable' };
    }
};

export type SnapshotRead =
    | { readonly kind: 'present'; readonly snapshot: Record<string, unknown> }
    | { readonly kind: 'absent' }
    | { readonly kind: 'unreadable' };

export const snapshotPath = (ticket: string): string => `tmp/review/${ticket}/verified.json`;

/**
Read `tmp/review/<id>/verified.json`, the re-review snapshot `code-reviewer.md` writes. Its shape is
a reviewer's, not a `GateRecord`'s, so the fields are read defensively; anything that is not a JSON
object is unreadable.
*/
export const readSnapshot = (root: string, ticket: string): SnapshotRead => {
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
