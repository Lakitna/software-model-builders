/**
 * `list`: the board's listing path. Prints the tickets matching `--stage` (default every stage) and
 * `--label` (any-of), sorted by column then `order`, so `list --stage todo --limit 1` is the next
 * ticket. `done` is a folder, not a bare status: `--stage done` reads `done/` alone, and
 * `--include-archive` adds `archived/` to the live board.
 */
import { STAGES } from '../board/constants.ts';
import { compareTickets, readBoard, type Ticket } from '../board/read.ts';
import type { Command, CommandContext } from '../command.ts';

const USAGE = `Usage:
  pnpm board list [<dir>] [--stage <stage>] [--label <label>] [--limit <n>] [--json]
                  [--include-archive]

  <dir>          Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)
  --stage <s>    Status to match: ${STAGES.join(' | ')}. Repeat for several.
                 Default: every stage. \`done\` matches the done/ folder, not a bare status
  --label <l>    Label to match. Repeat for several, any-of. Default: no label filter
  --limit <n>    Print at most n tickets, from the top of the column
  --include-archive  Also read archived/ history
  --json         Print machine-readable JSON instead of the default text
  -h, --help     Show this message`;

interface ListOptions {
    readonly stages: string[];
    readonly labels: string[];
    readonly limit: number;
    readonly isJson: boolean;
    readonly includeArchive: boolean;
}

export const listCommand: Command = {
    name: 'list',
    summary: 'List tickets matching a stage or label (default every stage).',
    usage: USAGE,
    hasDirectoryPositional: true,
    takesValue: ['--stage', '--label', '--limit'],
    run: runList,
};

function runList(context: CommandContext): number {
    let options: ListOptions;
    try {
        options = parseListArguments(context.argv);
    } catch (error) {
        context.err(`${errorMessage(error)}\n\n${USAGE}`);
        return 1;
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

    const isAnyStage = options.stages.length === 0;
    const listed = options.includeArchive
        ? tickets
        : tickets.filter((ticket) => ticket.folder !== 'archived');
    const matches = listed
        .filter((ticket) => isStageMatch(ticket, options.stages, isAnyStage))
        .filter((ticket) => isLabelMatch(ticket, options.labels))
        .toSorted(compareTickets);
    const shown = matches.slice(0, options.limit);

    if (options.isJson) {
        printJson(
            shown.map((ticket) => withoutBody(ticket)),
            context.out
        );
        return 0;
    }

    const filter = describeFilter(
        options.stages,
        options.labels,
        isAnyStage,
        options.includeArchive
    );
    if (shown.length === 0) {
        context.out(`No ticket matches ${filter}.`);
        return 0;
    }

    const count =
        shown.length === matches.length
            ? `${matches.length} ticket(s)`
            : `${shown.length} of ${matches.length} ticket(s)`;
    context.out(`${filter} - ${count}:`);
    for (const [index, ticket] of shown.entries()) {
        printTicket(ticket, index + 1, context.out);
    }
    return 0;
}

function parseListArguments(argv: readonly string[]): ListOptions {
    const options = {
        stages: [] as string[],
        labels: [] as string[],
        limit: Infinity,
        isJson: false,
        includeArchive: false,
    };

    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index];
        if (argument === '--json') {
            options.isJson = true;
            continue;
        }
        if (argument === '--include-archive') {
            options.includeArchive = true;
            continue;
        }
        if (argument === '--stage') {
            options.stages.push(takeValue(argv, index + 1, argument).toLowerCase());
            index += 1;
            continue;
        }
        if (argument === '--label') {
            options.labels.push(takeValue(argv, index + 1, argument).toLowerCase());
            index += 1;
            continue;
        }
        if (argument === '--limit') {
            options.limit = parseLimit(takeValue(argv, index + 1, argument));
            index += 1;
            continue;
        }
        throw new Error(
            argument.startsWith('-')
                ? `Unknown option "${argument}".`
                : `Unexpected argument "${argument}".`
        );
    }

    for (const stage of options.stages) {
        if (!(STAGES as readonly string[]).includes(stage)) {
            throw new Error(`Unknown stage "${stage}". Use ${STAGES.join(', ')}.`);
        }
    }

    return options;
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

function takeValue(argv: readonly string[], index: number, option: string): string {
    const value = argv.at(index);
    if (value === undefined || value === '') {
        throw new Error(`${option} needs a value.`);
    }
    return value;
}

function parseLimit(value: string): number {
    const limit = Number(value);
    if (!Number.isSafeInteger(limit) || limit < 1) {
        throw new Error(`--limit needs a positive integer, got "${value}".`);
    }
    return limit;
}

/**
 * Any-of: a ticket matches when it carries at least one of the requested labels.
 */
function isLabelMatch(ticket: Ticket, wanted: readonly string[]): boolean {
    return (
        wanted.length === 0 || ticket.labels.some((label) => wanted.includes(label.toLowerCase()))
    );
}

/**
 * `done` is a folder, not a bare status. A root-level file that merely carries `status: "done"` is
 * not in the done column; `--include-archive` is what admits `archived/`.
 */
function isStageMatch(ticket: Ticket, stages: readonly string[], isAnyStage: boolean): boolean {
    return (
        isAnyStage ||
        stages.some(
            (stage) =>
                stage === ticket.status && (stage !== 'done' || isDoneColumnFolder(ticket.folder))
        )
    );
}

function isDoneColumnFolder(folder: string): boolean {
    return folder === 'done' || folder === 'archived';
}

function describeFilter(
    stages: readonly string[],
    labels: readonly string[],
    isAnyStage: boolean,
    isIncludeArchive: boolean
): string {
    const stage = isAnyStage
        ? `any stage (${isIncludeArchive ? 'with archive' : 'live board'})`
        : stages.join(' or ');
    return labels.length === 0 ? stage : `${stage} + ${describeLabels(labels)}`;
}

function describeLabels(labels: readonly string[]): string {
    const [first] = labels;
    return labels.length > 1 ? `(${labels.join(' or ')})` : first;
}

function printTicket(ticket: Ticket, index: number, out: (line: string) => void): void {
    const priority = ticket.priority === undefined ? '' : `priority: ${ticket.priority}, `;
    const labels = ticket.labels.length === 0 ? '(none)' : ticket.labels.join(', ');
    out(`${index}. ${ticket.id ?? ticket.path}  (${priority}order: ${ticket.order})`);
    out(`   title: ${ticket.title ?? '(none)'}`);
    out(`   labels: ${labels}`);
    out(`   path: ${ticket.path}`);
    out('');
}

/**
 * `body` and `folder` drive the listing only; neither is part of the JSON shape callers parse.
 */
function withoutBody(ticket: Ticket): Omit<Ticket, 'body' | 'folder'> {
    const { id, status, priority, labels, order, modified, title, path: ticketPath } = ticket;
    return { id, status, priority, labels, order, modified, title, path: ticketPath };
}

function printJson(value: unknown, out: (line: string) => void): void {
    out(JSON.stringify(value, undefined, 2));
}
