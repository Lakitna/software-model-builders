/**
 * `lint-read-first`: the spec-completeness lint. It reads the backticked paths and symbols in
 * `## Work` and names each one `## Read first` does not mention. A symbol in a `## Work` step that
 * names a file `## Read first` gives passes; a test path is a proving test only when the same step
 * already names a non-test file Read first gives. It never writes.
 */
import { readBoard, type Ticket } from '../../board/read.ts';
import { BoardError } from '../../board/utility.ts';
import {
    addReadFirstFinding,
    backtickedSpans,
    isHistoryTicket,
    isSymbolToken,
    isTestPath,
    isWorkPath,
    readFirstMentions,
    READ_FIRST_HEADING,
    sectionLines,
    workSteps,
    WORK_HEADING,
    type ReadFirstFinding,
} from '../../board/sections.ts';
import { parseReportArguments } from '../report-flags.ts';
import type { Command, CommandContext } from '../../command.ts';

const USAGE = `Usage:
  pnpm board lint-read-first [<dir>] [--json]

  Fail when a Work path or symbol is missing from Read first; a symbol in a
  named file passes, and a test path is a proving test only when the step names
  a non-test file Read first gives. Advisory; prints, never writes.
  Exit 1 on a finding, 0 otherwise.

  <dir>       Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)
  --json      Print machine-readable JSON instead of the default text
  -h, --help  Show this message`;

export const readFirstLintCommand: Command = {
    name: 'lint-read-first',
    summary: 'Find a Work path or symbol missing from Read first.',
    usage: USAGE,
    hasDirectoryPositional: true,
    takesValue: [],
    run: runReadFirstLint,
};

function runReadFirstLint(context: CommandContext): number {
    let isJson: boolean;
    try {
        ({ json: isJson } = parseReportArguments('lint-read-first', context.argv, {
            allowed: ['--json'],
            usage: USAGE,
        }));
    } catch (error) {
        return refuse(context, error);
    }

    let tickets: Ticket[];
    try {
        tickets = readBoard(context.featuresDirectory);
    } catch (error) {
        context.err(
            `Cannot read features directory ${context.featuresDirectory}\n${errorMessage(error)}`
        );
        return 1;
    }

    const findings = lintReadFirst(tickets);
    printReadFirstLint(findings, isJson, context);
    return findings.length > 0 ? 1 : 0;
}

function refuse(context: CommandContext, error: unknown): number {
    if (error instanceof BoardError) {
        context.err(error.message);
        return 1;
    }
    throw error;
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

/**
 * A backticked Work path belongs in Read first, and a Work symbol passes when it is named there or
 * its Step names a file Read first gives. A test path is a proving test only when the same step
 * already names a non-test file Read first gives; a lone test path is still reading. Only paths with
 * a known file extension (or a `tests/` path) and symbol-shaped spans are compared; a `## Work` step
 * is an unindented list item and its continuation lines, so a symbol on the line after its file still
 * sees that file. The match is an advisory substring, never a judgement of the spec.
 */
function lintReadFirst(tickets: readonly Ticket[]): ReadFirstFinding[] {
    const findings: ReadFirstFinding[] = [];
    const seen = new Set<string>();
    for (const ticket of tickets) {
        if (isHistoryTicket(ticket)) {
            continue;
        }
        const { body } = ticket;
        const work = sectionLines(body, WORK_HEADING);
        if (work.length === 0) {
            continue;
        }
        const readFirst = sectionLines(body, READ_FIRST_HEADING)
            .map((line) => line.text)
            .join('\n');
        for (const step of workSteps(work)) {
            const spans = backtickedSpans(step.lines);
            const paths = spans.filter((span) => isWorkPath(span.token));
            const hasNamedFile = paths.some(
                (span) => !isTestPath(span.token) && readFirstMentions(readFirst, span.token)
            );
            for (const span of paths) {
                if (readFirstMentions(readFirst, span.token)) {
                    continue;
                }
                if (hasNamedFile && isTestPath(span.token)) {
                    continue;
                }
                addReadFirstFinding(findings, seen, ticket, step, span.token);
            }
            for (const span of spans) {
                if (
                    hasNamedFile ||
                    isWorkPath(span.token) ||
                    !isSymbolToken(span.raw) ||
                    readFirstMentions(readFirst, span.token)
                ) {
                    continue;
                }
                addReadFirstFinding(findings, seen, ticket, step, span.token);
            }
        }
    }
    return findings.toSorted(
        (a, b) => compareStrings(a.id ?? '', b.id ?? '') || compareStrings(a.missing, b.missing)
    );
}

function printReadFirstLint(
    findings: readonly ReadFirstFinding[],
    isJson: boolean,
    context: CommandContext
): void {
    if (isJson) {
        context.out(JSON.stringify(findings, undefined, 2));
        return;
    }
    for (const finding of findings) {
        context.err(
            `error: ${finding.id}: Read first is missing ${finding.missing} (named in Work: ${finding.work})`
        );
    }
    if (findings.length === 0) {
        context.out(
            "Clean: every Work path and symbol is in Read first, with a step's proving test exempt when the step names a file Read first gives."
        );
    }
}

function compareStrings(a: string, b: string): number {
    if (a === b) {
        return 0;
    }
    return a < b ? -1 : 1;
}
