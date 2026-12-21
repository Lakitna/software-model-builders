/**
 * Small shared helpers for the board's write commands: the refusal error a command catches and
 * prints as `error: <message>` (exit 1), the timestamp every write stamps, and the working-directory
 * path a message names.
 */
import path from 'node:path';

/**
 * A command's own refusal: a bad argument, a missing ticket or a policy guard. Each write command's
 * `run` catches it, prints `error: <message>` to stderr and returns 1, exactly as the old writer's
 * `fail()` did. An unexpected error is not one of these and keeps its stack.
 */
export class BoardError extends Error {
    constructor(message?: string) {
        super(message);
        this.name = 'BoardError';
    }
}

/**
 * A plain JSON object, not `null` and not an array: the shape both a gate record and a parsed
 * frontmatter value are checked against before a field is read.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Flags a write command can carry. `--apply`, `--top` and `--bottom` are valueless; the rest take
 * the argument beside them.
 */
export interface WriteFlags {
    readonly apply?: boolean;
    readonly top?: boolean;
    readonly bottom?: boolean;
    readonly title?: string;
    readonly status?: string;
    readonly priority?: string;
    readonly labels?: string;
    readonly before?: string;
    readonly after?: string;
}

export function now(): string {
    return new Date().toISOString();
}

export function relative(filePath: string): string {
    return path.relative(process.cwd(), filePath).split(path.sep).join('/');
}
