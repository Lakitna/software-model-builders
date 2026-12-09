/**
 * The queue's one `order` comparator and the writer's renumber helpers. The listing and the write
 * commands both compare keys through `compareOrder`, so `--stage <column> --limit 1` and a placement
 * name the same ticket.
 */
import { writeFileSync } from 'node:fs';

import { BoardError, type WriteFlags } from '../board/utility.ts';
import { serialize, type BoardTicket } from './frontmatter.ts';

export const ORDER_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/**
 * All-digit keys compare numerically, a missing key sorts last, and everything else compares by code
 * unit.
 */
export function compareOrder(a: string | undefined, b: string | undefined): number {
    if (a === b) {
        return 0;
    }
    if (a === undefined || b === undefined) {
        return a === undefined ? 1 : -1;
    }
    return /^\d+$/u.test(a) && /^\d+$/u.test(b) ? Number(a) - Number(b) : compareStrings(a, b);
}

function compareStrings(a: string, b: string): number {
    if (a === b) {
        return 0;
    }
    return a < b ? -1 : 1;
}

/**
 * Order two tickets by their `order` key through the one comparator.
 */
export function compareTicketOrder(a: BoardTicket, b: BoardTicket): number {
    return compareOrder(a.fields.get('order'), b.fields.get('order'));
}

/**
 * Column positions as fixed-width keys: `a00`, `a01`, … so every renumber is total and collides
 * never.
 */
export function keyOf(position: number): string {
    const low = position % ORDER_CHARS.length;
    const high = Math.floor(position / ORDER_CHARS.length);
    return `a${ORDER_CHARS[high]}${ORDER_CHARS[low]}`;
}

/**
 * The key that sorts after every key already in the column, by the skill's append rule.
 */
export function nextOrder(tickets: readonly BoardTicket[], status: string): string {
    const keys = tickets
        .filter((ticket) => ticket.fields.get('status') === status)
        .map((ticket) => ticket.fields.get('order') ?? '')
        .filter((key) => key.length > 0)
        .toSorted(compareOrder);
    const last = keys.at(-1);
    if (last === undefined) {
        return 'a0';
    }

    const next = ORDER_CHARS.indexOf(last.at(-1) ?? '') + 1;
    // Past the end of the alphabet, append a mid character: it sorts after the key and can never wrap
    // back below it, which incrementing would do.
    return next < ORDER_CHARS.length ? `${last.slice(0, -1)}${ORDER_CHARS[next]}` : `${last}V`;
}

/**
 * Where a `place` inserts a ticket among its column's other tickets. `--before`/`--after` name an
 * anchor in the same column; a missing anchor is a refusal.
 */
export function insertionIndex(
    others: readonly BoardTicket[],
    flags: WriteFlags,
    anchor: string | undefined
): number {
    if (flags.top === true) {
        return 0;
    }
    if (flags.bottom === true) {
        return others.length;
    }
    if (anchor === undefined) {
        throw new BoardError('place needs --top, --bottom, --before <id> or --after <id>.');
    }

    const index = others.findIndex((ticket) => ticket.fields.get('id') === anchor);
    if (index === -1) {
        throw new BoardError(`No ticket "${anchor}" in that column.`);
    }
    return flags.before === undefined ? index + 1 : index;
}

/**
 * Write the column in its new order, giving each ticket the key its position names. A ticket whose
 * key actually moved is the only one rewritten: a placement deep in a long column would otherwise
 * bump `modified` on every ticket and redraw the board for nothing.
 */
export function renumberColumn(ordered: readonly BoardTicket[], stamp: () => string): void {
    for (const [position, ticket] of ordered.entries()) {
        const key = keyOf(position);
        if (ticket.fields.get('order') === key) {
            continue;
        }
        ticket.fields.set('order', key);
        ticket.fields.set('modified', stamp());
        writeFileSync(ticket.filePath, serialize(ticket), 'utf8');
    }
}
