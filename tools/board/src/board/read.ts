/**
 * The single board read path over the shared frontmatter model. Every command lists what
 * `readTickets()` returns, so the reader's skip of a stray note and the `done` folder/status split
 * cannot drift between commands.
 */
import { readdirSync } from 'node:fs';
import path from 'node:path';

import { readTicket, splitLabels } from '../model/frontmatter.ts';
import { compareOrder } from '../model/order.ts';
import { STAGES } from './constants.ts';

export interface Ticket {
    readonly id: string | undefined;
    readonly status: string | undefined;
    readonly priority: string | undefined;
    readonly labels: string[];
    readonly order: string | undefined;
    readonly modified: string | undefined;
    readonly title: string | undefined;
    readonly body: string;
    readonly path: string;
    readonly folder: string;
}

const HEADING = /^#\s+(?<title>.+)$/mu;

/**
 * Every `.md` under the features directory, including `done/` and other subfolders.
 */
export function readFeatureFiles(directory: string): string[] {
    const files: string[] = [];
    const entries = readdirSync(directory, { withFileTypes: true });
    for (const entry of entries) {
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            files.push(...readFeatureFiles(entryPath));
        } else if (entry.name.endsWith('.md')) {
            files.push(entryPath);
        }
    }
    return files;
}

/**
 * Reads every ticket under the features directory. A `.md` with no frontmatter block is a stray note
 * and is skipped; a document WITH frontmatter is a row even when it carries no `id`, exactly as the
 * old query's `loadTicket` returned one, so the listing stays parity-compatible.
 */
export function readTickets(directory: string): Ticket[] {
    const tickets: Ticket[] = [];
    for (const file of readFeatureFiles(directory)) {
        const ticket = loadTicket(file);
        if (ticket !== undefined) {
            tickets.push(ticket);
        }
    }
    return tickets;
}

/**
 * Every ticket plus the board's two stderr-only integrity warnings, so every report and the listing
 * surface a duplicate id or a misnamed file without changing stdout or the exit code.
 */
export function readBoard(directory: string): Ticket[] {
    const tickets = readTickets(directory);
    warnDuplicateIds(tickets);
    warnMisnamedTickets(tickets);
    return tickets;
}

const STAGE_COUNT = STAGES.length;

/**
 * Column order first (backlog to done), then `order` within the column, ties broken by id.
 */
export function compareTickets(a: Ticket, b: Ticket): number {
    const stage = stageRank(a.status) - stageRank(b.status);
    if (stage !== 0) {
        return stage;
    }
    const order = compareOrder(a.order, b.order);
    return order === 0 ? compareStrings(a.id ?? '', b.id ?? '') : order;
}

/**
 * Unknown or missing statuses sort after every real column.
 */
function stageRank(status = ''): number {
    const index = (STAGES as readonly string[]).indexOf(status);
    return index === -1 ? STAGE_COUNT : index;
}

function compareStrings(a: string, b: string): number {
    if (a === b) {
        return 0;
    }
    return a < b ? -1 : 1;
}

export function loadTicket(file: string): Ticket | undefined {
    const raw = readTicket(file);
    if (raw === undefined) {
        return;
    }
    const id = raw.fields.get('id');

    return {
        id,
        status: raw.fields.get('status'),
        priority: raw.fields.get('priority'),
        labels: splitLabels(raw.fields.get('labels') ?? ''),
        order: raw.fields.get('order'),
        modified: raw.fields.get('modified'),
        title: firstHeading(raw.body) ?? id,
        body: raw.body,
        path: toPosix(displayPath(file)),
        folder: path.basename(path.dirname(file)),
    };
}

/**
 * The board is one file per id. When two files carry the same `id`, print one `warning:` line per id
 * to stderr, leaving stdout (including `--json`) and the exit code untouched.
 */
export function warnDuplicateIds(tickets: readonly Ticket[]): void {
    const pathsById = new Map<string, string[]>();
    for (const ticket of tickets) {
        if (ticket.id === undefined || ticket.id === '') {
            continue;
        }
        const paths = pathsById.get(ticket.id) ?? [];
        paths.push(ticket.path);
        pathsById.set(ticket.id, paths);
    }

    for (const [id, paths] of pathsById) {
        if (paths.length > 1) {
            console.error(`warning: ${id} is on disk twice: ${paths.join(', ')}`);
        }
    }
}

/**
 * A file is named after the id it carries. When it is that id's only file, a name that differs from
 * the id is a stray; print one `warning:` line per such file to stderr. The comparison is stem
 * against `id`, never a `-<n>.md` pattern.
 */
export function warnMisnamedTickets(tickets: readonly Ticket[]): void {
    const countById = new Map<string, number>();
    for (const ticket of tickets) {
        if (ticket.id === undefined || ticket.id === '') {
            continue;
        }
        countById.set(ticket.id, (countById.get(ticket.id) ?? 0) + 1);
    }

    for (const ticket of tickets) {
        if (ticket.id === undefined || ticket.id === '' || countById.get(ticket.id) !== 1) {
            continue;
        }
        const stem = path.basename(ticket.path, '.md');
        if (stem !== ticket.id) {
            console.error(
                `warning: ${ticket.path} is named ${stem}.md but carries id ${ticket.id}`
            );
        }
    }
}

function firstHeading(text: string): string | undefined {
    return HEADING.exec(text)?.groups?.title.trim();
}

/**
 * Path relative to the working directory, or absolute when the file sits outside it.
 */
function displayPath(file: string): string {
    const relativePath = path.relative(process.cwd(), file);
    return relativePath.startsWith('..') ? file : relativePath;
}

function toPosix(filePath: string): string {
    return filePath.replaceAll('\\', '/');
}
