/**
 * `move`: set a ticket's status, relocate it between the board root and `done/`, stamp `completedAt`
 * as it enters `done` (clear it as it leaves), and apply `--priority`/`--labels`. A closing column
 * refuses unless the body records the close, and `to-plan` refuses unless the ticket carries one
 * `size:*` label.
 */
import type { Command, CommandContext } from '../../command.ts';
import { DONE, PRIORITIES, SIZES, STAGES } from '../../board/constants.ts';
import { assertOneOf, commit, find, parseFlags } from '../../board/write.ts';
import { BoardError, now, type WriteFlags } from '../../board/utility.ts';
import { splitLabels, type BoardTicket } from '../../model/frontmatter.ts';
import { closingRefusal } from '../../model/policy.ts';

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
    assertReviewable(ticket, status);
    // `completedAt` means when the ticket was completed, not when it last entered `done/`: a
    // relocation inside `done` keeps its stamp, and only a status change stamps or clears it. The
    // folder can disagree with the status (a done ticket left in `archived/`), so read the field.
    const wasDone = ticket.fields.get('status') === DONE;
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
    }

    commit(directory, ticket, out);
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
