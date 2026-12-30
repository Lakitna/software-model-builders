/**
 * `merge`: the Planner's group merge, in one board lock. Place the existing umbrella where the
 * earliest member sat, then retire every member with a `## Superseded` close. Every refusal happens
 * before the first write, so a refused merge leaves the board byte-for-byte as it was.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';

import type { Command, CommandContext } from '../../command.ts';
import { DONE } from '../../board/constants.ts';
import { withBoardLock } from '../../board/lock.ts';
import { commit, find, parseFlags, readAll } from '../../board/write.ts';
import { BoardError, now, relative } from '../../board/utility.ts';
import { formatLabels, splitLabels, type BoardTicket } from '../../model/frontmatter.ts';
import { compareOrder, compareTicketOrder, renumberColumn } from '../../model/order.ts';
import { isUnsignedDependency, preconditionBody } from '../../model/policy.ts';

const USAGE = `Usage:
  pnpm board merge <umbrella-id> <member-id> <member-id>... [--dir <dir>]

  <umbrella-id>  An existing todo ticket carrying exactly one size:m label
  <member-id>    A to-plan or todo ticket carrying exactly one size:xs or size:s label
  --dir          Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)`;

export const mergeCommand: Command = {
    name: 'merge',
    summary: 'Merge a group into an existing umbrella, retiring every member.',
    usage: USAGE,
    takesValue: [],
    run: runMerge,
};

function runMerge(context: CommandContext): number {
    try {
        const { positional } = parseFlags(context.argv);
        mergeTickets(context.featuresDirectory, positional, context.out);
        return 0;
    } catch (error) {
        if (error instanceof BoardError) {
            context.err(`error: ${error.message}`);
            return 1;
        }
        throw error;
    }
}

function mergeTickets(
    directory: string,
    positional: readonly string[],
    out: (line: string) => void
): void {
    const umbrellaId = positional.at(0);
    const memberIds = positional.slice(1);
    if (umbrellaId === undefined || memberIds.length < 2) {
        throw new BoardError('Usage: merge <umbrella-id> <member-id> <member-id>... [--dir <dir>]');
    }

    withBoardLock(directory, () => {
        const umbrella = find(directory, umbrellaId);
        assertMergeUmbrella(umbrella);
        if (memberIds.includes(umbrellaId)) {
            throw new BoardError(`Refusing: the umbrella "${umbrellaId}" cannot also be a member.`);
        }
        if (new Set(memberIds).size !== memberIds.length) {
            throw new BoardError('Refusing: a member id is listed more than once.');
        }

        const members = memberIds.map((id) => find(directory, id));
        for (const member of members) {
            assertMergeMember(member);
        }
        assertMembersUnblocked(directory, memberIds, members);
        assertMergeTargetsFree(directory, members);

        const [earliest] = [...members].toSorted(compareTicketOrder);
        const anchor = earliest.fields.get('order');
        const column = readAll(directory)
            .filter((other) => other.fields.get('status') === umbrella.fields.get('status'))
            .toSorted(compareTicketOrder);
        const others = column.filter((other) => other.filePath !== umbrella.filePath);
        const index = others.filter(
            (other) => compareOrder(other.fields.get('order'), anchor) < 0
        ).length;
        renumberColumn([...others.slice(0, index), umbrella, ...others.slice(index)], now);
        out(
            `${umbrella.fields.get('id')} placed at ${index + 1} of ${others.length + 1} in ${umbrella.fields.get(
                'status'
            )} (column renumbered)`
        );

        const stamp = now();
        for (const member of members) {
            supersedeMember(directory, member, umbrellaId, stamp, out);
        }
    });
}

function assertMergeUmbrella(umbrella: BoardTicket): void {
    const id = umbrella.fields.get('id');
    if (umbrella.fields.get('status') !== 'todo') {
        throw new BoardError(
            `Refusing: umbrella "${id}" is ${umbrella.fields.get('status')}, not todo; only a todo ticket merges a group.`
        );
    }
    const sizes = splitLabels(umbrella.fields.get('labels') ?? '').filter((label) =>
        label.startsWith('size:')
    );
    if (sizes.length !== 1 || sizes[0] !== 'size:m') {
        throw new BoardError(
            `Refusing: umbrella "${id}" must carry exactly one size:* label equal to size:m.`
        );
    }
    if (isUnsignedDependency(splitLabels(umbrella.fields.get('labels') ?? ''))) {
        throw new BoardError(
            `Refusing: umbrella "${id}" is missing dep-signoff; a dep-review ticket needs the dependency-auditor's sign-off before it can merge. Hand it back to to-analyze for the sign-off.`
        );
    }
}

function assertMergeMember(member: BoardTicket): void {
    const id = member.fields.get('id');
    const status = member.fields.get('status');
    if (status !== 'to-plan' && status !== 'todo') {
        throw new BoardError(`Refusing: member "${id}" is ${status}, not to-plan or todo.`);
    }
    const sizes = splitLabels(member.fields.get('labels') ?? '').filter((label) =>
        label.startsWith('size:')
    );
    if (sizes.length !== 1 || !['size:xs', 'size:s'].includes(sizes[0])) {
        throw new BoardError(
            `Refusing: member "${id}" must carry exactly one size:* label, size:xs or size:s.`
        );
    }
    if (isUnsignedDependency(splitLabels(member.fields.get('labels') ?? ''))) {
        throw new BoardError(
            `Refusing: member "${id}" is missing dep-signoff; a dep-review ticket needs the dependency-auditor's sign-off before it can merge. Hand it back to to-analyze for the sign-off.`
        );
    }
}

/**
 * A member is relocated to the canonical `done/<id>.md`, so a foreign file already there makes the
 * commit fail after the umbrella has been renumbered. The read path hides a stray (no frontmatter)
 * or a duplicate the `find()` resolved elsewhere, so check the path itself, before the first write.
 * A member already at its own canonical file is written in place, exactly as `commit()` treats it.
 */
