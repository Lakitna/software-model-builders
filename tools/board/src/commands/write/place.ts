/**
 * `place`: the only way to change queue position. It inserts the ticket into its column and
 * renumbers that column, so a placement can never collide, never runs out of room between two keys,
 * and never has to interpret a key the extension wrote.
 */
import type { Command, CommandContext } from '../../command.ts';
import { withBoardLock } from '../../board/lock.ts';
import { find, parseFlags, readAll } from '../../board/write.ts';
import { BoardError, now, type WriteFlags } from '../../board/utility.ts';
import { compareTicketOrder, insertionIndex, renumberColumn } from '../../model/order.ts';

const USAGE = `Usage:
  pnpm board place <id> --top | --bottom | --before <id> | --after <id> [--dir <dir>]

  <id>       The ticket to place
  --top      Put it first in its column
  --bottom   Put it last in its column
  --before   Put it directly before the named ticket in its column
  --after    Put it directly after the named ticket in its column
  --dir      Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)`;

export const placeCommand: Command = {
    name: 'place',
    summary: 'Place a ticket in its column and renumber that column.',
    usage: USAGE,
    takesValue: ['--before', '--after'],
    run: runPlace,
};

function runPlace(context: CommandContext): number {
    try {
        const { flags, positional } = parseFlags(context.argv);
        placeTicket(context.featuresDirectory, positional, flags, context.out);
        return 0;
    } catch (error) {
        if (error instanceof BoardError) {
            context.err(`error: ${error.message}`);
            return 1;
        }
        throw error;
    }
}

function placeTicket(
    directory: string,
    positional: readonly string[],
    flags: WriteFlags,
    out: (line: string) => void
): void {
    const id = positional.at(0);
    if (id === undefined) {
        throw new BoardError('Usage: place <id> --top | --bottom | --before <id> | --after <id>');
    }

    withBoardLock(directory, () => {
        // Read the ticket under the lock: a `place` that waited must not write a pre-wait snapshot
        // back over a `move` that changed the same ticket's status while it held the lock.
        const ticket = find(directory, id);
        const column = readAll(directory)
            .filter((other) => other.fields.get('status') === ticket.fields.get('status'))
            .toSorted(compareTicketOrder);
        const others = column.filter((other) => other.filePath !== ticket.filePath);
        const anchor = flags.before ?? flags.after;
        const index = insertionIndex(others, flags, anchor);
        const ordered = [...others.slice(0, index), ticket, ...others.slice(index)];
        renumberColumn(ordered, now);
        out(
            `${ticket.fields.get('id')} placed at ${index + 1} of ${ordered.length} in ${ticket.fields.get(
                'status'
            )} (column renumbered)`
        );
    });
}
