/**
The pure classifications of `check-result`: given a context the collector assembled (or a fixture
supplies), report every way a ticket's `## Result` contradicts its own gate record and the working
tree. No reads here, so a test can pin each branch without a gate.
*/
import { GATES } from '../gate-constants';
import { gateRecordPath } from '../gate-record';
import { isRequirementId, isRiskId } from '../ids';
import type { WorkspaceMember } from '../workspace-members';
import type { GateRecordEntry, ParsedResult } from './parse';
import { scopeFindings } from './scope';
import {
    checklistItems,
    claimPathsOf,
    extractChangedPaths,
    extractIdentifiers,
    normalizePath,
    parseResult,
    ticketPathsOf,
    topSection,
    trackedPathsOf,
} from './parse';

export type Severity = 'blocking' | 'reported';

export interface Finding {
    readonly severity: Severity;
    readonly code: string;
    readonly message: string;
}

export interface Report {
    readonly findings: Finding[];
    readonly blocking: number;
    readonly reported: number;
}

export interface TaskLog {
    readonly name: string;
    readonly found: boolean;
    readonly problem?: string;
}

export interface CitationResolution {
    readonly path: string;
    readonly line: number;
    readonly resolved: boolean;
}

export interface CheckContext {
    readonly ticketId: string;
    readonly ticketBody: string;
    readonly records?: readonly GateRecordEntry[];
    readonly baseline?: GateRecordEntry;
    readonly members?: readonly WorkspaceMember[];
    readonly drift?: readonly string[];
    readonly changed: readonly string[];
    readonly actualTree?: string;
    readonly fileMtimes?: Record<string, string | undefined>;
    readonly declarations: {
        readonly risks: ReadonlySet<string>;
        readonly requirements: ReadonlySet<string>;
    };
    readonly logs?: readonly TaskLog[];
    readonly citationResolutions?: readonly CitationResolution[];
}

const ANSWER = /\b(?:verified|subjective)\b|owner to run in owner review/iu;
const NONE_ANSWER = /^\s*none\b/iu;
const DOCS_ONLY = /\bdocs[-\s]only\s+(?:change|ticket)\b/giu;
const NEGATION = /\b(?:not|no|never)\b|n't/iu;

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

