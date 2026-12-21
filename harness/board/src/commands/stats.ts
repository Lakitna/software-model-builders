/**
 * `stats`: the read-only process report over `done/` and `tmp/gate/`. A `done/` ticket is delivered
 * unless it is a superseded merge member; the member is counted in the merge totals instead. Size is
 * the one `size:*` label, duration is the sum of every `*.exit.json` in the ticket's gate directory,
 * reviews are the `## Dev lead review` headings in the body, and flakes are the ledger's data rows.
 * No file is written.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { readBoard, type Ticket } from '../board/read.ts';
import { BoardError, isRecord } from '../board/utility.ts';
import { bodyHasHeading, stripFencedBlocks } from '../model/policy.ts';
import { parseReportArguments } from './report-flags.ts';
import type { Command, CommandContext } from '../command.ts';

const USAGE = `Usage:
  pnpm board stats [<dir>] [--json]

  Report process stats over done/ and tmp/gate/: tickets per size with mean
  gate duration, review-round histogram, merge count and yield, and flake rows.
  Advisory; prints, never writes.

  <dir>       Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)
  --json      Print machine-readable JSON instead of the default text
  -h, --help  Show this message`;

export const statsCommand: Command = {
    name: 'stats',
    summary: 'Report process stats over done/ and tmp/gate/.',
    usage: USAGE,
    hasDirectoryPositional: true,
    takesValue: [],
    run: runStats,
};

// The stats read the gate records and the flake ledger beside the board at the working directory.
const GATE_DIRECTORY = path.join('tmp', 'gate');
const FLAKY_TEST_FILE = 'FLAKY_TEST.md';
const REVIEW_HEADING = /^## Dev lead review\b/gmu;
const MERGED_INTO = /Merged into `(?<umbrella>[^`]+)`/u;
const SIZE_PREFIX = 'size:';
const UNKNOWN_SIZE = '(no size)';

interface SizeBucket {
    size: string;
    tickets: number;
    samples: number;
    totalDurationMs: number;
    missingRecords: number;
}

interface SizeRow {
    readonly size: string;
    readonly tickets: number;
    readonly samples: number;
    readonly meanDurationMs: number | null;
    readonly missingRecords: number;
}

interface Stats {
    readonly delivered: number;
    readonly sizes: SizeRow[];
    readonly reviewRounds: { readonly rounds: number; readonly tickets: number }[];
    readonly merges: { readonly count: number; readonly retiredMembers: number };
    readonly flakes: { readonly found: boolean; readonly rows: number; readonly distinct: number };
}

function runStats(context: CommandContext): number {
    let isJson: boolean;
    try {
        ({ json: isJson } = parseReportArguments('stats', context.argv, {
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

    printStats(buildStats(tickets), isJson, context);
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

function buildStats(tickets: readonly Ticket[]): Stats {
    const closing = tickets.filter((ticket) => ticket.folder === 'done');
    const superseded = closing.filter((ticket) => isSuperseded(ticket));
    const delivered = closing.filter((ticket) => !isSuperseded(ticket));
    return {
        delivered: delivered.length,
        sizes: sizeStats(delivered),
        reviewRounds: reviewRoundStats(delivered),
        merges: mergeStats(superseded),
        flakes: flakeStats(),
    };
}

function isSuperseded(ticket: Ticket): boolean {
    return ticket.labels.includes('superseded') || bodyHasHeading(ticket.body, '## Superseded');
}

function sizeStats(delivered: readonly Ticket[]): SizeRow[] {
    const buckets = new Map<string, SizeBucket>();
    for (const ticket of delivered) {
        const size = ticketSize(ticket.labels);
        const bucket = buckets.get(size) ?? {
            size,
            tickets: 0,
            samples: 0,
            totalDurationMs: 0,
            missingRecords: 0,
        };
        bucket.tickets += 1;
        const durationMs = gateDurationMs(ticket.id);
        if (durationMs === undefined) {
            bucket.missingRecords += 1;
        } else {
            bucket.samples += 1;
            bucket.totalDurationMs += durationMs;
        }
        buckets.set(size, bucket);
    }
    return buckets
        .values()
        .map((bucket) => ({
            size: bucket.size,
            tickets: bucket.tickets,
            samples: bucket.samples,
            meanDurationMs:
                bucket.samples === 0
                    ? null // oxlint-disable-line unicorn/no-null -- the JSON shape keeps the key; a gap has no mean.
                    : Math.round(bucket.totalDurationMs / bucket.samples),
            missingRecords: bucket.missingRecords,
        }))
        .toArray()
        .toSorted((a, b) => compareStrings(a.size, b.size));
}

function ticketSize(labels: readonly string[]): string {
    return labels.find((label) => label.startsWith(SIZE_PREFIX)) ?? UNKNOWN_SIZE;
}

/**
 * The wall-clock of every gate record a ticket has: the gate directory is pruned over time, so a
 * missing or unreadable record is a gap (`undefined`), never a zero-duration sample.
 */
