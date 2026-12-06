#!/usr/bin/env node
/**
Board writes for the kanban-markdown skill: the only writer of ticket frontmatter.

  node kanban-write.mjs move <id> <status> [--priority <p>] [--labels <a,b>] [--dir <dir>]
  node kanban-write.mjs new --title "<title>" [--status <s>] [--priority <p>] [--labels <a,b>]
  node kanban-write.mjs place <id> --top | --bottom | --before <id> | --after <id>
  node kanban-write.mjs merge <umbrella-id> <member-id>... [--dir <dir>]
  node kanban-write.mjs normalize [--apply] [--dir <dir>]

One writer means two hands cannot disagree about quoting, field order or a timestamp. `move` sets the
status, relocates the file between `{dir}/` and `{dir}/done/`, and stamps `completedAt` as the ticket
enters `done` (clearing it as the ticket leaves) without touching it on a relocation inside `done`; `new`
allocates the id, the column `order` and every timestamp; `place` is the only way to change queue
position, and it renumbers the column rather than computing a key between two neighbours, so a
placement can never collide or land between two keys that have no room left; `merge` places an
existing umbrella at the earliest member's position and retires every member with a `## Superseded`
close, all in one lock; `normalize` finds an id that has several files on disk and repairs it only
with `--apply`. No command touches a ticket body except the section `merge` appends to a member.

The rules these commands implement live in `SKILL.md`. No dependencies, Node 18+.
*/
import {
    existsSync,
    linkSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    renameSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import path from 'node:path';

import { closingRefusal, compareOrder, preconditionBody } from './board-rules.mjs';
import { hash } from 'node:crypto';

const FEATURES = '.devtool/features';
const DONE = 'done';
const STAGES = [
    'backlog',
    'questions',
    'to-analyze',
    'todo',
    'in-progress',
    'review',
    'owner-review',
    'done',
];
const PRIORITIES = ['critical', 'high', 'medium', 'low'];
const FIELDS = [
    'id',
    'status',
    'priority',
    'assignee',
    'dueDate',
    'created',
    'modified',
    'completedAt',
    'labels',
    'order',
];
// `epic` is the board's legacy nullable field, outside `FIELDS`; unset must stay bare null.
const UNSET = new Set(['assignee', 'dueDate', 'completedAt', 'epic']);
const VALUELESS = new Set(['apply', 'top', 'bottom']);
const ORDER_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const FRONTMATTER = /^---\r?\n(?<body>[\s\S]*?)\r?\n---\r?\n?/u;
const FIELD = /^(?<key>[A-Za-z][\w-]*):\s?(?<value>.*)$/u;
const BOARD_LOCK_WAIT_MS = 10_000;
const BOARD_LOCK_POLL_MS = 20;

const USAGE = `Usage:
  node kanban-write.mjs move <id> <status> [--priority <p>] [--labels <a,b>] [--dir <dir>]
  node kanban-write.mjs new --title "<title>" [--status <s>] [--priority <p>] [--labels <a,b>]
  node kanban-write.mjs place <id> --top | --bottom | --before <id> | --after <id>
  node kanban-write.mjs merge <umbrella-id> <member-id>... [--dir <dir>]
  node kanban-write.mjs normalize [--apply] [--dir <dir>]

  status    ${STAGES.join(' | ')}
  priority  ${PRIORITIES.join(' | ')}`;

main();

function main() {
    const [command, ...rest] = process.argv.slice(2);
    if (command === undefined || ['-h', '--help'].includes(command)) {
        console.log(USAGE);
        return;
    }

    const { flags, positional } = parseFlags(rest);
    const directory = path.resolve(flags.dir ?? process.env.KANBAN_FEATURES_DIR ?? FEATURES);

    switch (command) {
        case 'move': {
            moveTicket(directory, positional, flags);
            break;
        }
        case 'new': {
            createTicket(directory, flags);
            break;
        }
        case 'place': {
            placeTicket(directory, positional, flags);
            break;
        }
        case 'merge': {
            mergeTickets(directory, positional);
            break;
        }
        case 'normalize': {
            normalize(directory, flags.apply === true);
            break;
        }
        default: {
            fail(`Unknown command "${command}". Use move, new, place, merge or normalize.`);
        }
    }
}

/**
Splits `--name value` pairs from positionals; `--apply`, `--top` and `--bottom` take no value.
*/
function parseFlags(arguments_) {
    const flags = {};
    const positional = [];

    for (let index = 0; index < arguments_.length; index += 1) {
        const argument = arguments_[index];
        if (!argument.startsWith('--')) {
            positional.push(argument);
            continue;
        }
        const name = argument.slice(2);
        if (VALUELESS.has(name)) {
            flags[name] = true;
            continue;
        }
        const value = arguments_.at(index + 1);
        if (value === undefined) {
            fail(`--${name} needs a value.`);
        }
        flags[name] = value;
        index += 1;
    }

    return { flags, positional };
}

/**
The per-board write lock: `new` and `place` read the column and then write it, so two processes could
allocate the same `order` unless that read-then-write is serialised. The lock lives inside the board
directory, so two boards passed with `--dir` never contend, and it is not a `.md`, so `readAll()`
ignores it. Unlike the gate lock, a blocked writer waits for its holder (bounded) instead of
refusing: four reviewers file concurrently, and a refused `new` loses a filing.
*/
function boardLockPath(directory) {
    return path.join(directory, '.write.lock');
}

/**
Reads the lock's owner, or `undefined` when the file is absent, empty or not the shape this script
writes. Publication below writes the whole JSON before the lock name exists, so a readable lock is
never partial; an unreadable one is debris the caller may recover.
*/
function readBoardLock(lockPath) {
    try {
        const owner = JSON.parse(readFileSync(lockPath, 'utf8'));
        const isOwner =
            typeof owner === 'object' &&
            owner !== null &&
            Number.isSafeInteger(owner.pid) &&
            typeof owner.startedAt === 'string';
        if (isOwner) {
            return { pid: owner.pid, startedAt: owner.startedAt };
        }
    } catch {
        // Missing or unreadable: stale, so the caller may replace it.
    }
}

function processIsAlive(pid) {
    try {
        process.kill(pid, 0);
        return true;
    } catch {
        return false;
    }
}

/**
Try once to publish the lock, as the gate lock does: the JSON is written whole to a pid-unique
staging file, then `link` gives it the lock name in one step, failing `EEXIST` rather than replacing
another run's lock. A stale lock — dead pid, empty or unparseable — is quarantined with a rename only
the winner may complete.
*/
function acquireBoardLock(lockPath) {
    mkdirSync(path.dirname(lockPath), { recursive: true });
    const payload = `${JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() })}\n`;
    for (let attempt = 0; attempt < 3; attempt += 1) {
        const staged = `${lockPath}.new-${String(process.pid)}-${String(attempt)}`;
        try {
            writeFileSync(staged, payload);
            try {
                linkSync(staged, lockPath);
                return { acquired: true };
            } catch (error) {
                if (error.code !== 'EEXIST') {
                    throw error;
                }
            }
        } finally {
            rmSync(staged, { force: true });
        }

        const owner = readBoardLock(lockPath);
        if (owner !== undefined && processIsAlive(owner.pid)) {
            return { acquired: false, owner };
        }
        // Stale (dead pid, empty or corrupt): only the process that wins this atomic rename clears it.
        const quarantine = `${lockPath}.stale-${String(process.pid)}-${String(attempt)}`;
        try {
            renameSync(lockPath, quarantine);
            rmSync(quarantine, { force: true });
        } catch (error) {
            if (error.code !== 'ENOENT') {
                throw error;
            }
        }
    }
    return { acquired: false, owner: readBoardLock(lockPath) };
}

/**
Drop the lock only when this process owns it: a writer must never delete a lock another process took
after the stale one it was looking at.
*/
function releaseBoardLock(lockPath, pid = process.pid) {
    const owner = readBoardLock(lockPath);
    if (owner?.pid === pid) {
        rmSync(lockPath, { force: true });
    }
}

function sleep(ms) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
Serialise an allocate-and-write region through the board lock. A blocked writer polls and names the
live holder once on stderr, then gives up after `BOARD_LOCK_WAIT_MS` naming it. The release is also
registered on `exit`, because `fail()` calls `process.exit(1)` and would otherwise skip the `finally`.
*/
function withBoardLock(directory, action) {
    const lockPath = boardLockPath(directory);
    const deadline = Date.now() + BOARD_LOCK_WAIT_MS;
    let hasAnnounced = false;
    for (;;) {
        const lock = acquireBoardLock(lockPath);
        if (lock.acquired) {
            break;
        }
        const { owner } = lock;
        if (owner !== undefined && !hasAnnounced) {
            console.error(`waiting for the board lock held by pid ${String(owner.pid)}`);
            hasAnnounced = true;
        }
        if (Date.now() >= deadline) {
            const held = owner ?? readBoardLock(lockPath);
            fail(
                held === undefined
                    ? `Timed out waiting for the board lock at ${relative(lockPath)}.`
                    : `Timed out waiting for the board lock held by pid ${String(held.pid)} (started ${held.startedAt}).`
            );
        }
        sleep(BOARD_LOCK_POLL_MS);
    }

    const release = () => releaseBoardLock(lockPath);
    process.once('exit', release);
    try {
        return action();
    } finally {
        process.removeListener('exit', release);
        release();
    }
}

function moveTicket(directory, positional, flags) {
    const [id, status] = positional;
    if (id === undefined || status === undefined) {
        fail('Usage: move <id> <status>');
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

    commit(directory, ticket);
}

function createTicket(directory, flags) {
    if (flags.title === undefined) {
        fail('Usage: new --title "<title>" [--status <s>] [--priority <p>] [--labels <a,b>]');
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
        // overwrites the first (`commit()`'s guard is a relocation guard, not a create guard).
        const clash = readAll(directory).find((candidate) => candidate.fields.get('id') === id);
        if (clash !== undefined) {
            fail(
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
            fail(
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
            ['order', nextOrder(directory, status)],
        ]);

        const ticket = {
            fields,
            body: `\n# ${flags.title}\n`,
            filePath: path.join(directory, status === DONE ? DONE : '', `${id}.md`),
        };
        assertReviewable(ticket, status);
        commit(directory, ticket);
    });
}

/**
Closing a ticket needs a section that records why: the Reviewer's verdict, or a wontfix reason. The
guard lives here because this is the only writer that can change a status; the rule itself is shared
with `kanban-query.mjs --audit`, which sees the moves this writer never made.
*/
function assertReviewable(ticket, status) {
    const refusal = closingRefusal({
        id: ticket.fields.get('id'),
        status,
        body: ticket.body,
    });
    if (refusal !== undefined) {
        fail(refusal);
    }
}

/**
The only way to change queue position: insert the ticket into its column and renumber that column, so
a placement can never collide, never runs out of room between two keys, and never has to interpret a
key the extension wrote.
*/
function placeTicket(directory, positional, flags) {
    const [id] = positional;
    if (id === undefined) {
        fail('Usage: place <id> --top | --bottom | --before <id> | --after <id>');
    }

    withBoardLock(directory, () => {
        // Read the ticket under the lock: a `place` that waited must not write a pre-wait snapshot
        // back over a `move` that changed the same ticket's status while it held the lock.
        const ticket = find(directory, id);
        const column = readAll(directory)
            .filter((other) => other.fields.get('status') === ticket.fields.get('status'))
            .toSorted(byOrder);
        const others = column.filter((other) => other.filePath !== ticket.filePath);
        const anchor = flags.before ?? flags.after;
        const index = insertionIndex(others, flags, anchor);
        const ordered = [...others.slice(0, index), ticket, ...others.slice(index)];
        renumberColumn(ordered);
        console.log(
            `${ticket.fields.get('id')} placed at ${index + 1} of ${ordered.length} in ${ticket.fields.get(
                'status'
            )} (column renumbered)`
        );
    });
}

/**
Write the column in its new order, giving each ticket the key its position names. A ticket whose key
actually moved is the only one rewritten: a placement deep in a long column would otherwise bump
`modified` on every ticket and redraw the board for nothing.
*/
function renumberColumn(ordered) {
    for (const [position, each] of ordered.entries()) {
        const key = keyOf(position);
        if (each.fields.get('order') === key) {
            continue;
        }
        each.fields.set('order', key);
        each.fields.set('modified', now());
        writeFileSync(each.filePath, serialize(each), 'utf8');
    }
}

function insertionIndex(others, flags, anchor) {
    if (flags.top === true) {
        return 0;
    }
    if (flags.bottom === true) {
        return others.length;
    }
    if (anchor === undefined) {
        fail('place needs --top, --bottom, --before <id> or --after <id>.');
    }

    const index = others.findIndex((ticket) => ticket.fields.get('id') === anchor);
    if (index === -1) {
        fail(`No ticket "${anchor}" in that column.`);
    }
    return flags.before === undefined ? index + 1 : index;
}

function byOrder(left, right) {
    return compareOrder(left.fields.get('order'), right.fields.get('order'));
}

/**
Column positions as fixed-width keys: `a00`, `a01`, … so every renumber is total and collides never.
*/
function keyOf(position) {
    const low = position % ORDER_CHARS.length;
    const high = Math.floor(position / ORDER_CHARS.length);
    return `a${ORDER_CHARS[high]}${ORDER_CHARS[low]}`;
}

/**
The analyzer's merge, in one board lock: place the existing umbrella where the earliest member sat,
then retire every member with a `## Superseded` close. Every refusal happens before the first write,
so a refused merge leaves the board byte-for-byte as it was.
*/
function mergeTickets(directory, positional) {
    const [umbrellaId, ...memberIds] = positional;
    if (umbrellaId === undefined || memberIds.length < 2) {
        fail('Usage: merge <umbrella-id> <member-id> <member-id>... [--dir <dir>]');
    }

    withBoardLock(directory, () => {
        const umbrella = find(directory, umbrellaId);
        assertMergeUmbrella(umbrella);
        if (memberIds.includes(umbrellaId)) {
            fail(`Refusing: the umbrella "${umbrellaId}" cannot also be a member.`);
        }
        if (new Set(memberIds).size !== memberIds.length) {
            fail('Refusing: a member id is listed more than once.');
        }

        const members = memberIds.map((id) => find(directory, id));
        for (const member of members) {
            assertMergeMember(member);
        }
        assertMergeMembersNotTodoHead(directory, members);
        assertMembersUnblocked(directory, memberIds, members);
        assertMergeTargetsFree(directory, members);

        const [earliest] = [...members].toSorted(byOrder);
        const anchor = earliest.fields.get('order');
        const column = readAll(directory)
            .filter((other) => other.fields.get('status') === umbrella.fields.get('status'))
            .toSorted(byOrder);
        const others = column.filter((other) => other.filePath !== umbrella.filePath);
        const index = others.filter(
            (other) => compareOrder(other.fields.get('order'), anchor) < 0
        ).length;
        renumberColumn([...others.slice(0, index), umbrella, ...others.slice(index)]);
        console.log(
            `${umbrella.fields.get('id')} placed at ${index + 1} of ${others.length + 1} in ${umbrella.fields.get(
                'status'
            )} (column renumbered)`
        );

        const stamp = now();
        for (const member of members) {
            supersedeMember(directory, member, umbrellaId, stamp);
        }
    });
}

function assertMergeUmbrella(umbrella) {
    const id = umbrella.fields.get('id');
    if (umbrella.fields.get('status') !== 'todo') {
        fail(
            `Refusing: umbrella "${id}" is ${umbrella.fields.get('status')}, not todo; only a todo ticket merges a group.`
        );
    }
    const sizes = splitLabels(umbrella.fields.get('labels') ?? '').filter((label) =>
        label.startsWith('size:')
    );
    if (sizes.length !== 1 || sizes[0] !== 'size:m') {
        fail(`Refusing: umbrella "${id}" must carry exactly one size:* label equal to size:m.`);
    }
}

function assertMergeMember(member) {
    const id = member.fields.get('id');
    const status = member.fields.get('status');
    if (status !== 'to-analyze' && status !== 'todo') {
        fail(`Refusing: member "${id}" is ${status}, not to-analyze or todo.`);
    }
    const sizes = splitLabels(member.fields.get('labels') ?? '').filter((label) =>
        label.startsWith('size:')
    );
    if (sizes.length !== 1 || !['size:xs', 'size:s'].includes(sizes[0])) {
        fail(`Refusing: member "${id}" must carry exactly one size:* label, size:xs or size:s.`);
    }
}

/**
The head of `todo` is the Developer's next pick, so retiring it mid-flight would pull work out from
under the next dispatch. A `to-analyze` member is never the head; a `todo` member whose `order` ties
the column's lowest is refused before the first write. The head is read the way `--stage todo
--limit 1` reads it: the shared `compareOrder` rule over the live column, so an archived `todo` row
or a numeric/fixed-width key cannot move it.
*/
function assertMergeMembersNotTodoHead(directory, members) {
    const todoOrders = readAll(directory)
        .filter((other) => other.fields.get('status') === 'todo' && folderOf(other) !== 'archived')
        .map((other) => other.fields.get('order'))
        .toSorted(compareOrder);
    if (todoOrders.length === 0) {
        return;
    }
    const [headOrder] = todoOrders;
    for (const member of members) {
        if (member.fields.get('status') !== 'todo') {
            continue;
        }
        if (compareOrder(member.fields.get('order'), headOrder) === 0) {
            fail(
                `Refusing: member "${member.fields.get(
                    'id'
                )}" is the head of todo (order ${headOrder ?? '(none)'}); the Developer picks it next.`
            );
        }
    }
}

/**
The folder a ticket's file sits in; `readAll()` walks `archived/` too, and the live columns exclude
it exactly as the query's listing does.
*/
function folderOf(ticket) {
    return path.basename(path.dirname(ticket.filePath));
}

/**
A member is relocated to the canonical `done/<id>.md`, so a foreign file already there makes the commit
fail after the umbrella has been renumbered. `readAll()` hides a stray (no frontmatter) or a duplicate
the `find()` resolved elsewhere, so check the path itself, before the first write, as `createTicket`
does for its create target. A member already at its own canonical file (a crash between `commit()`'s
write and rename) is written in place, exactly as `commit()` treats it — `isSameFile` skips the guard.
A stray is invisible to `normalize`, so the message names removing or renaming the file rather than a
command that would report the board clean and change nothing.
*/
function assertMergeTargetsFree(directory, members) {
    for (const member of members) {
        const target = path.join(directory, DONE, `${member.fields.get('id')}.md`);
        const isSameFile = path.resolve(target) === path.resolve(member.filePath);
        if (!isSameFile && existsSync(target)) {
            fail(
                `Refusing: ${relative(target)} already exists and is not this member's own file. Remove or rename the stray file, then re-run the merge.`
            );
        }
    }
}

/**
A member another ticket's `## Preconditions` names may block that ticket, so merging it would strand
the blocked work. Only the section is matched: a member named in a `## Result` or prose is history,
not a dependency.
*/
function assertMembersUnblocked(directory, memberIds, members) {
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
                fail(
                    `Refusing: member "${id}" is named in the Preconditions of "${other.fields.get('id')}".`
                );
            }
        }
    }
}

