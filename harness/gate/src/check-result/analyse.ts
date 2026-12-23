/**
The pure classifications of `check-result`: given a context the collector assembled (or a fixture
supplies), report every way a ticket's `## Result` contradicts its own gate record and the working
tree. No reads here, so a test can pin each branch without a gate.
*/
import type { WorkspaceMember } from '../workspace-members';
import type { GateRecordEntry } from './parse';
import { claimPathsOf, parseResult, ticketPathsOf, trackedPathsOf } from './parse';
import { scopeFindings } from './scope';
import { driftFindings, recordFindings } from './findings-record';
import {
    checklistFindings,
    citationFindings,
    claimFindings,
    documentationOnlyFindings,
    identifierFindings,
    logFindings,
} from './findings-result';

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
    readonly scopeChanged?: readonly string[];
    readonly actualTree?: string;
    readonly fileMtimes?: Record<string, string | undefined>;
    readonly declarations: {
        readonly risks: ReadonlySet<string>;
        readonly requirements: ReadonlySet<string>;
    };
    readonly logs?: readonly TaskLog[];
    readonly citationResolutions?: readonly CitationResolution[];
}

/**
The whole structural verdict over a context the caller assembled (or a fixture supplies). Pure, so
`harness/gate/tests/unit/check-result.test.ts` can pin every classification without a gate.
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
