/**
Check a ticket's `## Result` against its own gate record and the working tree.

Usage: pnpm check-result <ticket-id> [--json]

The Developer runs this after writing the Result and before hand-over; the Code Reviewer runs it
first and uses its findings as the agenda, never the verdict. It answers the structural half of the
evidence bounce — a missing or foreign record, a tree that moved after the record, a `### Changed`
claim the working tree does not back, a `path:line` citation that resolves nowhere, a `RISK-*`/`REQ-*`
id no ledger declares, an unanswered checklist item, a docs-only claim beside a non-doc change, and a
failing encoding/baseline task log — and judges no prose.

Read-only: it runs no gate, test or build and writes nothing. The drift baseline is the record's
`treePaths`, never `git diff`/`HEAD`, so a sibling session's dirty files are expected: a drifted path
in the ticket's write set (its `## Work` edit targets, `### Changed` claim, or a Result `path:line`) is
Blocking, while a path outside that set is reported. `git status` and a file's mtime against the
record's `startedAt` cover an added (untracked) file, which `treePaths` cannot hold.

Exit 1 on any Blocking finding, 0 otherwise. A ticket without a Result, or with no record anywhere,
is Blocking rather than a pass.
*/
import { pathToFileURL } from 'node:url';

import type { CheckContext, Report } from './check-result/analyse';
import { analyseResult } from './check-result/analyse';
import { collectResult } from './check-result/collect';
import { BOARD } from './ticket-scope';
import { TICKET } from './gate-constants';

export { analyseResult } from './check-result/analyse';
export { parseResult } from './check-result/parse';

const USAGE = 'usage: pnpm check-result <ticket-id> [--json]';

const renderReport = (
    report: Report,
    context: CheckContext & { readonly ticketFile?: string }
): string => {
    const lines = [`check-result ${context.ticketId}`, `ticket: ${String(context.ticketFile)}`];
    const records = context.records ?? [];
    for (const { path: recordPath, record } of records) {
        lines.push(
            `record: ${String(recordPath)} (exit ${String(record.exit)}, tree ${String(record.tree)})`
        );
    }
    if (report.findings.length === 0) {
        lines.push('OK: no findings.');
    }
    for (const finding of report.findings) {
        const label = finding.severity === 'blocking' ? 'BLOCKING' : 'reported';
        lines.push(`${label} ${finding.code}: ${finding.message}`);
    }
    lines.push('', `${String(report.blocking)} blocking, ${String(report.reported)} reported.`);
    return lines.join('\n');
};

const main = async (): Promise<void> => {
    const arguments_ = process.argv.slice(2);
    const unknown = arguments_.find(
        (argument) => argument.startsWith('--') && argument !== '--json'
    );
    const ticketId = arguments_.find((argument) => !argument.startsWith('--'));
    if (unknown !== undefined || ticketId === undefined || !TICKET.test(ticketId)) {
        console.error(USAGE);
        process.exitCode = 2;
        return;
    }
    const context = await collectResult({ ticketId });
    if (context.ticketFile === undefined) {
        console.error(`error: no ${ticketId}.md under ${BOARD.join(', ')}`);
        process.exitCode = 2;
        return;
    }
    const report = analyseResult(context);
    if (arguments_.includes('--json')) {
        console.log(
            JSON.stringify(
                {
                    ticket: ticketId,
                    ticketFile: context.ticketFile,
                    records: (context.records ?? []).map(({ gate, path: recordPath, record }) => ({
                        gate,
                        path: recordPath,
                        ticket: record.ticket,
                        exit: record.exit,
                        tree: record.tree,
                    })),
                    findings: report.findings,
                    blocking: report.blocking,
                    reported: report.reported,
                },
                undefined,
                4
            )
        );
    } else {
        console.log(renderReport(report, context));
    }
    if (report.blocking > 0) {
        process.exitCode = 1;
    }
};

// A module import must not read the board or the working tree; only the entry point runs a check.
const entry = process.argv.at(1);
if (entry !== undefined && pathToFileURL(entry).href === import.meta.url) {
    await main();
}