function supersedeMember(directory, member, umbrellaId, stamp) {
    const labels = splitLabels(member.fields.get('labels') ?? '');
    if (!labels.includes('superseded')) {
        labels.push('superseded');
    }
    member.fields.set('labels', labels.join(','));
    member.fields.set('status', DONE);
    member.fields.set('modified', stamp);
    member.fields.set('completedAt', stamp);
    member.body = `${member.body}\n## Superseded — ${stamp}\n\nMerged into \`${umbrellaId}\`.\n`;
    commit(directory, member);
}

function normalize(directory, isApply) {
    const groups = new Map();
    for (const ticket of readAll(directory)) {
        const id = ticket.fields.get('id');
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
        console.log(`Clean: ${groups.size} id(s), one file each.`);
        return;
    }

    for (const plan of plans) {
        const removed = plan.others.map((ticket) => relative(ticket.filePath)).join(', ');
        console.log(`${plan.id}: keep ${relative(plan.keeper.filePath)}, remove ${removed}`);
    }

    if (!isApply) {
        console.log(`\n${plans.length} duplicate id(s). Re-run with --apply to repair.`);
        return;
    }

    for (const plan of plans) {
        for (const ticket of plan.others) {
            rmSync(ticket.filePath);
        }
    }
    console.log(`\nRepaired ${plans.length} duplicate id(s).`);
}