function gateDurationMs(id: string | undefined): number | undefined {
    if (typeof id !== 'string' || id === '') {
        return;
    }
    const directory = path.join(GATE_DIRECTORY, id);
    let entries;
    try {
        entries = readdirSync(directory, { withFileTypes: true });
    } catch {
        return;
    }
    let total = 0;
    let hasRecord = false;
    for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith('.exit.json')) {
            continue;
        }
        try {
            const record: unknown = JSON.parse(
                readFileSync(path.join(directory, entry.name), 'utf8')
            );
            if (isTimedRecord(record)) {
                total += record.durationMs;
                hasRecord = true;
            }
        } catch {
            // A malformed record is a record the report cannot read, not a zero sample.
        }
    }
    return hasRecord ? total : undefined;
}

function isTimedRecord(value: unknown): value is { readonly durationMs: number } {
    return isRecord(value) && Number.isFinite(value.durationMs);
}

function reviewRoundStats(
    delivered: readonly Ticket[]
): { readonly rounds: number; readonly tickets: number }[] {
    const counts = new Map<number, number>();
    for (const ticket of delivered) {
        const body = stripFencedBlocks(ticket.body);
        const matches = body.match(REVIEW_HEADING);
        const rounds = matches === null ? 0 : matches.length;
        counts.set(rounds, (counts.get(rounds) ?? 0) + 1);
    }
    return [...counts]
        .map(([rounds, tickets]) => ({ rounds, tickets }))
        .toSorted((a, b) => a.rounds - b.rounds);
}

/**
 * A merge is one umbrella plus the members it retired; the umbrella is named in each member's
 * `Merged into \`<id>\`` line. A `Merged into` line inside a fenced block is an example, not the real
 * close, so the fenced lines are dropped before matching. A member with no such line still counts as
 * retired, under one unnamed umbrella, rather than vanishing from the totals.
 */
function mergeStats(superseded: readonly Ticket[]): {
    readonly count: number;
    readonly retiredMembers: number;
} {
    const umbrellas = new Set<string>();
    for (const member of superseded) {
        const body = stripFencedBlocks(member.body);
        const match = MERGED_INTO.exec(body);
        const groups = match === null ? undefined : match.groups;
        const umbrella = groups === undefined ? undefined : groups.umbrella;
        umbrellas.add(umbrella ?? '(unnamed)');
    }
    return { count: umbrellas.size, retiredMembers: superseded.length };
}

function flakeStats(): {
    readonly found: boolean;
    readonly rows: number;
    readonly distinct: number;
} {
    let text: string;
    try {
        text = readFileSync(FLAKY_TEST_FILE, 'utf8');
    } catch {
        return { found: false, rows: 0, distinct: 0 };
    }
    const rows: string[][] = [];
    for (const line of text.split(/\r?\n/u)) {
        const cells = tableCells(line);
        if (cells !== undefined) {
            rows.push(cells);
        }
    }
    const distinct = new Set(rows.map(([test = '', engine = '']) => `${test}\n${engine}`)).size;
    return { found: true, rows: rows.length, distinct };
}

/**
 * The data cells of one markdown table row; a header, a separator or non-table prose is not a row.
 */
function tableCells(line: string): string[] | undefined {
    if (!line.trimStart().startsWith('|')) {
        return;
    }
    const cells = line
        .trim()
        .slice(1, -1)
        .split('|')
        .map((cell) => cell.trim());
    const first = cells.at(0);
    const second = cells.at(1);
    const isHeaderOrSeparator =
        first === undefined || first === '' || first === 'Test' || /^-+$/u.test(first);
    return isHeaderOrSeparator || second === undefined ? undefined : cells;
}

function printStats(stats: Stats, isJson: boolean, context: CommandContext): void {
    if (isJson) {
        context.out(JSON.stringify(stats, undefined, 2));
        return;
    }
    context.out(`Process stats over done/ and tmp/gate/: ${stats.delivered} delivered ticket(s).`);
    if (stats.sizes.length === 0) {
        context.out('  sizes: no delivered ticket.');
    } else {
        context.out('  sizes:');
        for (const size of stats.sizes) {
            const mean = size.meanDurationMs === null ? '-' : `${size.meanDurationMs} ms`;
            context.out(
                `    ${size.size}: ${size.tickets} ticket(s), mean gate ${mean} (${size.samples} ticket(s) with a record, ${size.missingRecords} missing)`
            );
        }
    }
    if (stats.reviewRounds.length === 0) {
        context.out('  review rounds: no delivered ticket.');
    } else {
        context.out('  review rounds:');
        for (const round of stats.reviewRounds) {
            context.out(`    ${round.rounds}: ${round.tickets} ticket(s)`);
        }
    }
    context.out(
        `  merges: ${stats.merges.count} umbrella(s), ${stats.merges.retiredMembers} retired member(s)`
    );
    context.out(
        stats.flakes.found
            ? `  flakes: ${stats.flakes.rows} ledger row(s), ${stats.flakes.distinct} distinct test(s)`
            : '  flakes: FLAKY_TEST.md not found.'
    );
}

function compareStrings(a: string, b: string): number {
    if (a === b) {
        return 0;
    }
    return a < b ? -1 : 1;
}
