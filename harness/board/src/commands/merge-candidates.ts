/**
 * `merge-candidates`: the Planner's advisory report. It groups the live `to-plan` and `todo` tickets
 * by their area labels and names the union `risk:*`/`test-gap` labels an umbrella would carry, so
 * triage does not hand-scan the queue. It reports only the machine-checkable subset — the Planner
 * still judges symbol overlap, package and "is this really one `m`" — and never writes.
 */
import { readBoard, type Ticket } from '../board/read.ts';
import { BoardError } from '../board/utility.ts';
import { compareOrder } from '../model/order.ts';
import { isUnsignedDependency, preconditionBody } from '../model/policy.ts';
import { parseReportArguments } from './report-flags.ts';
import type { Command, CommandContext } from '../command.ts';

const USAGE = `Usage:
  pnpm board merge-candidates [<dir>] [--json]

  List groups of sub-m to-plan or todo tickets that could be merged under the
  Planner's policy (.opencode/agents/planner.md § Merge compatible sub-m tickets
  to m). Advisory: prints, never writes.

  <dir>       Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)
  --json      Print machine-readable JSON instead of the default text
  -h, --help  Show this message`;

export const mergeCandidatesCommand: Command = {
    name: 'merge-candidates',
    summary: 'List sub-m to-plan or todo groups one umbrella could merge.',
    usage: USAGE,
    hasDirectoryPositional: true,
    takesValue: [],
    run: runMergeCandidates,
};

// A merge candidate is sub-`m` and groups by the area labels it keeps; these are the label shapes
// the report reads or drops.
const MERGE_SIZES = new Set(['size:xs', 'size:s']);
const MERGE_AREA_EXCLUDED = new Set(['test-gap', 'superseded']);

interface MergeMember {
    readonly id: string | undefined;
    readonly title: string | undefined;
    readonly size: string | undefined;
}

interface MergeGroup {
    readonly members: MergeMember[];
    readonly labels: string[];
    readonly position: string | null;
}