/**
The file whose directory matches its own `status` wins (a `done` ticket belongs in `done/`); then the
canonical `<id>.md` name over a `<id>-1.md` sibling; then the later `modified`.
*/
function compareCandidates(directory, left, right) {
    const checks = [(ticket) => isInItsFolder(directory, ticket), (ticket) => isBaseName(ticket)];
    for (const check of checks) {
        const difference = Number(check(right)) - Number(check(left));
        if (difference !== 0) {
            return difference;
        }
    }
    return (right.fields.get('modified') ?? '').localeCompare(left.fields.get('modified') ?? '');
}

function isBaseName(ticket) {
    return path.basename(ticket.filePath) === `${ticket.fields.get('id')}.md`;
}

function isInItsFolder(directory, ticket) {
    const expected = path.resolve(directory, ticket.fields.get('status') === DONE ? DONE : '');
    return path.resolve(path.dirname(ticket.filePath)) === expected;
}

function commit(directory, ticket) {
    const target = path.join(
        directory,
        ticket.fields.get('status') === DONE ? DONE : '',
        `${ticket.fields.get('id')}.md`
    );
    const isSameFile = path.resolve(target) === path.resolve(ticket.filePath);
    if (!isSameFile && existsSync(target)) {
        fail(`Refusing: ${relative(target)} exists. Run \`normalize\`.`);
    }

    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(ticket.filePath, serialize(ticket), 'utf8');
    if (!isSameFile) {
        renameSync(ticket.filePath, target);
    }
    console.log(
        `${ticket.fields.get('id')} -> ${ticket.fields.get('status')} (${relative(target)})`
    );
}

