/**
Scaffold a ticket's `## Result` from the gate records that proved it.

Usage: pnpm scaffold-result <ticket-id> [paths…]

The Developer writes the prose that needs judgement; the mechanical half — each gate's `exit`,
`tree`, `duration` and record path, the `git status` lines for the given paths, and the test
runner's totals — is derived here. It is a scaffold, not a verdict: every section the Developer must
answer (the manual checklist, what was recorded) is emitted empty. A missing record is a gap with a
non-zero exit rather than a pass; the records that are present still render, so a docs-only change
with only a `verify` record gets that half and a `MISSING test` line.

A gate record (`tmp/gate/<ticket>/<gate>.exit.json`) carries `{ gate, ticket, exit, startedAt,
finishedAt, durationMs, duration, head, tree, treePaths }` and **no test counts**. The runner's
totals are read from `tmp/gate/<ticket>/test.log` instead, summing every suite's summary line while
ignoring `Test Files`, which counts files rather than tests.

Output goes to stdout only; the ticket is never edited.
*/
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { GATES } from './gate-constants';
import { isChangedScope, isFullScope } from './change-scope';
import {
    gateDirectory,
    gateLogName,
    gateRecordFile,
    gateRecordPath,
    readGateRecord,
    type GateRecord,
} from './gate-record';
import { readGitExact } from '@repo/workspace-state';
import { findFullTestBaseline, type FullTestBaseline } from './test-baseline';

const USAGE = 'usage: pnpm scaffold-result <ticket-id> [paths…]';

export interface TestTotals {
    readonly passed: number;
    readonly failed: number;
}

/**
Sum a runner summary line's `passed` and `failed` numbers. A line such as Vitest's
`Tests  142 passed (142)` and Playwright's `  142 passed (44.5s)` match; each suite contributes its
own line, so the caller adds them.
*/
const lineTotals = (line: string): TestTotals | undefined => {
    const totals = { passed: 0, failed: 0 };
    let isFound = false;
    for (const match of line.matchAll(/\b(?<count>\d+)\s+(?<status>passed|failed)\b/gu)) {
        isFound = true;
        const { groups } = match;
        if (groups === undefined) {
            continue;
        }
        const count = Number(groups.count);
        if (groups.status === 'passed') {
            totals.passed += count;
        } else {
            totals.failed += count;
        }
    }
    return isFound ? totals : undefined;
};

const isSummaryLine = (line: string): boolean =>
    !line.includes('Test Files') && /^\s*(?:Tests\s+)?\d+\s+(?:passed|failed)\b/u.test(line);

/**
The whole log's passed/failed totals, or `undefined` when no summary line could be read — an absent
count is a gap, never a fabricated zero. `Test Files  11 passed (11)` is skipped because it counts
files, not tests.
*/
export const parseTestTotals = (logText: string): TestTotals | undefined => {
    let passed = 0;
    let failed = 0;
    let isFound = false;
    for (const line of logText.split(/\r?\n/u)) {
        if (!isSummaryLine(line)) {
            continue;
        }
        const totals = lineTotals(line);
        if (totals === undefined) {
            continue;
        }
        isFound = true;
        passed += totals.passed;
        failed += totals.failed;
    }
    return isFound ? { passed, failed } : undefined;
};

/**
Every gate whose record is absent from `directory`, with the path a report should name. A missing
record is a gap: `main()` prints these, still renders the records that are present, and exits
non-zero, so the absent gate cannot be read as a complete scaffold.
*/
export const findMissingRecords = (
    ticket: string,
    directory: string = gateDirectory(ticket)
): { gate: string; recordPath: string }[] =>
    GATES.filter((gate) => !existsSync(gateRecordFile(directory, gate))).map((gate) => ({
        gate,
        recordPath: gateRecordPath(ticket, gate),
    }));

const changedBlock = (changed: string | undefined): string => {
    if (changed === undefined) {
        return '_No paths supplied; list the changed files as positional arguments._';
    }
    return changed.trim() === ''
        ? '_No changed files among the supplied paths._'
        : ['```text', changed.trimEnd(), '```'].join('\n');
};

