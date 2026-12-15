/**
 * The board CLI: `pnpm board <command> [<dir>] [options]`. `tsdown.config.ts` compiles this entry
 * into `tools/dist/cli.js`; the root `board` script builds that entry with the scoped `build:cli`
 * and runs it. The build is non-destructive, so the board stays callable beside a live gate.
 *
 * Exit codes are stable: 0 success, 1 a command's own refusal or a bad argument, 2 an unknown
 * command. JSON goes to stdout.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { commandNames, commandSummaries, resolveCommand } from './registry.ts';
import type { Command, CommandContext } from './command.ts';

/**
 * The features directory when neither `--dir`, the positional nor the environment names one.
 */
export const DEFAULT_FEATURES_DIR = '.devtool/features';
/**
 * Environment override, read after `--dir` and the positional features directory.
 */
export const KANBAN_FEATURES_DIR = 'KANBAN_FEATURES_DIR';

export interface CliIo {
    readonly out: (line: string) => void;
    readonly err: (line: string) => void;
}

const DEFAULT_IO: CliIo = { out: console.log, err: console.error };

function globalUsage(): string {
    return [
        'Usage:',
        '  pnpm board <command> [<dir>] [options]',
        '',
        'Commands:',
        ...commandSummaries(),
        '',
        "Run `pnpm board <command> --help` for a command's options.",
    ].join('\n');
}

/**
 * Dispatches one invocation and returns its exit code. Top-level `--help` prints the command list;
 * `--help` after a command prints that command's usage.
 */
export function runCli(argv: readonly string[], io: CliIo = DEFAULT_IO): number {
    const [first, ...rest] = argv;
    if (argv.length === 0 || ['-h', '--help'].includes(first)) {
        io.out(globalUsage());
        return 0;
    }

    const command = resolveCommand(first);
    if (command === undefined) {
        io.err(`error: Unknown command "${first}". Use ${commandNames().join(', ')}.`);
        io.err('');
        io.err(globalUsage());
        return 2;
    }

    return dispatch(command, rest, io);
}

type ParsedCommandArguments =
    | { readonly ok: true; directory?: string; commandArgv: string[]; isHelp: boolean }
    | { readonly ok: false; error: string };

function dispatch(command: Command, argv: readonly string[], io: CliIo): number {
    const parsed = parseCommandArguments(command, argv);
    if (!parsed.ok) {
        io.err(parsed.error);
        return 1;
    }
    if (parsed.isHelp) {
        io.out(command.usage);
        return 0;
    }

    const resolved = parsed.directory ?? process.env[KANBAN_FEATURES_DIR] ?? DEFAULT_FEATURES_DIR;
    const context: CommandContext = {
        featuresDirectory: path.resolve(resolved),
        argv: parsed.commandArgv,
        out: io.out,
        err: io.err,
    };
    return command.run(context);
}

/**
 * Splits the global arguments from the command's own. `--dir <dir>` and the first positional are the
 * features directory; a flag the command declares in `takesValue` keeps its value beside it, so a
 * value that happens to be a bare word is never mistaken for the directory.
 */
function parseCommandArguments(command: Command, argv: readonly string[]): ParsedCommandArguments {
    let directory: string | undefined;
    let isHelp = false;
    const commandArgv: string[] = [];
    const hasDirectoryPositional = command.hasDirectoryPositional === true;

    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index];
        if (argument === '-h' || argument === '--help') {
            isHelp = true;
            continue;
        }
        if (argument === '--dir') {
            const value = argv.at(index + 1);
            if (value === undefined || value === '') {
                return { ok: false, error: '--dir needs a value.' };
            }
            directory = value;
            index += 1;
            continue;
        }
        if (command.takesValue.includes(argument)) {
            commandArgv.push(argument);
            const value = argv.at(index + 1);
            if (value !== undefined) {
                commandArgv.push(value);
                index += 1;
            }
            continue;
        }
        if (argument.startsWith('-')) {
            commandArgv.push(argument);
            continue;
        }
        if (hasDirectoryPositional && directory === undefined) {
            directory = argument;
            continue;
        }
        commandArgv.push(argument);
    }

    return { ok: true, directory, commandArgv, isHelp };
}

const entry = process.argv.at(1);
const isDirectRun = entry !== undefined && fileURLToPath(import.meta.url) === path.resolve(entry);

if (isDirectRun) {
    process.exitCode = runCli(process.argv.slice(2));
}