/**
`readTicket()` returns `undefined` for a `.md` with no frontmatter block, so a stray file under the
features tree is skipped rather than aborting every write. `kanban-query.mjs`'s `loadTicket` already
skips it, so the writer agrees with the reader; `createTicket`'s canonical-path check still refuses a
title whose file that stray occupies. A file with frontmatter but no `id` field is skipped too.
*/
function readAll(directory) {
    return existsSync(directory)
        ? readdirSync(directory, { withFileTypes: true, recursive: true })
              .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
              .map((entry) => readTicket(path.join(entry.parentPath ?? entry.path, entry.name)))
              .filter((ticket) => ticket !== undefined && ticket.fields.has('id'))
        : [];
}

function find(directory, id) {
    const ticket = readAll(directory).find((candidate) => candidate.fields.get('id') === id);
    if (ticket === undefined) {
        fail(`No ticket with id "${id}" under ${relative(directory)}.`);
    }
    return ticket;
}

function readTicket(filePath) {
    const text = readFileSync(filePath, 'utf8');
    const match = FRONTMATTER.exec(text);
    if (match === null) {
        // No frontmatter is not a ticket, not a fatal board state: the reader skips it, so `readAll`
        // does too and one stray note cannot block every `new`, `move`, `place` and `normalize`.
        return;
    }

    const fields = new Map();
    for (const line of match.groups.body.split(/\r?\n/u)) {
        const field = FIELD.exec(line);
        if (field === null) {
            continue;
        }
        const { key } = field.groups;
        const raw = field.groups.value.trim();
        // A present-but-empty `order` (bare `:`, `null` or `~`) is no key at all, exactly as the
        // query reads it: `compareOrder` sorts a missing key last. A quoted `order: ""` stays a string.
        if (key === 'order' && ['', 'null', '~'].includes(raw)) {
            continue;
        }
        const value = unquote(raw);
        // Bare `null` and "null" both mean unset, so a re-read ticket serialises back to bare `null`.
        fields.set(key, value === 'null' && UNSET.has(key) ? '' : value);
    }

    return {
        fields,
        body: text.slice(match[0].length),
        filePath,
    };
}