function assertMergeTargetsFree(directory: string, members: readonly BoardTicket[]): void {
    for (const member of members) {
        const target = path.join(directory, DONE, `${member.fields.get('id')}.md`);
        const isSameFile = path.resolve(target) === path.resolve(member.filePath);
        if (!isSameFile && existsSync(target)) {
            throw new BoardError(
                `Refusing: ${relative(target)} already exists and is not this member's own file. Remove or rename the stray file, then re-run the merge.`
            );
        }
    }
}

/**
 * A member another ticket's `## Preconditions` names may block that ticket, so merging it would
 * strand the blocked work. Only the section is matched: a member named in a `## Result` or prose is
 * history, not a dependency.
 */
function assertMembersUnblocked(
    directory: string,
    memberIds: readonly string[],
    members: readonly BoardTicket[]
): void {
    const memberFiles = new Set(members.map((member) => member.filePath));
    for (const other of readAll(directory)) {
        if (memberFiles.has(other.filePath)) {
            continue;
        }
        const section = preconditionBody(other.body);
        if (section === '') {
            continue;
        }
        const words = new Set(section.toLowerCase().split(/[^a-z0-9-]+/u));
        for (const id of memberIds) {
            if (words.has(id)) {
                throw new BoardError(
                    `Refusing: member "${id}" is named in the Preconditions of "${other.fields.get('id')}".`
                );
            }
        }
    }
}

function supersedeMember(
    directory: string,
    member: BoardTicket,
    umbrellaId: string,
    stamp: string,
    out: (line: string) => void
): void {
    const labels = splitLabels(member.fields.get('labels') ?? '');
    if (!labels.includes('superseded')) {
        labels.push('superseded');
    }
    member.fields.set('labels', formatLabels(labels));
    member.fields.set('status', DONE);
    member.fields.set('modified', stamp);
    member.fields.set('completedAt', stamp);
    commit(
        directory,
        Object.assign(structuredClone(member), {
            body: `${member.body}\n## Superseded — ${stamp}\n\nMerged into \`${umbrellaId}\`.\n`,
        }),
        out
    );
}
