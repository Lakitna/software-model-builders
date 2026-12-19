/**
The record and drift classifications of `check-result`: compare a context's gate records and
working-tree signals against the ticket's write set. Pure, so a test can pin each branch.
*/
import { isFingerprintExcluded } from '@repo/workspace-state';
import { GATES } from '../gate-constants';
import { gateRecordPath } from '../gate-record';
import type { GateRecordEntry } from './parse';
import { normalizePath } from './parse';
import type { CheckContext, Finding } from './analyse';

const latestRecord = (records: readonly GateRecordEntry[]): GateRecordEntry | undefined => {
    let latest: GateRecordEntry | undefined;
    for (const entry of records) {
        if (
            latest === undefined ||
            (entry.record.startedAt ?? '') > (latest.record.startedAt ?? '')
        ) {
            latest = entry;
        }
    }
    return latest;
};

export const recordFindings = (
    context: CheckContext,
    records: readonly GateRecordEntry[]
): Finding[] => {
    const findings: Finding[] = [];
    if (records.length === 0) {
        findings.push({
            severity: 'blocking',
            code: 'missing-record',
            message: `no gate record at ${GATES.map((gate) => gateRecordPath(context.ticketId, gate)).join(' or ')}`,
        });
    }
    for (const { path: recordPath, record } of records) {
        if (record.ticket !== context.ticketId) {
            findings.push({
                severity: 'blocking',
                code: 'foreign-record',
                message: `${recordPath} names ticket ${String(record.ticket)}, not ${context.ticketId}`,
            });
        }
        if (record.exit !== 0) {
            findings.push({
                severity: 'blocking',
                code: 'record-exit',
                message: `${recordPath} exits ${String(record.exit)}; a hand-over needs a green record`,
            });
        }
    }
    return findings;
};

export const driftFindings = (
    context: CheckContext,
    ticketPaths: Set<string>,
    tracked: Set<string>
): Finding[] => {
    const findings: Finding[] = [];
    const latest = latestRecord(context.records ?? []);
    const changedPaths = new Set(context.changed.map((value) => normalizePath(value)));
    const driftPaths = (context.drift ?? []).map((value) => normalizePath(value));
    const startedAt = latest === undefined ? undefined : latest.record.startedAt;
    const fileMtime = (file: string): string =>
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        context.fileMtimes?.[file] ?? '';
    const added = new Set(
        [...ticketPaths].filter(
            (file) =>
                !isFingerprintExcluded(file) &&
                startedAt !== undefined &&
                changedPaths.has(file) &&
                !tracked.has(file) &&
                fileMtime(file) > startedAt
        )
    );
    // `added-drift` names these writes below, so they are not also `ticket-drift`.
    const remainingDrift = driftPaths.filter((path) => !added.has(path));
    for (const drifted of remainingDrift) {
        if (ticketPaths.has(drifted)) {
            findings.push({
                severity: 'blocking',
                code: 'ticket-drift',
                message: `${drifted} changed after the record was taken; re-run the gate`,
            });
        } else {
            findings.push({
                severity: 'reported',
                code: 'sibling-drift',
                message: `${drifted} changed after the record (sibling or outside the ticket); re-run if it is yours`,
            });
        }
    }
    if (latest !== undefined) {
        for (const file of added) {
            findings.push({
                severity: 'blocking',
                code: 'added-drift',
                message: `${file} was written at ${fileMtime(file)}, after ${String(latest.path)} started at ${latest.record.startedAt}; re-run the gate`,
            });
        }
        if (
            context.actualTree !== undefined &&
            latest.record.tree !== context.actualTree &&
            findings.every((finding) => finding.severity !== 'blocking')
        ) {
            findings.push({
                severity: 'reported',
                code: 'tree-mismatch',
                message: `tree ${String(latest.record.tree)} -> ${context.actualTree}; no ticket path drifted (sibling or untracked change)`,
            });
        }
    }
    const trees = new Set((context.records ?? []).map(({ record }) => record.tree));
    if (trees.size > 1) {
        findings.push({
            severity: 'reported',
            code: 'records-disagree',
            message: `gate records name different trees: ${[...trees].join(', ')}`,
        });
    }
    return findings;
};