function runMergeCandidates(context: CommandContext): number {
    let isJson: boolean;
    try {
        ({ json: isJson } = parseReportArguments('merge-candidates', context.argv, {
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

    printMergeCandidates(mergeCandidates(tickets), isJson, context);
    return 0;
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
 * The live `to-plan` and `todo` columns, grouped by the sorted set of each member's area labels —
 * every label except `size:*`, `risk:*`, `test-gap` and `superseded`, with an empty set as its own
 * group. A ticket another ticket's `## Preconditions` names is dropped, because merging it would
 * strand the work that waits on it, and so is an unsigned `dep-review` ticket, because the Planner
 * may not merge it. Only groups of two or more are reported; the union of the
 * members' `risk:*`/`test-gap` labels is the set an umbrella would carry.
 */
function mergeCandidates(tickets: readonly Ticket[]): MergeGroup[] {
    const referenced = preconditionReferencedIds(tickets);
    const byArea = new Map<string, Ticket[]>();
    for (const ticket of tickets) {
        if (!isMergeCandidate(ticket) || referenced.has(ticket.id)) {
            continue;
        }
        const key = areaKey(ticket.labels);
        byArea.set(key, [...(byArea.get(key) ?? []), ticket]);
    }

    const groups: { key: string; ordered: Ticket[] }[] = [];
    for (const [key, members] of byArea) {
        if (members.length < 2) {
            continue;
        }
        groups.push({ key, ordered: members.toSorted(compareMergeMembers) });
    }
    groups.sort(
        (a, b) => compareMergeMembers(a.ordered[0], b.ordered[0]) || compareStrings(a.key, b.key)
    );

    return groups.map(({ ordered }) => ({
        members: ordered.map((member) => ({
            id: member.id,
            title: member.title,
            size: singleSize(member.labels),
        })),
        labels: unionMergeLabels(ordered),
        // oxlint-disable-next-line unicorn/no-null -- the JSON shape keeps `position` even with no order.
        position: ordered[0].order ?? null,
    }));
}

function isMergeCandidate(ticket: Ticket): boolean {
    return (
        typeof ticket.id === 'string' &&
        ticket.id !== '' &&
        (ticket.status === 'to-plan' || ticket.status === 'todo') &&
        ticket.folder !== 'done' &&
        ticket.folder !== 'archived' &&
        singleSize(ticket.labels) !== undefined &&
        !isUnsignedDependency(ticket.labels)
    );
}

/**
 * The member's one `size:*` label when it is sub-`m`, or `undefined` — a missing size, `size:m` or
 * larger, or a ticket carrying two sizes is not a candidate.
 */
function singleSize(labels: readonly string[]): string | undefined {
    const sizes = labels.filter((label) => label.startsWith('size:'));
    return sizes.length === 1 && MERGE_SIZES.has(sizes[0]) ? sizes[0] : undefined;
}

/**
 * The sorted set of the member's area labels, joined so two members with the same set share one group.
 * An empty set joins to `''` and is a group of its own.
 */
function areaKey(labels: readonly string[]): string {
    return [...new Set(labels.filter((label) => isAreaLabel(label)))]
        .toSorted(compareStrings)
        .join('\n');
}

function isAreaLabel(label: string): boolean {
    return (
        !label.startsWith('size:') && !label.startsWith('risk:') && !MERGE_AREA_EXCLUDED.has(label)
    );
}

/**
 * The union `risk:*` and `test-gap` labels the umbrella would carry, deduplicated and sorted.
 */
function unionMergeLabels(members: readonly Ticket[]): string[] {
    const union = new Set<string>();
    for (const member of members) {
        for (const label of member.labels) {
            if (label === 'test-gap' || label.startsWith('risk:')) {
                union.add(label);
            }
        }
    }
    return [...union].toSorted(compareStrings);
}

function compareMergeMembers(a: Ticket, b: Ticket): number {
    return compareOrder(a.order, b.order) || compareStrings(a.id ?? '', b.id ?? '');
}

/**
 * The ids another ticket's `## Preconditions` section names. Mirrors the writer's merge guard
 * (`assertMembersUnblocked`): only the section counts, fenced lines are examples, and the match is a
 * lowercased word token so an id in prose or a `## Result` is history.
 */
function preconditionReferencedIds(tickets: readonly Ticket[]): ReadonlySet<string | undefined> {
    const referenced = new Set<string | undefined>();
    for (const ticket of tickets) {
        const section = preconditionBody(ticket.body);
        if (section === '') {
            continue;
        }
        const words = new Set(section.toLowerCase().split(/[^a-z0-9-]+/u));
        for (const other of tickets) {
            if (other === ticket || typeof other.id !== 'string') {
                continue;
            }
            if (words.has(other.id)) {
                referenced.add(other.id);
            }
        }
    }
    return referenced;
}

function printMergeCandidates(
    groups: readonly MergeGroup[],
    isJson: boolean,
    context: CommandContext
): void {
    if (isJson) {
        context.out(JSON.stringify(groups, undefined, 2));
        return;
    }
    if (groups.length === 0) {
        context.out(
            'No merge candidate group: no two compatible to-plan or todo tickets share an area.'
        );
        return;
    }
    context.out(`${groups.length} merge candidate group(s):`);
    for (const [index, group] of groups.entries()) {
        const labels = group.labels.length === 0 ? '(none)' : group.labels.join(', ');
        context.out('');
        context.out(`${index + 1}. position: ${group.position ?? '(none)'}  labels: ${labels}`);
        for (const member of group.members) {
            context.out(
                `   - ${member.id ?? '(none)'}  (${member.size ?? '?'})  ${member.title ?? '(none)'}`
            );
        }
    }
}

function compareStrings(a: string, b: string): number {
    if (a === b) {
        return 0;
    }
    return a < b ? -1 : 1;
}
