/**
 * `audit`: the backstop for a close the writer never saw. Every ticket in a closing column is checked
 * for the review section that records its close, and every concrete gate-record citation is checked
 * against the record on disk — its ticket, its non-zero exit, and, for an `owner-review` ticket only,
 * the checkout the record pinned. It also reports a live `to-plan`/`todo` ticket carrying
 * `dep-review` without `dep-signoff` as a bypass. Read-only: it prints findings to stderr and exits
 * 1, or a clean line to stdout and exits 0.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { treePathDrift, treeReport, untrackedDrift } from '@repo/harness-workspace-state';

import {
    CLOSING_STATUSES,
    closingRefusal,
    hasClosingSection,
    isAbandonedWontfix,
    isUnsignedDependency,
} from '../model/policy.ts';
import { readBoard, type Ticket } from '../board/read.ts';
import { BoardError, isRecord } from '../board/utility.ts';
import { parseReportArguments } from './report-flags.ts';
import type { Command, CommandContext } from '../command.ts';

const USAGE = `Usage:
  pnpm board audit [<dir>] [--include-archive]

  Fail when a closed ticket has no review section, or cites a gate record that
  is foreign, undiscussed, missing for an owner-review ticket, or — for an
  owner-review ticket only — no longer matches the checkout (see agent_memory/build.md, "A gate record is per ticket").
  A done ticket's record is history, present or pruned.
  Fail when a to-plan or todo ticket carries dep-review without dep-signoff.
  An abandoned \`## Wontfix\` done ticket is skipped entirely.
  Read-only; prints findings to stderr and exits 1.

  <dir>              Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)
  --include-archive  Also read archived/ history
  -h, --help         Show this message`;

export const auditCommand: Command = {
    name: 'audit',
    summary: 'Fail a close with no review section or a bad cited gate record.',
    usage: USAGE,
    hasDirectoryPositional: true,
    takesValue: [],
    run: runAudit,
};

interface AuditOptions {
    readonly includeArchive: boolean;
}

interface GateRecord {
    readonly ticket: string;
    readonly exit: number;
    readonly treePaths?: unknown;
    readonly untracked?: unknown;
}

type RecordReading =
    | { readonly found: true; readonly record: GateRecord }
    | { readonly found: false };

// A concrete gate-record citation names one directory and one `.exit.json` file with no elision or
// placeholder: `tmp/gate/…/verify.exit.json`, `tmp/gate/<id>/…` and `tmp/gate/{id}/…` are prose.
const RECORD_CITATION = /tmp\/gate\/(?<directory>[^\s/]+)\/(?<gate>[^\s/]+\.exit\.json)/gu;
const NON_CONCRETE = /[…<>{}*$]|\.\.\./u;

function runAudit(context: CommandContext): number {
    let options: AuditOptions;
    try {
        options = parseReportArguments('audit', context.argv, {
            allowed: ['--include-archive'],
            usage: USAGE,
        });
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

    return auditClosedTickets(tickets, options, context);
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
 * The backstop for a close the writer never saw: the owner's extension writes the frontmatter directly,
 * and a hand edit can do anything. Every ticket in a closing column is checked, whether or not it
 * carries work — an empty close is exactly the miss the writer would have refused. A ticket with no
 * section naming who checked it is reported on stderr and fails the command; the orchestrator runs this
 * at preflight. `archived/` is history, not a live column, so every check skips it unless asked for.
 * With `--include-archive`, a done ticket carrying a recognized close — a review heading or
 * `## Superseded` — is also named as misplaced: it has a legitimate home at `done/<id>.md`, while a
 * done ticket with none of them is the documented pre-rule exception and stays silent. An abandoned
 * `done` ticket closed with `## Wontfix` is skipped entirely, in either scope, including its cited
 * gate records and any archived-placement finding.
 */
