/**
Find the full `test` record a scoped run descends from.

A scoped `test` record proves only the delta its selection ran; the unchanged remainder is proven by a
full `test` record for the same committed base. The gate keeps one record per ticket, so the baseline
is a full record in any ticket directory under `tmp/gate/`, matched by `head` (the commit both runs
descended from), required to be green, and required to cover the tree: a path whose baseline digest
differs from the scoped record's must be one the scoped run recorded in `scope.changed`, or the full
run did not prove the bytes the scoped tree carries. A record with no `scope` (or a `kind: "full"`
fallback) is a full record; a scoped or malformed record is never its own baseline.

Read-only: the finder lists sibling gate directories and reads their records. It never runs a suite,
takes the lock or writes. `scopeFindings` uses the predicate and `scaffold-result` uses the ticket so
the reviewer can read which full run backs a scoped record's selection.
*/
import { readdirSync } from 'node:fs';
import path from 'node:path';

import { isChangedScope, isFullScope } from './change-scope';
import { readGateRecord, type GateRecord } from './gate-record';

/**
The full record a scoped record descends from, and the ticket directory it lives in.
*/
export interface FullTestBaseline {
    readonly ticket: string;
    readonly record: GateRecord;
}

/**
A record's tracked and untracked digests as one path→digest map. Both maps are produced by
`treeReport()`, so a path cannot normally be in both; when it is, `treePaths` is the tracked answer.
A malformed map contributes nothing, and the tree check then fails closed on any difference.
*/
const isDigestMap = (value: unknown): value is Record<string, string | null> =>
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((digest) => typeof digest === 'string' || digest === null);

const combinedDigests = (record: Partial<GateRecord>): Map<string, string | null> => {
    const digests = new Map<string, string | null>();
    for (const map of [record.untracked, record.treePaths]) {
        if (!isDigestMap(map)) {
            continue;
        }
        for (const [file, digest] of Object.entries(map)) {
            digests.set(file, digest);
        }
    }
    return digests;
};

/**
The paths the scoped run recorded as its own delta. A malformed changed scope yields none, so any
baseline difference fails closed rather than being excused.
*/
const recordedChanged = (scoped: Partial<GateRecord>): ReadonlySet<string> =>
    isChangedScope(scoped.scope) ? new Set(scoped.scope.changed) : new Set<string>();

/**
Whether the baseline proved the bytes the scoped tree carries for every path the scoped run did not
list in its own `scope.changed`. A path present in only one map differs from an absent one.
*/
const isBaselineTreeCovered = (
    candidate: Partial<GateRecord>,
    scoped: Partial<GateRecord>
): boolean => {
    const baseline = combinedDigests(candidate);
    const scopedTree = combinedDigests(scoped);
    const allowed = recordedChanged(scoped);
    const files = new Set([...baseline.keys(), ...scopedTree.keys()]);
    for (const file of files) {
        if (baseline.get(file) !== scopedTree.get(file) && !allowed.has(file)) {
            return false;
        }
    }
    return true;
};

/**
Whether `candidate` is a green full `test` record for the same `head` as `scoped` whose tree covers
the scoped record's unchanged remainder. An absent `scope` reads as full; a malformed one does not. A
`head`-less scoped record cannot name a baseline (so it has none).
*/
export const isFullTestBaseline = (
    candidate: Partial<GateRecord> | undefined,
    scoped: Partial<GateRecord>
): boolean =>
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
    candidate?.gate === 'test' &&
    candidate.exit === 0 &&
    isFullScope(candidate.scope) &&
    typeof scoped.head === 'string' &&
    scoped.head !== '' &&
    candidate.head === scoped.head &&
    isBaselineTreeCovered(candidate, scoped);

/**
The first green full `test` record under `gateRoot` for the scoped record's `head` whose tree covers
the scoped record's unchanged remainder, or `undefined`. `gateRoot` is the directory holding the ticket
directories (`tmp/gate`). Unreadable directories and malformed records are skipped: a baseline that
cannot be read is absent, never assumed.
*/
export const findFullTestBaseline = (
    gateRoot: string,
    scoped: Partial<GateRecord>
): FullTestBaseline | undefined => {
    let directories;
    try {
        directories = readdirSync(gateRoot, { withFileTypes: true });
    } catch {
        return undefined;
    }
    const sorted = directories.toSorted((left, right) =>
        left.name < right.name ? -1 : Number(left.name > right.name)
    );
    for (const entry of sorted) {
        if (!entry.isDirectory()) {
            continue;
        }
        let record: GateRecord;
        try {
            record = readGateRecord(path.join(gateRoot, entry.name), 'test');
        } catch {
            continue;
        }
        if (isFullTestBaseline(record, scoped)) {
            return { ticket: entry.name, record };
        }
    }
    return undefined;
};