/**
Canonical order, double quotes and bare nulls: what the extension parses.
*/
function serialize(ticket) {
    const extra = ticket.fields
        .keys()
        .filter((field) => !FIELDS.includes(field))
        .toArray();
    const keys = [...FIELDS.filter((field) => ticket.fields.has(field)), ...extra];
    const lines = keys.map((field) => `${field}: ${format(field, ticket.fields.get(field))}`);
    return `---\n${lines.join('\n')}\n---\n${ticket.body}`;
}

function format(field, value = '') {
    if (field === 'labels') {
        const labels = splitLabels(value);
        return `[${labels.map((label) => JSON.stringify(label)).join(', ')}]`;
    }
    return value === '' && UNSET.has(field) ? 'null' : JSON.stringify(value);
}

function unquote(value) {
    const [quote] = value;
    return (quote === '"' || quote === "'") && value.endsWith(quote) ? value.slice(1, -1) : value;
}

function splitLabels(value = '') {
    return value
        .replaceAll(/^\[|\]$/gu, '')
        .split(',')
        .map((label) => unquote(label.trim()))
        .filter((label) => label.length > 0);
}

/**
The key that sorts after every key already in the column, by the skill's append rule.
*/
function nextOrder(directory, status) {
    const keys = readAll(directory)
        .filter((ticket) => ticket.fields.get('status') === status)
        .map((ticket) => ticket.fields.get('order') ?? '')
        .filter((key) => key.length > 0)
        .toSorted(compareOrder);
    const last = keys.at(-1);
    if (last === undefined) {
        return 'a0';
    }

    const next = ORDER_CHARS.indexOf(last.at(-1)) + 1;
    // Past the end of the alphabet, append a mid character: it sorts after the key and can never wrap
    // back below it, which incrementing would do.
    return next < ORDER_CHARS.length ? `${last.slice(0, -1)}${ORDER_CHARS[next]}` : `${last}V`;
}

function slug(title) {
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

function now() {
    return new Date().toISOString();
}

function relative(filePath) {
    return path.relative(process.cwd(), filePath).split(path.sep).join('/');
}

function assertOneOf(value, allowed, what) {
    if (!allowed.includes(value)) {
        fail(`Unknown ${what} "${value}". Use ${allowed.join(', ')}.`);
    }
}

function fail(message) {
    console.error(`error: ${message}`);
    process.exit(1);
}
