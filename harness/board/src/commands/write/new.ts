/**
 * `new`: allocate a ticket's id, column `order` and every timestamp from a title, under the board
 * lock so two concurrent filings cannot take the same key. A title whose slug already exists, or
 * whose canonical path another file occupies, is refused before any write.
 */
import { hash } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';

import type { Command, CommandContext } from '../../command.ts';
import { DONE, PRIORITIES, STAGES } from '../../board/constants.ts';
import { withBoardLock } from '../../board/lock.ts';
import { assertOneOf, commit, parseFlags, readAll } from '../../board/write.ts';
import { BoardError, now, relative, type WriteFlags } from '../../board/utility.ts';
import { nextOrder } from '../../model/order.ts';
import { assertPlanSignedOff, assertPlanSized, assertReviewable } from './move.ts';

const USAGE = `Usage:
  pnpm board new --title "<title>" [--status <s>] [--priority <p>] [--labels <a,b>] [--dir <dir>]

  status    ${STAGES.join(' | ')}
  priority  ${PRIORITIES.join(' | ')}
  --dir     Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)`;

export const newCommand: Command = {
    name: 'new',
    summary: 'Create a ticket from a title, appending it to its column.',
    usage: USAGE,
    takesValue: ['--title', '--status', '--priority', '--labels'],
    run: runNew,
};

function runNew(context: CommandContext): number {
    try {
        const { flags } = parseFlags(context.argv);
        createTicket(context.featuresDirectory, flags, context.out);
        return 0;
    } catch (error) {
        if (error instanceof BoardError) {
            context.err(`error: ${error.message}`);
            return 1;
        }
        throw error;
    }
}

function createTicket(directory: string, flags: WriteFlags, out: (line: string) => void): void {
    if (flags.title === undefined) {
        throw new BoardError(
            'Usage: new --title "<title>" [--status <s>] [--priority <p>] [--labels <a,b>]'
        );
    }
    const status = flags.status ?? 'backlog';
    assertOneOf(status, STAGES, 'status');
    const priority = flags.priority ?? 'medium';
    assertOneOf(priority, PRIORITIES, 'priority');

    const id = slug(flags.title);
    const stamp = now();
    withBoardLock(directory, () => {
        // `new` derives the id from the title alone, so a repeated title resolves to the same path and
        // would overwrite the earlier ticket. Refuse, before any write, wherever the id already lives.
        // The check runs under the lock: a filing that waited must see the one that committed while it
        // waited, or two concurrent same-title calls both pass an empty-board read and the second
        // overwrites the first.
        const clash = readAll(directory).find((candidate) => candidate.fields.get('id') === id);
        if (clash !== undefined) {
            throw new BoardError(
                `Refusing: a ticket with id "${id}" already exists at ${relative(clash.filePath)}. ` +
                    'Rename the title, or edit the existing ticket.'
            );
        }
        // A file `readAll` filters out (frontmatter without an id field) still occupies the path; check
        // both canonical locations, because the existing file may sit in the other folder.
        const canonical = [
            path.join(directory, `${id}.md`),
            path.join(directory, DONE, `${id}.md`),
        ].find((candidate) => existsSync(candidate));
        if (canonical !== undefined) {
            throw new BoardError(
                `Refusing: ${relative(canonical)} already exists. Rename the title, or edit the existing ticket.`
            );
        }
        const fields = new Map([
            ['id', id],
            ['status', status],
            ['priority', priority],
            ['assignee', ''],
            ['dueDate', ''],
            ['created', stamp],
            ['modified', stamp],
            ['completedAt', status === DONE ? stamp : ''],
            ['labels', flags.labels ?? ''],
            ['order', nextOrder(readAll(directory), status)],
        ]);

        const ticket = {
            fields,
            body: `\n# ${flags.title}\n`,
            filePath: path.join(directory, status === DONE ? DONE : '', `${id}.md`),
        };
        assertReviewable(ticket, status);
        if (status === 'to-plan') {
            assertPlanSized(ticket);
            assertPlanSignedOff(ticket);
        }
        commit(directory, ticket, out);
    });
}

/**
 * The slug is the leading readable part of the title plus the first ten hex digits of its md5, so a
 * repeated title always resolves to the same id and `createTicket` can refuse it.
 */
function slug(title: string): string {
    const body = title
        .toLowerCase()
        .replaceAll(/[^a-z0-9 -]/gu, '')
        .replaceAll(/\s+/gu, '-')
        .replaceAll(/-+/gu, '-')
        .replaceAll(/^-|-$/gu, '')
        .slice(0, 20)
        .replaceAll(/-$/gu, '');
    return `${body.length > 0 ? body : 'feature'}-${hash('md5', title).slice(0, 10)}`;
}
