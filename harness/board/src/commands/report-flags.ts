/**
 * The shared argument surface of the board's read-only reports. Each report takes at most `--json`
 * and `--include-archive`; every other report flag is one it does not combine with, so it is refused
 * rather than silently ignored.
 *
 * The old query collected every flag, then ran each present report's own "does not combine" check in
 * a fixed order. That order decided which message a combined invocation saw, so it is reproduced here:
 * the earliest present report that names a conflict wins, and the earlier report's own name leads the
 * message (`--audit does not combine with --lint-commands`, not the reverse).
 */
import { BoardError } from '../board/utility.ts';

const REPORT_ORDER = [
    '--audit',
    '--cites',
    '--merge-candidates',
    '--stats',
    '--lint-checklist',
    '--lint-commands',
    '--lint-read-first',
    '--lint-premises',
];

/**
 * Each report's refusal set, copied from the old query's `assert*Only` functions. The asymmetry is
 * deliberate: `--audit` never listed `--cites`, so a `--cites --audit` invocation fell through to the
 * cites check and named itself.
 */
const REPORT_CONFLICTS: Readonly<Record<string, readonly string[]>> = {
    '--audit': [
        '--stage',
        '--label',
        '--limit',
        '--json',
        '--stats',
        '--lint-commands',
        '--lint-read-first',
        '--lint-premises',
    ],
    '--cites': [
        '--stage',
        '--label',
        '--limit',
        '--audit',
        '--merge-candidates',
        '--stats',
        '--lint-commands',
        '--lint-read-first',
        '--lint-premises',
    ],
    '--merge-candidates': [
        '--stage',
        '--label',
        '--limit',
        '--audit',
        '--include-archive',
        '--stats',
        '--cites',
        '--lint-commands',
        '--lint-read-first',
        '--lint-premises',
    ],
    '--stats': [
        '--stage',
        '--label',
        '--limit',
        '--audit',
        '--merge-candidates',
        '--cites',
        '--lint-checklist',
        '--lint-commands',
        '--lint-read-first',
        '--lint-premises',
        '--include-archive',
    ],
    '--lint-checklist': [
        '--stage',
        '--label',
        '--limit',
        '--audit',
        '--merge-candidates',
        '--stats',
        '--cites',
        '--include-archive',
        '--lint-commands',
        '--lint-read-first',
        '--lint-premises',
    ],
    '--lint-commands': [
        '--stage',
        '--label',
        '--limit',
        '--audit',
        '--merge-candidates',
        '--stats',
        '--cites',
        '--lint-checklist',
        '--lint-read-first',
        '--lint-premises',
        '--include-archive',
    ],
    '--lint-read-first': [
        '--stage',
        '--label',
        '--limit',
        '--audit',
        '--merge-candidates',
        '--stats',
        '--cites',
        '--lint-checklist',
        '--lint-commands',
        '--lint-premises',
        '--include-archive',
    ],
    '--lint-premises': [
        '--stage',
        '--label',
        '--limit',
        '--audit',
        '--merge-candidates',
        '--stats',
        '--cites',
        '--lint-checklist',
        '--include-archive',
        '--lint-commands',
        '--lint-read-first',
    ],
};

export interface ReportArguments {
    readonly positional: string[];
    readonly json: boolean;
    readonly includeArchive: boolean;
}

export interface ReportParseOptions {
    readonly allowed: readonly string[];
    readonly usage: string;
    /**
     * `cites` takes its needles as positionals; every other report refuses a leftover one exactly as
     * the old query's `assignDirectory()` refused a second directory argument.
     */
    readonly allowPositional?: boolean;
}

export function parseReportArguments(
    command: string,
    argv: readonly string[],
    options: ReportParseOptions
): ReportArguments {
    const report = `--${command}`;
    const present = new Set([
        ...argv.filter((argument) => argument.startsWith('-')),
        // The old parser knew the command by its flag, so a report's own flag is "present" for the
        // earlier reports' conflict checks.
        report,
    ]);
    assertNoConflicts(report, present, options.usage);

    const positional: string[] = [];
    let isJson = false;
    let isIncludeArchive = false;

    for (const argument of argv) {
        if (argument.startsWith('-')) {
            if (!options.allowed.includes(argument)) {
                throw new BoardError(`Unknown option "${argument}".\n\n${options.usage}`);
            }
            if (argument === '--json') {
                isJson = true;
            } else if (argument === '--include-archive') {
                isIncludeArchive = true;
            }
            continue;
        }
        positional.push(argument);
    }

    if (options.allowPositional !== true && positional.length > 0) {
        throw new BoardError(`Unexpected argument "${positional[0]}".\n\n${options.usage}`);
    }

    return { positional, json: isJson, includeArchive: isIncludeArchive };
}

function assertNoConflicts(report: string, present: ReadonlySet<string>, usage: string): void {
    const active = REPORT_ORDER.filter(
        (candidate) => candidate === report || present.has(candidate)
    );
    for (const candidate of active) {
        const conflicts = REPORT_CONFLICTS[candidate].filter((flag) => present.has(flag));
        if (conflicts.length > 0) {
            throw new BoardError(`${candidate} does not combine with ${conflicts[0]}.\n\n${usage}`);
        }
    }
}
