/**
 * `lint-premises`: the board-snapshot lint. It reads the spec sections (`## Goal` through
 * `## Assumptions`) of every live ticket (fenced lines dropped) and names each line that pastes a
 * board count or a board column with a nearby numeral as a premise. A line naming a ticket id is
 * skipped, as are `done/`/`archived/` tickets. It never writes.
 */
import { readBoard, type Ticket } from '../../board/read.ts';
import { BoardError } from '../../board/utility.ts';
import { fencedLineMask, isHistoryTicket, sectionLines } from '../../board/sections.ts';
import { parseReportArguments } from '../report-flags.ts';
import type { Command, CommandContext } from '../../command.ts';

const USAGE = `Usage:
  pnpm board lint-premises [<dir>] [--json]

  Fail when a ticket body pastes a board snapshot (an N tickets/cards
  count, or a board column with a nearby numeral) as a premise. Point at a
  ticket id or the policy instead. Advisory; prints, never writes.
  Exit 1 on a finding, 0 otherwise.

  <dir>       Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)
  --json      Print machine-readable JSON instead of the default text
  -h, --help  Show this message`;

export const premisesLintCommand: Command = {
    name: 'lint-premises',
    summary: 'Find a board snapshot pasted as a ticket premise.',
    usage: USAGE,
    hasDirectoryPositional: true,
    takesValue: [],
    run: runPremisesLint,
};

const BOARD_COUNT = /\b\d+\s+(?:tickets?|cards?)\b/iu;
const COLUMN_COUNT =
    /\b(?:(?:backlog|to-analyze|to-plan|todo|in-progress|review|owner-review|done)\b[^\n]{0,24}?\b\d+\b|\b\d+\b[^\n]{0,24}?(?:backlog|to-analyze|to-plan|todo|in-progress|review|owner-review|done)\b)/iu;
const TICKET_ID = /\b[a-z0-9]+(?:-[a-z0-9]+)*-[0-9a-f]{10}\b/iu;
/**
 * The authored spec sections the rule scopes to (`## Goal` through `## Assumptions`). Run reports,
 * checklists, Results and review verdicts are not premises.
 */
const SPEC_HEADINGS = [
    /^## Goal\b/u,
    /^## Read first\b/u,
    /^## Preconditions\b/u,
    /^## Hard constraints\b/u,
    /^## Work\b/u,
    /^## Assumptions\b/u,
] as const;
const PREMISE_SHAPES = [
    [BOARD_COUNT, 'board-count phrase; name the ticket id or the policy'],
    [COLUMN_COUNT, 'board column with a nearby numeral; name the ticket id or the policy'],
] as const;

interface PremiseFinding {
    readonly id: string | undefined;
    readonly item: string;
    readonly reason: string;
}

function runPremisesLint(context: CommandContext): number {
    let isJson: boolean;
    try {
        ({ json: isJson } = parseReportArguments('lint-premises', context.argv, {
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

    const findings = lintPremises(tickets);
    printPremisesLint(findings, isJson, context);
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
 * One finding per unfenced spec-section line matching `BOARD_COUNT` or `COLUMN_COUNT`. A line naming
 * a ticket id points at the board rather than pasting it, so it is skipped.
 */
function lintPremises(tickets: readonly Ticket[]): PremiseFinding[] {
    const findings: PremiseFinding[] = [];
    for (const ticket of tickets) {
        if (isHistoryTicket(ticket)) {
            continue;
        }
        for (const line of specLines(ticket.body)) {
            if (TICKET_ID.test(line)) {
                continue;
            }
            const reason = premiseReason(line);
            if (reason !== undefined) {
                findings.push({ id: ticket.id, item: line.trim(), reason });
            }
        }
    }
    return findings;
}

/**
 * The unfenced lines of the spec sections (`## Goal` through `## Assumptions`), in body order. A
 * missing section contributes nothing; a fenced example inside one is skipped.
 */
function specLines(body: string): string[] {
    const fenced = fencedLineMask(body);
    const lines: string[] = [];
    for (const heading of SPEC_HEADINGS) {
        for (const sectionLine of sectionLines(body, heading)) {
            if (fenced.at(sectionLine.line - 1) === true) {
                continue;
            }
            lines.push(sectionLine.text);
        }
    }
    return lines;
}

function premiseReason(line: string): string | undefined {
    const shape = PREMISE_SHAPES.find(([pattern]) => pattern.test(line));
    return shape === undefined ? undefined : shape[1];
}

function printPremisesLint(
    findings: readonly PremiseFinding[],
    isJson: boolean,
    context: CommandContext
): void {
    if (isJson) {
        context.out(JSON.stringify(findings, undefined, 2));
        return;
    }
    for (const finding of findings) {
        context.err(`error: ${finding.id}: ${finding.item} (${finding.reason})`);
    }
    if (findings.length === 0) {
        context.out('Clean: no board snapshot pasted as a ticket premise.');
    }
}