function auditClosedTickets(
    tickets: readonly Ticket[],
    options: AuditOptions,
    context: CommandContext
): number {
    const considered = tickets.filter(
        (ticket) => options.includeArchive || ticket.folder !== 'archived'
    );
    const boardIds = new Set(considered.map((ticket) => ticket.id));
    const refusals: string[] = [];
    const notes: string[] = [];

    for (const ticket of considered) {
        if (isAbandonedWontfix(ticket.status ?? '', ticket.body)) {
            continue;
        }
        const misplaced = misplacedArchivedDoneRefusal(ticket);
        if (misplaced !== undefined) {
            refusals.push(misplaced);
        }
        if (
            ticket.folder !== 'archived' &&
            (ticket.status === 'to-plan' || ticket.status === 'todo')
        ) {
            if (isUnsignedDependency(ticket.labels)) {
                refusals.push(unsignedDependencyRefusal(ticket));
            }
            continue;
        }
        if (!CLOSING_STATUSES.includes(ticket.status ?? '')) {
            continue;
        }
        if (
            ticket.folder === 'archived' &&
            ticket.status === 'done' &&
            !hasClosingSection(ticket.status, ticket.body)
        ) {
            continue;
        }
        pushClosingRefusal(refusals, ticket);
        const citation = recordCitationRefusals(ticket, boardIds);
        refusals.push(...citation.refusals);
        if (citation.note !== undefined) {
            notes.push(citation.note);
        }
    }

    for (const note of notes) {
        context.err(`note: ${note}`);
    }
    for (const refusal of refusals) {
        context.err(`error: ${refusal}`);
    }
    if (refusals.length > 0) {
        return 1;
    }
    context.out(
        'Clean: no closed ticket lacks a review section, no to-plan or todo ticket carries dep-review without dep-signoff, and every cited gate record is present when its ticket is owner-review, names the ticket, discusses any non-zero exit, and still matches the checkout while its ticket is owner-review.'
    );
    return 0;
}

/**
 * The live-board bypass: a `dep-review` ticket in `to-plan` or `todo` without `dep-signoff` was
 * written by a path that skipped the writer's guard, so the audit names it like a close finding.
 */
function unsignedDependencyRefusal(ticket: Ticket): string {
    return `${ticket.id}: carries dep-review without dep-signoff in ${ticket.status}; the dependency-auditor signs off before a dep-review ticket enters to-plan, or demote it to to-analyze.`;
}

/**
 * A `done` ticket lives at `done/<id>.md`; `archived/` is history. One carrying a recognized close
 * (a review heading or `## Superseded`) could have been moved, so it is reported with its expected
 * home. A close from before the review-heading rule has none of them and is the documented archived
 * exception, not a finding. An abandoned `## Wontfix` ticket is skipped before this check.
 */
function misplacedArchivedDoneRefusal(ticket: Ticket): string | undefined {
    const isMisplaced =
        ticket.folder === 'archived' &&
        ticket.status === 'done' &&
        hasClosingSection(ticket.status, ticket.body);
    return isMisplaced
        ? `${ticket.id}: done ticket sits in archived/; expected done/${ticket.id}.md.`
        : undefined;
}

function pushClosingRefusal(refusals: string[], ticket: Ticket): void {
    const refusal = closingRefusal({
        id: ticket.id,
        status: ticket.status,
        body: ticket.body,
    });
    if (refusal !== undefined) {
        refusals.push(refusal);
    }
}

/**
 * The gate-record half of the audit: a closing ticket's body must cite its own record, and that record
 * must name the ticket and — when non-zero — be discussed. The record must exist and its `treePaths`
 * and `untracked` maps must match the checkout only when the ticket is `owner-review`, where admission
 * happens; a `done/` ticket's record is history whether present or pruned, so a post-close ledger
 * write or commit does not stale it. A citation of another board id is `foreign ticket` for any
 * closing ticket; a directory that is not a board id (`owner`, a probe) is prose and ignored. A
 * ticket that mentions `tmp/gate` only in elided form gets a `note:` so the skip is visible.
 */
