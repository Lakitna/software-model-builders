/**
The ticket's declared delta: the paths named in a ticket's `## Work` section, resolved against the
working tree and used to scope the `test` gate's selection input and the `check-result` closure
recomputation. Whole-tree evidence (`tree`, `treePaths`, `untracked`) and the baseline coverage rule
stay whole-tree. A missing or unreadable ticket body, an empty Work section, or no intersection with
the changed set falls back to the whole changed set unchanged, so selection over-selects, never
under-selects.
*/
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { normalizePath, workPathsOf } from './check-result/parse';

export const BOARD = ['.devtool/features', '.devtool/features/done', '.devtool/features/archived'];

export const findTicketFile = (root: string, ticketId: string): string | undefined => {
    for (const directory of BOARD) {
        const relative = `${directory}/${ticketId}.md`;
        try {
            readFileSync(path.resolve(root, relative), 'utf8');
            return relative;
        } catch {
            // Try the next board location.
        }
    }
};

/**
The ticket file's text through `findTicketFile`, or `undefined` when no readable ticket file exists.
*/
export const readTicketBody = (root: string, ticketId: string): string | undefined => {
    const relative = findTicketFile(root, ticketId);
    if (relative === undefined) {
        return undefined;
    }
    try {
        return readFileSync(path.resolve(root, relative), 'utf8');
    } catch {
        // A file that vanished between the find and the read is no readable ticket body.
    }
};

/**
The changed paths that belong to the ticket's declared Work delta, or the whole `changed` set when
the ticket body is absent, `## Work` resolves no path, or no resolved Work path intersects `changed`.
`candidates` is the tree the bare Work names resolve against (the caller supplies changed plus
tracked paths).
*/
export const ticketScopedChanged = (
    changed: readonly string[],
    candidates: ReadonlySet<string>,
    ticketBody: string | undefined
): string[] => {
    if (ticketBody === undefined) {
        return [...changed];
    }
    const work = workPathsOf(ticketBody, candidates);
    if (work.size === 0) {
        return [...changed];
    }
    const scoped = changed.filter((file) => work.has(normalizePath(file)));
    return scoped.length === 0 ? [...changed] : scoped;
};
