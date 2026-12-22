/**
The content half of the read-only tree inspector: for one ticket, the `verify` tasks that ran with
their exits and a one-line reason for each red task, and the `test` gate's passed/failed totals with
its failing titles when the log yields them. Everything is read from the ticket's gate record and the
logs beside it; an absent or unreadable artifact is named, never guessed, and content never changes
the inspector's exit code.

The `verify summary` row grammar stays in `verify-summary.ts`, the summed totals in
`scaffold-result.ts`'s `parseTestTotals`, the task-log reason in `check-result/collect.ts`'s
`logEntry`, and every record/log path in `gate-record.ts`, so this module renders, it does not
re-parse or re-spell.
*/
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { gateDirectory, gateLogName, parallelLogDirectory, taskLogName } from './gate-record';
import { readRecord } from './gate-tree-read';
import { logEntry } from './check-result/collect';
import { parseTestTotals } from './scaffold-result';
import { formatSummaryRow, parseVerifySummary } from './verify-summary';

type LogRead =
    | { readonly kind: 'present'; readonly text: string }
    | { readonly kind: 'absent' }
    | { readonly kind: 'unreadable' };

const readLog = (file: string): LogRead => {
    if (!existsSync(file)) {
        return { kind: 'absent' };
    }
    try {
        return { kind: 'present', text: readFileSync(file, 'utf8') };
    } catch {
        return { kind: 'unreadable' };
    }
};

const relativeTo = (root: string, file: string): string =>
    path.relative(root, file).split(path.sep).join('/');

/**
The failing line's text, or — when `logEntry` found no log — the repo-relative log path named
`absent`/`unreadable`. A red task never prints without a reason.
*/
const reasonLine = (root: string, ticket: string, name: string, verifyLogText: string): string => {
    const entry = logEntry(root, ticket, name, verifyLogText);
    if (entry.problem !== undefined) {
        return entry.problem;
    }
    const file = path.join(parallelLogDirectory(ticket, root), taskLogName(name));
    const state = existsSync(file) ? 'unreadable' : 'absent';
    return `${relativeTo(root, file)}: ${state}`;
};

/**
A bounded read of the runner's failure lines: `FAIL <title>`. A format that does not print that
marker (for example a reporter that only counts) yields no titles, and the caller says `not parsed`
rather than inventing one.
*/
const failureTitles = (logText: string): string[] =>
    logText
        .split(/\r?\n/u)
        .map((line) => {
            const match = /^\s*FAIL\b\s*(?<title>\S.*?)\s*$/u.exec(line);
            const groups = match === null ? undefined : match.groups;
            return groups === undefined ? undefined : groups.title;
        })
        .filter((title): title is string => title !== undefined);

const verifyBlock = (root: string, ticket: string): string[] => {
    const read = readRecord(gateDirectory(ticket, root), 'verify');
    if (read.kind === 'absent') {
        return ['verify: absent'];
    }
    if (read.kind === 'unreadable') {
        return ['verify: unreadable'];
    }
    const lines = [`verify: exit ${String(read.record.exit ?? '(absent)')}`];
    const log = readLog(path.join(gateDirectory(ticket, root), gateLogName('verify')));
    if (log.kind !== 'present') {
        lines.push(`  verify.log: ${log.kind}`);
        return lines;
    }
    const rows = parseVerifySummary(log.text);
    if (rows === undefined || rows.length === 0) {
        lines.push('  tasks: not parsed from verify.log');
        return lines;
    }
    const width = Math.max(...rows.map((row) => row.name.length));
    for (const row of rows) {
        lines.push(formatSummaryRow(row.name, width, row.duration, row.exit));
        if (row.exit !== 0) {
            lines.push(`    reason: ${reasonLine(root, ticket, row.name, log.text)}`);
        }
    }
    return lines;
};

const testBlock = (root: string, ticket: string): string[] => {
    const read = readRecord(gateDirectory(ticket, root), 'test');
    if (read.kind === 'absent') {
        return ['test: absent'];
    }
    if (read.kind === 'unreadable') {
        return ['test: unreadable'];
    }
    const lines = [`test: exit ${String(read.record.exit ?? '(absent)')}`];
    const log = readLog(path.join(gateDirectory(ticket, root), gateLogName('test')));
    if (log.kind !== 'present') {
        lines.push(`  test.log: ${log.kind}`);
        return lines;
    }
    const totals = parseTestTotals(log.text);
    if (totals === undefined) {
        lines.push('  totals: not parsed from test.log');
        return lines;
    }
    lines.push(`  passed: ${String(totals.passed)}`, `  failed: ${String(totals.failed)}`);
    if (totals.failed === 0) {
        lines.push('  failures: none');
        return lines;
    }
    const titles = failureTitles(log.text);
    if (titles.length === 0) {
        lines.push('  failures: not parsed from test.log');
        return lines;
    }
    lines.push(...titles.map((title) => `  failure: ${title}`));
    return lines;
};

/**
The human-report content block. `root` is the checkout root; `ticket` is the board id whose records
and logs are read. Read-only: no write, no lock, no spawn.
*/
export const renderContentBlock = ({
    root = process.cwd(),
    ticket,
}: {
    readonly root?: string;
    readonly ticket: string;
}): string[] => [...verifyBlock(root, ticket), ...testBlock(root, ticket)];
