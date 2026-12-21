/**
 * The declared contract every registry entry implements: its name, usage, which of its flags take a
 * value (so the CLI can find the features-directory positional), and a run that returns the exit
 * code. The CLI is the public interface.
 */

export interface CommandContext {
    /**
     * The resolved features directory: `--dir`, the first positional, `$KANBAN_FEATURES_DIR`,
     * default.
     */
    readonly featuresDirectory: string;
    /**
     * The command's own arguments, after the CLI consumed `--dir` and the directory positional.
     */
    readonly argv: readonly string[];
    readonly out: (line: string) => void;
    readonly err: (line: string) => void;
}

export interface Command {
    readonly name: string;
    readonly summary: string;
    readonly usage: string;
    /**
     * Whether the first non-flag argument is the features directory. `list` takes it; a command
     * whose positionals are its own (`move <id> <status>`) leaves it false and uses `--dir`.
     */
    readonly hasDirectoryPositional?: boolean;
    /**
     * Flags that consume the following argument; the CLI skips their value when locating the dir.
     */
    readonly takesValue: readonly string[];
    run(context: CommandContext): number;
}
