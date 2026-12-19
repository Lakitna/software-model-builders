/**
 * Shared write helpers: flag parsing, the id-bearing read the writer uses, `find`, and `commit`.
 * Listing reads every frontmatter document so a no-`id` row still prints; a write skips it, exactly
 * as the old writer's `readAll()` did, so a stray note cannot block a command.
 */
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { readFeatureFiles } from './read.ts';
import { BoardError, relative, type WriteFlags } from './utility.ts';
import { readTicket, serialize, type BoardTicket } from '../model/frontmatter.ts';
import { DONE } from './constants.ts';

const VALUELESS = new Set(['apply', 'top', 'bottom']);

/**
 * Splits `--name value` pairs from positionals; `--apply`, `--top` and `--bottom` take no value.
 * The CLI has already consumed `--dir`, so the writer never resolves the features directory here.
 */
export function parseFlags(argv: readonly string[]): {
    flags: WriteFlags;
    positional: string[];
} {
    const flags: Record<string, string | boolean> = {};
    const positional: string[] = [];

    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index];
        if (!argument.startsWith('--')) {
            positional.push(argument);
            continue;
        }
        const name = argument.slice(2);
        if (VALUELESS.has(name)) {
            flags[name] = true;
            continue;
        }
        const value = argv.at(index + 1);
        if (value === undefined) {
            throw new BoardError(`--${name} needs a value.`);
        }
        flags[name] = value;
        index += 1;
    }

    return { flags, positional };
}

/**
 * Every ticket with an `id` under the features tree. A `.md` with no frontmatter block is a stray
 * note, and a document with frontmatter but no `id` is not addressable by a command, so both are
 * skipped; `readFeatureFiles()` is the one recursive walk.
 */
export function readAll(directory: string): BoardTicket[] {
    return existsSync(directory)
        ? readFeatureFiles(directory)
              .map((file) => readTicket(file))
              .filter(
                  // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
                  (ticket): ticket is BoardTicket => ticket?.fields.has('id') === true
              )
        : [];
}

export function find(directory: string, id: string): BoardTicket {
    const ticket = readAll(directory).find((candidate) => candidate.fields.get('id') === id);
    if (ticket === undefined) {
        throw new BoardError(`No ticket with id "${id}" under ${relative(directory)}.`);
    }
    return ticket;
}

/**
 * Writes the ticket at its canonical path (`done/` for a done status, else the board root) and
 * renames it there, refusing a target another file already occupies.
 */
export function commit(directory: string, ticket: BoardTicket, out: (line: string) => void): void {
    const target = path.join(
        directory,
        ticket.fields.get('status') === DONE ? DONE : '',
        `${ticket.fields.get('id')}.md`
    );
    const isSameFile = path.resolve(target) === path.resolve(ticket.filePath);
    if (!isSameFile && existsSync(target)) {
        throw new BoardError(`Refusing: ${relative(target)} exists.`);
    }

    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(ticket.filePath, serialize(ticket), 'utf8');
    if (!isSameFile) {
        renameSync(ticket.filePath, target);
    }
    out(`${ticket.fields.get('id')} -> ${ticket.fields.get('status')} (${relative(target)})`);
}

export function assertOneOf(value: string, allowed: readonly string[], what: string): void {
    if (!allowed.includes(value)) {
        throw new BoardError(`Unknown ${what} "${value}". Use ${allowed.join(', ')}.`);
    }
}
