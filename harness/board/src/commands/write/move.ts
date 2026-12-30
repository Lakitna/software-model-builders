/**
 * `move`: set a ticket's status, relocate it between the board root and `done/`, stamp `completedAt`
 * as it enters `done` (clear it as it leaves), and apply `--priority`/`--labels`. A closing column
 * refuses unless the body records the close, `to-plan` refuses unless the ticket carries one
 * `size:*` label and, when `dep-review`, a `dep-signoff`, and a `backlog` ticket cannot leave the
 * owner's intent column.
 */
import type { Command, CommandContext } from '../../command.ts';
import { DONE, PRIORITIES, SIZES, STAGES } from '../../board/constants.ts';
import { assertOneOf, commit, find, parseFlags } from '../../board/write.ts';
import { BoardError, now, type WriteFlags } from '../../board/utility.ts';
import { splitLabels, type BoardTicket } from '../../model/frontmatter.ts';
import { closingRefusal, isUnsignedDependency } from '../../model/policy.ts';

const USAGE = `Usage:
  pnpm board move <id> <status> [--priority <p>] [--labels <a,b>] [--dir <dir>]

  status    ${STAGES.join(' | ')}
  priority  ${PRIORITIES.join(' | ')}
  --dir     Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)`;

export const moveCommand: Command = {
    name: 'move',
    summary: 'Move a ticket to another status (and relocate it for done).',
    usage: USAGE,
    takesValue: ['--priority', '--labels'],
    run: runMove,
};

function runMove(context: CommandContext): number {
    try {
        const { flags, positional } = parseFlags(context.argv);
        moveTicket(context.featuresDirectory, positional, flags, context.out);
        return 0;
    } catch (error) {
        if (error instanceof BoardError) {
            context.err(`error: ${error.message}`);
            return 1;
        }
        throw error;
    }
}

function moveTicket(
    directory: string,
    positional: readonly string[],
    flags: WriteFlags,
    out: (line: string) => void
): void {
    const id = positional.at(0);
    const status = positional.at(1);
    if (id === undefined || status === undefined) {
        throw new BoardError('Usage: move <id> <status>');
    }
    assertOneOf(status, STAGES, 'status');

    const ticket = find(directory, id);
    // `completedAt` means when the ticket was completed, not when it last entered `done/`: a
    // relocation inside `done` keeps its stamp, and only a status change stamps or clears it. The
    // folder can disagree with the status (a done ticket left in `archived/`), so read the field.
    const previousStatus = ticket.fields.get('status');
    assertBacklogExit(ticket, previousStatus, status);
    assertReviewable(ticket, status);
    const wasDone = previousStatus === DONE;
    ticket.fields.set('status', status);
    ticket.fields.set('modified', now());
    if (status === DONE) {
        if (!wasDone) {
            ticket.fields.set('completedAt', now());
        }
    } else if (wasDone) {
        ticket.fields.set('completedAt', '');
    }
    if (flags.priority !== undefined) {
        assertOneOf(flags.priority, PRIORITIES, 'priority');
        ticket.fields.set('priority', flags.priority);
    }
    if (flags.labels !== undefined) {
        ticket.fields.set('labels', flags.labels);
    }
    if (status === 'to-plan') {
        assertPlanSized(ticket);
        assertPlanSignedOff(ticket);
    }

    commit(directory, ticket, out);
}

/**
 * `backlog` is the owner's intent column: no CLI path moves a ticket out of it, with no flag or
 * environment escape. The owner promotes a backlog ticket with the VS Code extension or a hand
 * edit, both of which bypass this writer.
 */
function assertBacklogExit(
    ticket: BoardTicket,
    previousStatus: string | undefined,
    status: string
): void {
    if (previousStatus !== 'backlog' || status === 'backlog') {
        return;
    }
    const id = ticket.fields.get('id');
    throw new BoardError(
        `refusing to move ticket "${id}" out of backlog: backlog is the owner's intent column; ` +
            'the owner moves a backlog ticket with the VS Code extension or a hand edit.'
    );
}

/**
 * Closing a ticket needs a section that records why: the Reviewer's verdict, or a wontfix reason.
 * The guard lives here because this is the only writer that can change a status; the rule itself is
 * shared with the audit, which sees the moves this writer never made.
 */
export function assertReviewable(ticket: BoardTicket, status: string): void {
    const refusal = closingRefusal({
        id: ticket.fields.get('id'),
        status,
        body: ticket.body,
    });
    if (refusal !== undefined) {
        throw new BoardError(refusal);
    }
}

/**
 * A ticket enters `to-plan` already analyzed and developer-ready, so it must carry exactly one
 * `size:*` label. `move` judges the resulting set (a `move --labels` that replaces the size is
 * judged by its replacement), and `new --status to-plan` shares the guard so the column cannot be
 * entered unsized through either door. Leaving `to-plan` is unguarded.
 */
export function assertPlanSized(ticket: BoardTicket): void {
    const id = ticket.fields.get('id');
    const sizes = splitLabels(ticket.fields.get('labels') ?? '').filter((label) =>
        label.startsWith('size:')
    );
    if (sizes.length !== 1 || !SIZES.has(sizes[0])) {
        throw new BoardError(
            `Refusing: ticket "${id}" cannot enter to-plan without exactly one size:* label; ` +
                `found ${sizes.length === 0 ? 'none' : sizes.join(', ')}.`
        );
    }
}

/**
 * A ticket whose spec needs a new direct third-party package (`dep-review`) enters `to-plan` only
 * after the dependency-auditor signs it off (`dep-signoff`); the rule is `agent_memory/process.md`
 * § "Dependency readiness and sign-off". `move` judges the resulting label set (a `move --labels`
 * that adds `dep-signoff` is judged by its replacement), and `new --status to-plan` shares the guard
 * so the column cannot be entered unsigned through either door. Leaving `to-plan` is unguarded.
 */
export function assertPlanSignedOff(ticket: BoardTicket): void {
    const id = ticket.fields.get('id');
    if (!isUnsignedDependency(splitLabels(ticket.fields.get('labels') ?? ''))) {
        return;
    }
    throw new BoardError(
        `Refusing: ticket "${id}" is missing dep-signoff; a dep-review ticket needs the dependency-auditor's sign-off before it can enter to-plan. Hand it back to to-analyze for the sign-off.`
    );
}
