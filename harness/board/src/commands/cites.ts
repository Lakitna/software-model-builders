/**
 * `cites`: the Code Reviewer's downstream index. For every ticket whose body names one of the given
 * file fragments or symbols, print the ticket and the needles it matched. A needle is a
 * case-insensitive substring over the body, so a symbol finds a ticket whose `file:line` has shifted.
 * It follows the listing's archive rule — `done/` is included and `archived/` is skipped unless
 * `--include-archive` is passed — and never writes.
 */
import { compareTickets, readBoard, type Ticket } from '../board/read.ts';
import { BoardError } from '../board/utility.ts';
import { parseReportArguments } from './report-flags.ts';
import type { Command, CommandContext } from '../command.ts';

const USAGE = `Usage:
  pnpm board cites <needle> [<needle>...] [--dir <dir>] [--include-archive] [--json]

  List tickets whose body names a file fragment or symbol. Repeat the needle
  for several, any-of. Case-insensitive; done/ included, archived/ only with
  --include-archive.

  <needle>           A file fragment or symbol the body must contain
  --dir              Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)
  --include-archive  Also read archived/ history
  --json             Print machine-readable JSON instead of the default text
  -h, --help         Show this message`;

export const citesCommand: Command = {
    name: 'cites',
    summary: 'List tickets whose body names a file fragment or symbol.',
    usage: USAGE,
    hasDirectoryPositional: false,
    takesValue: [],
    run: runCites,
};

interface CitedTicket {
    readonly ticket: Ticket;
    readonly matches: string[];
}

function runCites(context: CommandContext): number {
    let options;
    try {
        options = parseReportArguments('cites', context.argv, {
            allowed: ['--include-archive', '--json'],
            usage: USAGE,
            allowPositional: true,
        });
    } catch (error) {
        return refuse(context, error);
    }

    const needles = options.positional;
    if (needles.length === 0) {
        context.err(`cites needs at least one needle.\n\n${USAGE}`);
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

    const considered = options.includeArchive
        ? tickets
        : tickets.filter((ticket) => ticket.folder !== 'archived');
    printCites(citedTickets(considered, needles), needles, options.json, context);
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
 * The tickets whose body names at least one needle, each with the needles it matched. The caller has
 * already dropped `archived/` unless asked for it; the result keeps the board's column order.
 */
function citedTickets(tickets: readonly Ticket[], needles: readonly string[]): CitedTicket[] {
    const lowered = needles.map((needle) => needle.toLowerCase());
    const results: CitedTicket[] = [];
    for (const ticket of tickets) {
        const body = ticket.body.toLowerCase();
        const matches = needles.filter((_, index) => body.includes(lowered[index]));
        if (matches.length > 0) {
            results.push({ ticket, matches });
        }
    }
    return results.toSorted((a, b) => compareTickets(a.ticket, b.ticket));
}

/**
 * One line per matching ticket with its id, status, title and the needles it matched. A needle that
 * found nothing prints `No ticket cites <needle>.` and does not change the exit code; `--json` emits
 * the array of `{ id, status, title, matches }`.
 */
function printCites(
    results: readonly CitedTicket[],
    needles: readonly string[],
    isJson: boolean,
    context: CommandContext
): void {
    if (isJson) {
        context.out(
            JSON.stringify(
                results.map(({ ticket, matches }) => ({
                    id: ticket.id,
                    status: ticket.status,
                    title: ticket.title,
                    matches,
                })),
                undefined,
                2
            )
        );
        return;
    }

    const found = new Set(results.flatMap((result) => result.matches));
    for (const needle of needles) {
        if (!found.has(needle)) {
            context.out(`No ticket cites ${needle}.`);
        }
    }

    for (const { ticket, matches } of results) {
        context.out(
            `${ticket.id ?? ticket.path}  (${ticket.status ?? '(none)'})  ${ticket.title ?? '(none)'}  cites: ${matches.join(', ')}`
        );
    }
}
