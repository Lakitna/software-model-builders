/**
 * The board's one extension point: a command table the CLI dispatches by name. A new capability is a
 * module plus an entry here, never another branch in a `main()`.
 */
import { auditCommand } from './commands/audit.ts';
import { citesCommand } from './commands/cites.ts';
import { checklistLintCommand } from './commands/lint/checklist.ts';
import { coverageHandoffCommand } from './commands/coverage-handoff.ts';
import { commandsLintCommand } from './commands/lint/commands.ts';
import { premisesLintCommand } from './commands/lint/premises.ts';
import { readFirstLintCommand } from './commands/lint/read-first.ts';
import { listCommand } from './commands/list.ts';
import { mergeCandidatesCommand } from './commands/merge-candidates.ts';
import { statsCommand } from './commands/stats.ts';
import { mergeCommand } from './commands/write/merge.ts';
import { moveCommand } from './commands/write/move.ts';
import { newCommand } from './commands/write/new.ts';
import { placeCommand } from './commands/write/place.ts';
import type { Command } from './command.ts';

const COMMANDS: readonly Command[] = [
    listCommand,
    moveCommand,
    newCommand,
    placeCommand,
    mergeCommand,
    coverageHandoffCommand,
    auditCommand,
    statsCommand,
    citesCommand,
    mergeCandidatesCommand,
    checklistLintCommand,
    commandsLintCommand,
    premisesLintCommand,
    readFirstLintCommand,
];

export function resolveCommand(name: string): Command | undefined {
    return COMMANDS.find((command) => command.name === name);
}

export function commandNames(): string[] {
    return COMMANDS.map((command) => command.name);
}

export function commandSummaries(): string[] {
    return COMMANDS.map((command) => `  ${command.name.padEnd(16)} ${command.summary}`);
}
