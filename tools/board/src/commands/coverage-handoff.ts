/**
 * `coverage-handoff`: the durable Code Reviewer -> test-coverage-reviewer coverage-handoff record
 * on an origin ticket. `open` appends an open record under the ticket's `## Coverage handoff`
 * section and adds the `coverage-handoff` label; `resolve` records the outcome, removes the label
 * and keeps the record as history; `list` reports open records (plus resolved history with
 * `--history`) and never writes. The command validates shape, refusals and the origin ticket's
 * canonical path only; policy stays in `.opencode/agents/` and `agent_memory/`.
 */
import path from 'node:path';

import type { Command, CommandContext } from '../command.ts';
import { DONE } from '../board/constants.ts';
import { withBoardLock } from '../board/lock.ts';
import { readBoard } from '../board/read.ts';
import { BoardError, now, relative } from '../board/utility.ts';
import { commit, find } from '../board/write.ts';
import { formatLabels, splitLabels, type BoardTicket } from '../model/frontmatter.ts';
import {
    appendCoverageHandoffRecord,
    COVERAGE_HANDOFF_LABEL,
    coverageHandoffBodyEol,
    coverageHandoffJson,
    nextCoverageHandoffId,
    parseCoverageHandoffs,
} from './coverage-handoff-record.ts';

const COVERAGE_HANDOFF_ID = /^CH[1-9]\d*$/u;

const USAGE = `Usage:
  pnpm board coverage-handoff open <ticket-id> --tree <ref> --review <ref> --subject <text>
      --spec <path> --case <title> --claim <text> --ask <text> --blocking <reason|none>
      --evidence <text> [--dir <dir>]
  pnpm board coverage-handoff list [--json] [--history] [--origin <ticket-id>] [--dir <dir>]
  pnpm board coverage-handoff resolve <ticket-id> <coverage-handoff-id> --outcome <text>
      --rows <text> --tickets <text> --evidence <text> [--dir <dir>]

  Record, list or resolve a coverage handoff from the Code Reviewer to the
  test-coverage-reviewer on its origin ticket. An open record carries the
  coverage-handoff label; resolving removes the label and keeps the record as
  history.`;

export const coverageHandoffCommand: Command = {
    name: 'coverage-handoff',
    summary: 'Record, list or resolve a coverage handoff on an origin ticket.',
    usage: USAGE,
    hasDirectoryPositional: false,
    takesValue: [
        '--tree',
        '--review',
        '--subject',
        '--spec',
        '--case',
        '--claim',
        '--ask',
        '--blocking',
        '--evidence',
        '--outcome',
        '--rows',
        '--tickets',
        '--origin',
    ],
    run: runCoverageHandoff,
};

export interface OpenCoverageHandoffFields {
    readonly tree: string;
    readonly review: string;
    readonly subject: string;
    readonly spec: string;
    readonly case: string;
    readonly claim: string;
    readonly ask: string;
    readonly blocking: string;
    readonly evidence: string;
}

interface ResolveCoverageHandoffFields {
    readonly outcome: string;
    readonly rows: string;
    readonly tickets: string;
    readonly evidence: string;
}

interface ParsedOperation {
    readonly flags: Readonly<Record<string, string | boolean>>;
    readonly positional: readonly string[];
}

function runCoverageHandoff(context: CommandContext): number {
    try {
        const operation = context.argv.at(0);
        const rest = context.argv.slice(1);
        if (operation === 'open') {
            runOpen(context, rest);
            return 0;
        }
        if (operation === 'list') {
            return runList(context, rest);
        }
        if (operation === 'resolve') {
            runResolve(context, rest);
            return 0;
        }
        throw new BoardError(
            `Unknown coverage-handoff operation "${operation ?? ''}". Use open, list or resolve.\n\n${USAGE}`
        );
    } catch (error) {
        if (error instanceof BoardError) {
            context.err(`error: ${error.message}`);
            return 1;
        }
        throw error;
    }
}

function parseOperation(
    argv: readonly string[],
    valueFlags: readonly string[],
    booleanFlags: readonly string[]
): ParsedOperation {
    const values = new Set(valueFlags);
    const booleans = new Set(booleanFlags);
    const flags: Record<string, string | boolean> = {};
    const positional: string[] = [];
    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index];
        if (!argument.startsWith('-')) {
            positional.push(argument);
            continue;
        }
        if (booleans.has(argument)) {
            flags[argument] = true;
            continue;
        }
        if (!values.has(argument)) {
            throw new BoardError(`Unknown option "${argument}".\n\n${USAGE}`);
        }
        const value = argv.at(index + 1);
        if (value === undefined) {
            throw new BoardError(`${argument} needs a value.\n\n${USAGE}`);
        }
        flags[argument] = value;
        index += 1;
    }
    return { flags, positional };
}

