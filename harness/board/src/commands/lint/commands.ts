/**
 * `lint-commands`: the board's command-trap lint. It reads `## Work`, `## Read first` and
 * `## Evidence` of every live ticket and names each known shell trap. The trap table is one list; it
 * reports the pattern, the section and the line, never judges an arbitrary command. It never writes.
 */
import { readBoard, type Ticket } from '../../board/read.ts';
import { BoardError } from '../../board/utility.ts';
import {
    COMMAND_SECTIONS,
    COMMAND_TRAPS,
    isHistoryTicket,
    sectionLines,
    type CommandSection,
    type SectionLine,
} from '../../board/sections.ts';
import { parseReportArguments } from '../report-flags.ts';
import type { Command, CommandContext } from '../../command.ts';

const USAGE = `Usage:
  pnpm board lint-commands [<dir>] [--json]

  Fail when Work, Read first or Evidence names a known shell trap (rg,
  pnpm --filter ... --, Get-Date -Format '...Z', *>/>,
  Get-Content/Set-Content, a root pnpm exec vitest run of a member
  spec). Advisory; prints, never writes.
  Exit 1 on a finding, 0 otherwise.

  <dir>       Features directory (default: $KANBAN_FEATURES_DIR or .devtool/features)
  --json      Print machine-readable JSON instead of the default text
  -h, --help  Show this message`;

export const commandsLintCommand: Command = {
    name: 'lint-commands',
    summary: 'Find a known shell trap in Work, Read first or Evidence.',
    usage: USAGE,
    hasDirectoryPositional: true,
    takesValue: [],
    run: runCommandsLint,
};

interface CommandFinding {
    readonly id: string | undefined;
    readonly section: string;
    readonly line: number;
    readonly pattern: string;
    readonly suggestion: string;
}

function runCommandsLint(context: CommandContext): number {
    let isJson: boolean;
    try {
        ({ json: isJson } = parseReportArguments('lint-commands', context.argv, {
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

    const findings = lintCommands(tickets);
    printCommandLint(findings, isJson, context);
    return findings.length > 0 ? 1 : 0;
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
 * One finding per known pattern per line in `## Work`, `## Read first` and `## Evidence`. Only the
 * table in `COMMAND_TRAPS` is matched, so an arbitrary command is never judged; the reviewer still
 * decides. The line is body-relative.
 */
function lintCommands(tickets: readonly Ticket[]): CommandFinding[] {
    const findings: CommandFinding[] = [];
    for (const ticket of tickets) {
        if (isHistoryTicket(ticket)) {
            continue;
        }
        for (const section of COMMAND_SECTIONS) {
            // `readTicket()` consumes the newline after the closing fence, while the old query's
            // body slice kept it; prepend it so a finding's body-relative line matches the old row.
            const lines = sectionLines(`\n${ticket.body}`, section.heading);
            findings.push(...commandFindings(ticket, section, lines));
        }
    }
    return findings;
}

function commandFindings(
    ticket: Ticket,
    section: CommandSection,
    lines: readonly SectionLine[]
): CommandFinding[] {
    const findings: CommandFinding[] = [];
    for (const line of lines) {
        for (const trap of COMMAND_TRAPS) {
            if (trap.sections !== undefined && !trap.sections.includes(section.title)) {
                continue;
            }
            if (trap.pattern.test(line.text)) {
                findings.push({
                    id: ticket.id,
                    section: section.title,
                    line: line.line,
                    pattern: trap.label,
                    suggestion: trap.suggestion,
                });
            }
        }
    }
    return findings;
}

function printCommandLint(
    findings: readonly CommandFinding[],
    isJson: boolean,
    context: CommandContext
): void {
    if (isJson) {
        context.out(JSON.stringify(findings, undefined, 2));
        return;
    }
    for (const finding of findings) {
        context.err(
            `error: ${finding.id}: ${finding.section} line ${finding.line}: ${finding.pattern} — ${finding.suggestion}`
        );
    }
    if (findings.length === 0) {
        context.out('Clean: no known command trap in Work, Read first or Evidence.');
    }
}