function recordCitationRefusals(
    ticket: Ticket,
    boardIds: ReadonlySet<string | undefined>
): { readonly refusals: string[]; readonly note: string | undefined } {
    const citations = concreteCitations(ticket.body);
    if (citations.length === 0) {
        const isMentioned = ticket.body.includes('tmp/gate');
        return {
            refusals: [],
            note: isMentioned
                ? `${ticket.id}: mentions tmp/gate only in elided form; no concrete record to check.`
                : undefined,
        };
    }
    return {
        refusals: citations.flatMap((citation) => citationRefusals(ticket, citation, boardIds)),
        note: undefined,
    };
}

function concreteCitations(body: string): string[] {
    const citations = new Set<string>();
    for (const match of body.matchAll(RECORD_CITATION)) {
        if (!NON_CONCRETE.test(match[0])) {
            citations.add(match[0]);
        }
    }
    return [...citations];
}

function citationRefusals(
    ticket: Ticket,
    citation: string,
    boardIds: ReadonlySet<string | undefined>
): string[] {
    const match = /^tmp\/gate\/(?<directory>[^/]+)\//u.exec(citation);
    const groups = match === null ? undefined : match.groups;
    const directory = groups === undefined ? undefined : groups.directory;
    if (directory !== ticket.id) {
        return directory !== undefined && boardIds.has(directory)
            ? [
                  `${ticket.id}: cited gate record ${citation} belongs to ticket ${directory} (foreign ticket).`,
              ]
            : [];
    }

    const reading = readRecord(citation);
    if (!reading.found) {
        // The owner prunes a `done/` ticket's gate directory; a missing record is history there, not
        // a board defect. Admission happens in `owner-review`, so only that column needs the record.
        return ticket.status === 'owner-review'
            ? [`${ticket.id}: cited gate record ${citation} is missing.`]
            : [];
    }
    const { record } = reading;
    if (record.ticket !== ticket.id) {
        return [
            `${ticket.id}: cited gate record ${citation} names ticket ${record.ticket} (foreign ticket).`,
        ];
    }
    if (record.exit !== 0 && !isExitDiscussed(ticket.body, record.exit)) {
        return [
            `${ticket.id}: cited gate record ${citation} exited ${record.exit} (exit ${record.exit} not discussed).`,
        ];
    }
    // The tree-drift comparison is admission-time (`owner-review` only): a `done` ticket's record is
    // history, so a later ledger write or commit does not stale it and `treeReport()` is not read.
    if (ticket.status !== 'owner-review') {
        return [];
    }
    // An older record without `untracked` is history, so the untracked listing is read only when the
    // record carries the map: a fixture or checkout handed an old record need not be a git repository.
    const untrackedDrifted =
        record.untracked === undefined
            ? []
            : untrackedDrift(record.untracked, treeReport().untracked);
    const drifted = [...treePathDrift(record.treePaths), ...untrackedDrifted];
    if (drifted.length === 0) {
        return [];
    }
    const [firstDrifted] = drifted;
    const extra = drifted.length - 1;
    return [
        `${ticket.id}: cited gate record ${citation} no longer matches the checkout at ${firstDrifted}${
            extra === 0 ? '' : ` (and ${String(extra)} more)`
        } — re-run the gate.`,
    ];
}

/**
 * `found: false` covers a missing file and a malformed record alike: both are a citation the audit
 * cannot verify, which is the `missing` finding — reported only for an `owner-review` ticket, whose
 * own record must exist before admission. A `done` ticket's record is history, present or pruned.
 */
function readRecord(citation: string): RecordReading {
    try {
        const record: unknown = JSON.parse(readFileSync(path.resolve(citation), 'utf8'));
        if (isGateRecord(record)) {
            return { found: true, record };
        }
    } catch {
        // A malformed record is a record the audit cannot verify.
    }
    return { found: false };
}

function isGateRecord(value: unknown): value is GateRecord {
    return isRecord(value) && typeof value.ticket === 'string' && typeof value.exit === 'number';
}

/**
 * "Discussed" is deliberately blunt: `exit: <n>` or `exit <n>` anywhere in the body. Anything smarter
 * is a heuristic.
 */
function isExitDiscussed(body: string, exit: number): boolean {
    return new RegExp(String.raw`exit:?\s+${exit}\b`, 'u').test(body);
}
