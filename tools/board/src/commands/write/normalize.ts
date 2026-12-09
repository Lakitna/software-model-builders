/**
 * `normalize`: find an id that has several files on disk and repair it only with `--apply`. The
 * keeper is the copy in the folder its status names, then the canonical `<id>.md` name, then the
 * later `modified`, so a duplicate never loses the body the board would have shown.
 */
import { rmSync } from 'node:fs';
import path from 'node:path';

import type { Command, CommandContext } from '../../command.ts';
import { parseFlags, readAll } from '../../board/write.ts';
import { BoardError, relative } from '../../board/utility.ts';
import type { BoardTicket } from '../../model/frontmatter.ts';
import { DONE } from '../../board/constants.ts';

const USAGE = `Usage:
  pnpm board normalize [--apply] [--dir <dir>]

  --apply    Delete the duplicate files the plan names (default: dry run)
  --dir      Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)`;

export const normalizeCommand: Command = {
    name: 'normalize',
    summary: 'Repair an id that has several files on disk.',
    usage: USAGE,
    takesValue: [],
    run: runNormalize,
};

function runNormalize(context: CommandContext): number {
    try {
        const { flags } = parseFlags(context.argv);
        normalize(context.featuresDirectory, flags.apply === true, context.out);
        return 0;
    } catch (error) {
        if (error instanceof BoardError) {
            context.err(`error: ${error.message}`);
            return 1;
        }
        throw error;
    }
}

function normalize(directory: string, isApply: boolean, out: (line: string) => void): void {
    const groups = new Map<string, BoardTicket[]>();
    for (const ticket of readAll(directory)) {
        const id = ticket.fields.get('id') ?? '';
        groups.set(id, [...(groups.get(id) ?? []), ticket]);
    }

    const plans = groups
        .values()
        .filter((group) => group.length > 1)
        .map((group) => {
            const [keeper] = group.toSorted((left, right) =>
                compareCandidates(directory, left, right)
            );
            const others = group.filter((ticket) => ticket.filePath !== keeper.filePath);
            return { id: keeper.fields.get('id'), keeper, others };
        })
        .toArray();

    if (plans.length === 0) {
        out(`Clean: ${groups.size} id(s), one file each.`);
        return;
    }

    for (const plan of plans) {
        const removed = plan.others.map((ticket) => relative(ticket.filePath)).join(', ');
        out(`${plan.id}: keep ${relative(plan.keeper.filePath)}, remove ${removed}`);
    }

    if (!isApply) {
        out(`\n${plans.length} duplicate id(s). Re-run with --apply to repair.`);
        return;
    }

    for (const plan of plans) {
        for (const ticket of plan.others) {
            rmSync(ticket.filePath);
        }
    }
    out(`\nRepaired ${plans.length} duplicate id(s).`);
}

/**
 * The file whose directory matches its own `status` wins (a `done` ticket belongs in `done/`); then
 * the canonical `<id>.md` name over a `<id>-1.md` sibling; then the later `modified`.
 */
function compareCandidates(directory: string, left: BoardTicket, right: BoardTicket): number {
    const checks = [
        (ticket: BoardTicket) => isInItsFolder(directory, ticket),
        (ticket: BoardTicket) => isBaseName(ticket),
    ];
    for (const check of checks) {
        const difference = Number(check(right)) - Number(check(left));
        if (difference !== 0) {
            return difference;
        }
    }
    return (right.fields.get('modified') ?? '').localeCompare(left.fields.get('modified') ?? '');
}

function isBaseName(ticket: BoardTicket): boolean {
    return path.basename(ticket.filePath) === `${ticket.fields.get('id')}.md`;
}

function isInItsFolder(directory: string, ticket: BoardTicket): boolean {
    const expected = path.resolve(directory, ticket.fields.get('status') === DONE ? DONE : '');
    return path.resolve(path.dirname(ticket.filePath)) === expected;
}