/**
The `scope` a `test` record proved and, for a scoped record, the full baseline it descends from. A
record with no `scope` (or a `kind: "full"` fallback) reads as full, so the reviewer never mistakes a
pre-change record for a scoped one; a present-but-malformed scope is named as such rather than read as
full. A scoped record lists the changed paths, member directories and root suites it ran, so the
reviewer can check the selection against the delta without opening the raw record.
*/
const scopeDetails = (record: GateRecord, baseline: FullTestBaseline | undefined): string[] => {
    const { scope } = record;
    if (isFullScope(scope)) {
        return ['scope `full`'];
    }
    if (!isChangedScope(scope)) {
        return ['scope `malformed`'];
    }
    const { changed, members, suites } = scope;
    const memberList =
        members.length === 0
            ? 'none'
            : members
                  .map(
                      (member) =>
                          `${member.directory}${member.hasDependents ? ' (with dependents)' : ''}`
                  )
                  .join(', ');
    return [
        'scope `changed`',
        `changed paths: ${changed.length === 0 ? 'none' : changed.join(', ')}`,
        `members: ${memberList}`,
        `suites: ${suites.length === 0 ? 'none' : suites.join(', ')}`,
        baseline === undefined
            ? 'baseline `none`'
            : `baseline \`${String(baseline.record.head)}\` (\`${gateRecordPath(baseline.ticket, 'test')}\`)`,
    ];
};

/**
Render the Result scaffold. `records` are the gate records in `GATES` order, `testTotals` is
`parseTestTotals()`'s result (or `undefined` when the log could not be read), and `changed` is the
`git status --short -- <paths>` text (`undefined` when no paths were supplied). Pure, so a test can
pin every field without spawning a gate.
*/
export const renderScaffold = ({
    ticket,
    stamp,
    records,
    testTotals,
    changed,
    baseline,
}: {
    readonly ticket: string;
    readonly stamp: string;
    readonly records: readonly GateRecord[];
    readonly testTotals: TestTotals | undefined;
    readonly changed: string | undefined;
    readonly baseline?: FullTestBaseline;
}): string => {
    const commands = records.map((record) => {
        const details = [
            `exit \`${String(record.exit)}\``,
            `tree \`${record.tree}\``,
            `duration \`${record.duration}\``,
        ];
        if (record.gate === 'test') {
            const totals =
                testTotals === undefined
                    ? `test counts not parsed from \`${gateLogName('test')}\``
                    : `passed \`${String(testTotals.passed)}\`, failed \`${String(testTotals.failed)}\``;
            details.push(totals, ...scopeDetails(record, baseline));
        }
        return `- ${record.gate} — ${details.join(', ')} — \`${gateRecordPath(ticket, record.gate)}\``;
    });

    return [
        `## Result — ${stamp}`,
        '',
        '### Changed',
        '',
        changedBlock(changed),
        '',
        '### Commands',
        '',
        ...commands,
        '',
        '### Manual checklist',
        '',
        '### Recorded',
        '',
        '### Noticed, not done',
        '',
    ].join('\n');
};

const readChanged = (paths: readonly string[]): string =>
    readGitExact(['status', '--short', '--', ...paths]);

const main = (): void => {
    const ticket = process.argv.at(2);
    const paths = process.argv.slice(3);
    if (ticket === undefined) {
        console.error(USAGE);
        process.exitCode = 2;
        return;
    }

    const directory = gateDirectory(ticket);
    const missing = findMissingRecords(ticket, directory);
    for (const { gate, recordPath } of missing) {
        console.log(`MISSING ${gate}: ${recordPath}`);
    }

    const missingGates = new Set(missing.map(({ gate }) => gate));
    const records = GATES.filter((gate) => !missingGates.has(gate)).map((gate) =>
        readGateRecord(directory, gate)
    );
    const logPath = path.join(directory, gateLogName('test'));
    const testTotals = existsSync(logPath)
        ? parseTestTotals(readFileSync(logPath, 'utf8'))
        : undefined;
    const changed = paths.length === 0 ? undefined : readChanged(paths);
    const testRecord = records.find((record) => record.gate === 'test');
    let baseline: FullTestBaseline | undefined;
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
    if (testRecord?.scope?.kind === 'changed') {
        baseline = findFullTestBaseline(path.dirname(directory), testRecord);
    }

    console.log(
        renderScaffold({
            ticket,
            stamp: new Date().toISOString(),
            records,
            testTotals,
            changed,
            baseline,
        })
    );

    if (missing.length > 0) {
        process.exitCode = 1;
    }
};

// A module import must not read the filesystem or print a scaffold; only the entry point runs. The
// tree inspector imports `parseTestTotals` from this module, and a self-contained build inlines it
// into `gate-tree.js`, where `import.meta.url` equals that entry — so the guard names the entry file,
// the shape `verify-risks.ts` uses.
const ENTRY_NAMES = new Set(['scaffold-result.js', 'scaffold-result.ts']);
const entry = process.argv.at(1);
if (entry !== undefined && ENTRY_NAMES.has(path.basename(entry))) {
    main();
}
