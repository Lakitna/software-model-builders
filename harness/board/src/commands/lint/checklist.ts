/**
 * `lint-checklist`: the Code Reviewer's mechanical pre-check. It reads the `## Manual checklist`
 * section of every authored ticket and names each item that neither carries a backticked span (a
 * test path, command or artifact) nor the `subjective` tag. A `subjective` item must also carry a
 * backticked artifact and a falsifier sentence containing `wrong` or `fails`. It never writes.
 */
import { readBoard, type Ticket } from '../../board/read.ts';
import { BoardError } from '../../board/utility.ts';
import { manualChecklistItems } from '../../model/policy.ts';
import { parseReportArguments } from '../report-flags.ts';
import { BACKTICKED_SPAN, BACKTICKED_SPANS } from '../../board/sections.ts';
import type { Command, CommandContext } from '../../command.ts';

const USAGE = `Usage:
  pnpm board lint-checklist [<dir>] [--json]

  Fail when a todo/review/owner-review Manual checklist item names no
  backticked artifact and is not \`subjective\`; a subjective item must carry an
  artifact and a wrong/fails falsifier. Advisory report; prints, never writes.
  Exit 1 on a finding, 0 otherwise.

  <dir>       Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)
  --json      Print machine-readable JSON instead of the default text
  -h, --help  Show this message`;

export const checklistLintCommand: Command = {
    name: 'lint-checklist',
    summary: 'Find a Manual checklist item that proves nothing.',
    usage: USAGE,
    hasDirectoryPositional: true,
    takesValue: [],
    run: runChecklistLint,
};

// `to-analyze` is intake with no checklist yet, `to-plan` is analyzed and authored, and
// `done/`/`archived/` are history.
const CHECKLIST_STATUSES = new Set(['to-plan', 'todo', 'review', 'owner-review']);
const SUBJECTIVE_TAG = /\bsubjective\b/iu;
const BACKTICKED_SUBJECTIVE_TAG = /`subjective`/giu;
const FALSIFIER = /\b(?:wrong|fails)\b/iu;

interface ChecklistFinding {
    readonly id: string | undefined;
    readonly item: string;
    readonly reason: string;
}

function runChecklistLint(context: CommandContext): number {
    let isJson: boolean;
    try {
        ({ json: isJson } = parseReportArguments('lint-checklist', context.argv, {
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

    const findings = lintChecklists(tickets);
    printChecklistLint(findings, isJson, context);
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
 * One finding per item that proves nothing. An item passes by naming a backticked artifact (a test
 * path, command or other reviewable object) or by carrying the `subjective` tag; a tagged item then
 * also needs a backticked artifact and a falsifier sentence (`wrong` or `fails`). The tag and
 * falsifier are read from the item with backticked spans removed, so a marker inside an artifact does
 * not count; an artifact only satisfies the artifact rule. An explicit empty checklist, a history
 * ticket (`done/`/`archived/`, even with a stale open status) and a ticket with no section are not
 * findings. The reviewer still judges whether the named test proves the claim.
 */
function lintChecklists(tickets: readonly Ticket[]): ChecklistFinding[] {
    const findings: ChecklistFinding[] = [];
    for (const ticket of tickets) {
        if (
            !CHECKLIST_STATUSES.has(ticket.status ?? '') ||
            ticket.folder === 'done' ||
            ticket.folder === 'archived'
        ) {
            continue;
        }
        const items = manualChecklistItems(ticket.body);
        for (const item of items) {
            const reason = checklistItemReason(item);
            if (reason !== undefined) {
                findings.push({ id: ticket.id, item, reason });
            }
        }
    }
    return findings;
}

/**
 * `undefined` means the item passes; otherwise the literal rule it breaks.
 */
function checklistItemReason(item: string): string | undefined {
    const hasArtifact = BACKTICKED_SPAN.test(item.replaceAll(BACKTICKED_SUBJECTIVE_TAG, ''));
    const prose = item
        .replaceAll(BACKTICKED_SUBJECTIVE_TAG, 'subjective')
        .replaceAll(BACKTICKED_SPANS, '');
    if (!SUBJECTIVE_TAG.test(prose)) {
        return hasArtifact ? undefined : 'no backticked artifact and not subjective';
    }
    if (!hasArtifact) {
        return 'subjective item has no backticked artifact';
    }
    return FALSIFIER.test(prose) ? undefined : 'subjective item has no wrong/fails falsifier';
}

/**
 * One `error:` line per failing item with its ticket and text; `--json` emits the
 * `{ id, item, reason }` rows.
 */
function printChecklistLint(
    findings: readonly ChecklistFinding[],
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
    if (findings.length > 0) {
        return;
    }
    context.out(
        'Clean: every manual checklist item names a backticked artifact or is a falsifiable subjective claim.'
    );
}