const recordFindings = (context: CheckContext, records: readonly GateRecordEntry[]): Finding[] => {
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

const driftFindings = (
    context: CheckContext,
    ticketPaths: Set<string>,
    tracked: Set<string>
): Finding[] => {
    const findings: Finding[] = [];
    const latest = latestRecord(context.records ?? []);
    const changedPaths = new Set(context.changed.map((value) => normalizePath(value)));
    const driftPaths = (context.drift ?? []).map((value) => normalizePath(value));
    const startedAt = latest?.record.startedAt;
    const added = new Set(
        [...ticketPaths].filter(
            (file) =>
                startedAt !== undefined &&
                changedPaths.has(file) &&
                !tracked.has(file) &&
                (context.fileMtimes?.[file] ?? '') > startedAt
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
                message: `${file} was written at ${String(context.fileMtimes?.[file])}, after ${String(latest.path)} started at ${latest.record.startedAt}; re-run the gate`,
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

const claimFindings = (
    context: CheckContext,
    result: ParsedResult,
    claimPaths: Set<string>
): Finding[] => {
    const findings: Finding[] = [];
    const changed = new Set(context.changed.map((value) => normalizePath(value)));
    const claimed = result.found
        ? extractChangedPaths(result.sections?.get('Changed') ?? '')
        : new Set<string>();
    for (const file of claimed) {
        if (!changed.has(file)) {
            findings.push({
                severity: 'blocking',
                code: 'claimed-unchanged',
                message: `### Changed claims ${file}, but git status does not list it`,
            });
        }
    }
    for (const file of claimPaths) {
        if (changed.has(file) && !claimed.has(file)) {
            findings.push({
                severity: 'blocking',
                code: 'unclaimed-change',
                message: `${file} is changed in the working tree but is not in ### Changed`,
            });
        }
    }
    return findings;
};

const identifierFindings = (
    result: ParsedResult,
    declarations: CheckContext['declarations']
): Finding[] => {
    const findings: Finding[] = [];
    if (!result.found) {
        return findings;
    }
    const identifiers = extractIdentifiers(result.body ?? '');
    for (const id of identifiers) {
        if (isRiskId(id) && !declarations.risks.has(id)) {
            findings.push({
                severity: 'blocking',
                code: 'unknown-risk',
                message: `${id} is cited in the Result but is not declared in any RISKS.md`,
            });
        }
        if (isRequirementId(id) && !declarations.requirements.has(id)) {
            findings.push({
                severity: 'blocking',
                code: 'unknown-requirement',
                message: `${id} is cited in the Result but is not declared in any REQUIREMENTS.md`,
            });
        }
    }
    return findings;
};

const checklistFindings = (context: CheckContext, result: ParsedResult): Finding[] => {
    const findings: Finding[] = [];
    if (!result.found) {
        return findings;
    }
    const ticketItems = checklistItems(topSection(context.ticketBody, '## Manual checklist') ?? '');
    const section = result.sections?.get('Manual checklist');
    if (section === undefined) {
        findings.push({
            severity: 'blocking',
            code: 'missing-checklist',
            message: 'the Result has no ### Manual checklist section',
        });
        return findings;
    }
    const items = checklistItems(section);
    if (items.length === 0 && ticketItems.length > 0) {
        findings.push({
            severity: 'blocking',
            code: 'empty-checklist',
            message: `the ticket has ${String(ticketItems.length)} checklist item(s) but the Result answers none`,
        });
    }
    if (items.length > 0 && items.length < ticketItems.length) {
        findings.push({
            severity: 'blocking',
            code: 'checklist-short',
            message: `the Result answers ${String(items.length)} item(s) where the ticket lists ${String(ticketItems.length)}`,
        });
    }
    for (const [index, item] of items.entries()) {
        const ticketItem = ticketItems.at(index);
        // An explicit `none` answers only a ticket that lists no items, or one whose matching
        // item is itself `none`; a real item must be answered `verified`/`subjective`.
        const isNoneAllowed =
            ticketItems.length === 0 || (ticketItem !== undefined && NONE_ANSWER.test(ticketItem));
        if (!ANSWER.test(item) && !(isNoneAllowed && NONE_ANSWER.test(item))) {
            findings.push({
                severity: 'blocking',
                code: 'unanswered-checklist',
                message: `checklist item is not answered: ${item}`,
            });
        }
    }
    return findings;
};

/**
Whether the Result makes an affirmative docs-only claim. A negated phrase ("This is not a docs-only
change.") is not a claim, so its sentence is inspected for `not`/`no`/`n't`.
*/
const hasDocumentationOnlyClaim = (text: string): boolean => {
    for (const match of text.matchAll(DOCS_ONLY)) {
        const sentence = (
            text
                .slice(0, match.index)
                .split(/[.!?\n]/u)
                .at(-1) ?? ''
        ).trim();
        if (!NEGATION.test(sentence)) {
            return true;
        }
    }
    return false;
};

const documentationOnlyFindings = (
    context: CheckContext,
    result: ParsedResult,
    claimPaths: Set<string>
): Finding[] => {
    const findings: Finding[] = [];
    if (!result.found || !hasDocumentationOnlyClaim(result.body ?? '')) {
        return findings;
    }
    const changed = new Set(context.changed.map((value) => normalizePath(value)));
    const nonDocuments = [...claimPaths].filter(
        (file) => changed.has(file) && !file.endsWith('.md')
    );
    for (const file of nonDocuments) {
        findings.push({
            severity: 'blocking',
            code: 'docs-only-mismatch',
            message: `the Result says docs-only, but ${file} is a changed non-doc file`,
        });
    }
    return findings;
};

const logFindings = (logs: readonly TaskLog[]): Finding[] => {
    const findings: Finding[] = [];
    for (const log of logs) {
        if (!log.found) {
            findings.push({
                severity: 'reported',
                code: 'missing-log',
                message: `${log.name} task log is missing`,
            });
        } else if (log.problem !== undefined) {
            findings.push({
                severity: 'blocking',
                code: 'log-finding',
                message: `${log.name}: ${log.problem}`,
            });
        }
    }
    return findings;
};

const citationFindings = (citations: readonly CitationResolution[]): Finding[] => {
    const findings: Finding[] = [];
    for (const citation of citations) {
        if (!citation.resolved) {
            findings.push({
                severity: 'blocking',
                code: 'unresolved-citation',
                message: `${citation.path}:${String(citation.line)} does not resolve to a line in the working tree`,
            });
        }
    }
    return findings;
};

/**
The whole structural verdict over a context the caller assembled (or a fixture supplies). Pure, so
`tools/gate/tests/unit/check-result.test.ts` can pin every classification without a gate.
*/
export const analyseResult = (context: CheckContext): Report => {
    const result = parseResult(context.ticketBody);
    const records = context.records ?? [];
    const tracked = trackedPathsOf(records);
    const ticketPaths = ticketPathsOf(context, result);
    const claimPaths = claimPathsOf(context, result);
    const findings: Finding[] = [
        ...(result.found
            ? []
            : [
                  {
                      severity: 'blocking' as const,
                      code: 'missing-result',
                      message: 'the ticket has no ## Result section',
                  },
              ]),
        ...recordFindings(context, records),
        ...scopeFindings(context),
        ...driftFindings(context, ticketPaths, tracked),
        ...claimFindings(context, result, claimPaths),
        ...identifierFindings(result, context.declarations),
        ...checklistFindings(context, result),
        ...documentationOnlyFindings(context, result, claimPaths),
        ...logFindings(context.logs ?? []),
        ...citationFindings(context.citationResolutions ?? []),
    ];
    const blockingCount = findings.filter((finding) => finding.severity === 'blocking').length;
    return {
        findings,
        blocking: blockingCount,
        reported: findings.length - blockingCount,
    };
};