function requiredValue(flags: Readonly<Record<string, string | boolean>>, name: string): string {
    const raw = flags[name];
    if (typeof raw !== 'string' || raw.trim() === '') {
        throw new BoardError(`${name} needs a non-empty value.\n\n${USAGE}`);
    }
    return raw.trim();
}

/**
 * Refuses an origin ticket that does not sit at the path `commit` would target, so a write never
 * relocates an `archived/` or other non-canonical ticket. A canonical ticket stays where it is.
 */
function assertCanonicalOrigin(directory: string, ticket: BoardTicket): void {
    const id = ticket.fields.get('id') ?? '';
    const target = path.join(
        directory,
        ticket.fields.get('status') === DONE ? DONE : '',
        `${id}.md`
    );
    if (path.resolve(target) !== path.resolve(ticket.filePath)) {
        throw new BoardError(
            `Refusing: ticket "${id}" is at ${relative(ticket.filePath)}, not its canonical path ${relative(target)}.`
        );
    }
}

function runOpen(context: CommandContext, argv: readonly string[]): void {
    const { flags, positional } = parseOperation(
        argv,
        [
            '--tree',
            '--review',
            '--subject',
            '--spec',
            '--case',
            '--claim',
            '--ask',
            '--blocking',
            '--evidence',
        ],
        []
    );
    const ticketId = positional.at(0);
    if (ticketId === undefined) {
        throw new BoardError(`open needs a <ticket-id>.\n\n${USAGE}`);
    }
    if (positional.length > 1) {
        throw new BoardError(`Unexpected argument "${positional[1]}".\n\n${USAGE}`);
    }
    const values: OpenCoverageHandoffFields = {
        tree: requiredValue(flags, '--tree'),
        review: requiredValue(flags, '--review'),
        subject: requiredValue(flags, '--subject'),
        spec: requiredValue(flags, '--spec'),
        case: requiredValue(flags, '--case'),
        claim: requiredValue(flags, '--claim'),
        ask: requiredValue(flags, '--ask'),
        blocking: requiredValue(flags, '--blocking'),
        evidence: requiredValue(flags, '--evidence'),
    };
    openCoverageHandoff(context.featuresDirectory, ticketId, values, context.out);
}

/**
 * Opens one coverage handoff on the origin ticket under the board lock. The refusal for an
 * existing open record or the `coverage-handoff` label is one guard, so a second open can never
 * append a duplicate record.
 */
export function openCoverageHandoff(
    directory: string,
    ticketId: string,
    values: OpenCoverageHandoffFields,
    out: (line: string) => void
): void {
    withBoardLock(directory, () => {
        const ticket = find(directory, ticketId);
        assertCanonicalOrigin(directory, ticket);
        const records = parseCoverageHandoffs(ticket.body);
        const labels = splitLabels(ticket.fields.get('labels'));
        if (
            records.some((record) => record.status === 'open') ||
            labels.includes(COVERAGE_HANDOFF_LABEL)
        ) {
            throw new BoardError(
                `Refusing: ticket "${ticketId}" already has an open coverage handoff.`
            );
        }
        const stamp = now();
        const id = nextCoverageHandoffId(records);
        const recordLines = [
            `### Coverage handoff ${id} — open`,
            '',
            `- origin: ${ticketId}`,
            `- created: ${stamp}`,
            `- tree: ${values.tree}`,
            `- review: ${values.review}`,
            `- subject: ${values.subject}`,
            `- spec: ${values.spec}`,
            `- case: ${values.case}`,
            `- claim: ${values.claim}`,
            `- ask: ${values.ask}`,
            `- blocking: ${values.blocking}`,
            `- evidence: ${values.evidence}`,
        ];
        const nextLabels = labels.includes(COVERAGE_HANDOFF_LABEL)
            ? labels
            : [...labels, COVERAGE_HANDOFF_LABEL];
        ticket.fields.set('labels', formatLabels(nextLabels));
        ticket.fields.set('modified', stamp);
        const body = appendCoverageHandoffRecord(ticket.body, recordLines);
        commit(directory, Object.assign(structuredClone(ticket), { body }), out);
    });
}

function runResolve(context: CommandContext, argv: readonly string[]): void {
    const { flags, positional } = parseOperation(
        argv,
        ['--outcome', '--rows', '--tickets', '--evidence'],
        []
    );
    const ticketId = positional.at(0);
    const coverageHandoffId = positional.at(1);
    if (ticketId === undefined || coverageHandoffId === undefined) {
        throw new BoardError(`resolve needs <ticket-id> <coverage-handoff-id>.\n\n${USAGE}`);
    }
    if (positional.length > 2) {
        throw new BoardError(`Unexpected argument "${positional[2]}".\n\n${USAGE}`);
    }
    const values: ResolveCoverageHandoffFields = {
        outcome: requiredValue(flags, '--outcome'),
        rows: requiredValue(flags, '--rows'),
        tickets: requiredValue(flags, '--tickets'),
        evidence: requiredValue(flags, '--evidence'),
    };
    resolveCoverageHandoff(
        context.featuresDirectory,
        ticketId,
        coverageHandoffId,
        values,
        context.out
    );
}

function resolveCoverageHandoff(
    directory: string,
    ticketId: string,
    coverageHandoffId: string,
    values: ResolveCoverageHandoffFields,
    out: (line: string) => void
): void {
    withBoardLock(directory, () => {
        if (!COVERAGE_HANDOFF_ID.test(coverageHandoffId)) {
            throw new BoardError(
                `Malformed coverage-handoff id "${coverageHandoffId}"; expected CH1, CH2, ....`
            );
        }
        const ticket = find(directory, ticketId);
        assertCanonicalOrigin(directory, ticket);
        const records = parseCoverageHandoffs(ticket.body);
        const record = records.find((candidate) => candidate.id === coverageHandoffId);
        if (record === undefined) {
            throw new BoardError(
                `No coverage handoff "${coverageHandoffId}" on ticket "${ticketId}".`
            );
        }
        if (record.status === 'resolved') {
            throw new BoardError(
                `Coverage handoff "${coverageHandoffId}" on ticket "${ticketId}" is already resolved.`
            );
        }
        const stamp = now();
        const eol = coverageHandoffBodyEol(ticket.body);
        const lines = ticket.body.split(/\r?\n/u);
        lines[record.headingIndex] = `### Coverage handoff ${record.id} — resolved`;
        lines.splice(
            record.lastFieldIndex + 1,
            0,
            `- outcome: ${values.outcome}`,
            `- rows: ${values.rows}`,
            `- tickets: ${values.tickets}`,
            `- resolution evidence: ${values.evidence}`,
            `- resolved: ${stamp}`
        );
        const labels = splitLabels(ticket.fields.get('labels'));
        if (labels.includes(COVERAGE_HANDOFF_LABEL)) {
            ticket.fields.set(
                'labels',
                formatLabels(labels.filter((label) => label !== COVERAGE_HANDOFF_LABEL))
            );
        }
        ticket.fields.set('modified', stamp);
        commit(directory, Object.assign(structuredClone(ticket), { body: lines.join(eol) }), out);
    });
}

function runList(context: CommandContext, argv: readonly string[]): number {
    const { flags, positional } = parseOperation(argv, ['--origin'], ['--json', '--history']);
    if (positional.length > 0) {
        throw new BoardError(`Unexpected argument "${positional[0]}".\n\n${USAGE}`);
    }
    const origin = typeof flags['--origin'] === 'string' ? flags['--origin'] : undefined;
    const isJson = flags['--json'] === true;
    const hasHistory = flags['--history'] === true;
    const tickets = readBoard(context.featuresDirectory).filter(
        (ticket) => ticket.folder !== 'archived' && (origin === undefined || ticket.id === origin)
    );
    const rows: Record<string, string>[] = [];
    for (const ticket of tickets) {
        for (const record of parseCoverageHandoffs(ticket.body)) {
            if (!hasHistory && record.status === 'resolved') {
                continue;
            }
            rows.push(coverageHandoffJson(record));
        }
    }
    if (isJson) {
        context.out(JSON.stringify(rows, undefined, 2));
        return 0;
    }
    for (const row of rows) {
        context.out(`${row.id}  ${row.origin}  ${row.status}  ${row.subject}`);
    }
    return 0;
}
