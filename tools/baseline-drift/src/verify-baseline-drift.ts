/**
Fail the gate when a committed visual baseline moved without an intentional reseed.

The one invocation is `agent_memory/tests.md`'s ("The baseline-drift check ends in a file segment"),
the wildcarded baseline pathspec on `git status --short`. A wildcarded pathspec must end in
`/*` or `/**`, or it matches no tracked file and a moved baseline prints nothing. Any printed path
means a baseline moved; unless `GATE_BASELINE_RESEED=1` is set, that is exit 1, because a
behaviour-preserving change that moves pixels has failed whatever the tests say. With the explicit
flag — the only reseed signal, never an inference from the diff — the moved paths are listed and the
gate passes.

A moved baseline is ticket-owned unless another live ticket claims the exact repo-relative path in
its `## Work` or `### Changed` section; sibling-owned lines are logged as ignored and excluded from
the drift decision. `GATE_TICKET` names the gated ticket, and unset, empty or `'owner'` keeps the
old fail-closed check where every moved line is ticket-owned.

Usage: pnpm verify:baselines
       GATE_BASELINE_RESEED=1 pnpm verify:baselines
*/
import { readdirSync, readFileSync, type Dirent } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { readGitExact } from '@repo/harness-workspace-state';

export const RESEED_VARIABLE = 'GATE_BASELINE_RESEED';

/**
The pathspec from `agent_memory/tests.md`, passed to git as one argument (git expands the
wildcards, not the shell), so the trailing `/**` that reaches the committed PNGs is preserved.
*/
export const PATHSPEC = 'apps/*/tests/e2e/__screenshots__/**';

interface BaselineDrift {
    readonly exitCode: number;
    readonly moved: readonly string[];
    readonly reseeded: boolean;
}

/**
Decide the task's exit from `git status --short` output and the environment. Pure so
`tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` can pin both branches without moving a real
baseline; `environment` defaults to the process's so the script and the test read one signal.
*/
export const evaluateBaselineDrift = (
    statusOutput: string,
    environment: NodeJS.ProcessEnv = process.env
): BaselineDrift => {
    const moved = statusOutput
        .split('\n')
        .map((line) => line.trimEnd())
        .filter((line) => line !== '');
    if (moved.length === 0) {
        return { exitCode: 0, moved, reseeded: false };
    }
    const isReseeded = environment[RESEED_VARIABLE] === '1';
    return { exitCode: isReseeded ? 0 : 1, moved, reseeded: isReseeded };
};

export interface TicketDriftSource {
    readonly id: string;
    readonly body: string;
}

export interface SiblingDriftSplit {
    readonly ownStatus: string;
    readonly siblingLines: readonly string[];
}

const WORK_HEADING = /^## Work\s*$/u;
const WORK_END = /^#{1,2}\s/u;
const CHANGED_HEADING = /^### Changed\s*$/u;
const CHANGED_END = /^#{1,3}\s/u;
const PATH_TOKEN = /[A-Za-z0-9_.@-]+(?:\/[A-Za-z0-9_.@-]+)+/gu;

const sectionsOf = (body: string, heading: RegExp, stop: RegExp): string[] => {
    const sections: string[] = [];
    let capture: string[] | undefined;
    const flush = (): void => {
        if (capture !== undefined) {
            sections.push(capture.join('\n'));
            capture = undefined;
        }
    };
    for (const line of body.split('\n')) {
        if (heading.test(line)) {
            flush();
            capture = [];
            continue;
        }
        if (capture !== undefined && stop.test(line)) {
            flush();
            continue;
        }
        if (capture !== undefined) {
            capture.push(line);
        }
    }
    flush();
    return sections;
};

const claimedPaths = (body: string): Set<string> => {
    const paths = new Set<string>();
    const texts = [
        ...sectionsOf(body, WORK_HEADING, WORK_END),
        ...sectionsOf(body, CHANGED_HEADING, CHANGED_END),
    ];
    for (const text of texts) {
        for (const match of text.matchAll(PATH_TOKEN)) {
            paths.add(match[0]);
        }
    }
    return paths;
};

/**
Split `git status --short` output into the gated ticket's own moved lines and lines another live
ticket claims by naming the exact repo-relative path in its `## Work` or `### Changed` section.
An unset, empty or `'owner'` ticket id keeps every line ticket-owned so the check stays fail-closed.
*/
export const splitSiblingDrift = (
    statusOutput: string,
    ticketId: string | undefined,
    tickets: readonly TicketDriftSource[]
): SiblingDriftSplit => {
    const lines = statusOutput
        .split('\n')
        .map((line) => line.trimEnd())
        .filter((line) => line !== '');
    const ticketOwnsAll = ticketId === undefined || ticketId === '' || ticketId === 'owner';
    const siblingPaths = new Set<string>();
    if (!ticketOwnsAll) {
        for (const ticket of tickets) {
            if (ticket.id === ticketId) {
                continue;
            }
            for (const claimed of claimedPaths(ticket.body)) {
                siblingPaths.add(claimed);
            }
        }
    }
    const ownLines: string[] = [];
    const siblingLines: string[] = [];
    for (const line of lines) {
        if (!ticketOwnsAll && siblingPaths.has(line.slice(3))) {
            siblingLines.push(line);
        } else {
            ownLines.push(line);
        }
    }
    return { ownStatus: ownLines.join('\n'), siblingLines };
};

/**
Read every live ticket body from the board's top-level `.devtool/features/` markdown files; the
`done/` and `archived/` subdirectories are directories and are skipped. Exported so
`tools/baseline-drift/tests/unit/verify-baseline-drift.test.ts` can pin that boundary and the
missing-board empty list directly.
*/
export const readLiveTickets = (root: string): TicketDriftSource[] => {
    const directory = path.join(root, '.devtool', 'features');
    let entries: Dirent[];
    try {
        entries = readdirSync(directory, { withFileTypes: true });
    } catch {
        return [];
    }
    const tickets: TicketDriftSource[] = [];
    for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith('.md') || entry.name.length <= 3) {
            continue;
        }
        try {
            const body = readFileSync(path.join(directory, entry.name), 'utf8');
            tickets.push({ id: entry.name.slice(0, -3), body });
        } catch {
            // A missing directory or unreadable file yields no sibling claim, so the check stays fail-closed.
        }
    }
    return tickets;
};

const readStatus = (): string => readGitExact(['status', '--short', '--', PATHSPEC]);

const main = (): void => {
    const ticketId = process.env.GATE_TICKET;
    const tickets = readLiveTickets(process.cwd());
    const { ownStatus, siblingLines } = splitSiblingDrift(readStatus(), ticketId, tickets);
    const { exitCode, moved, reseeded } = evaluateBaselineDrift(ownStatus);
    for (const line of moved) {
        console.log(line);
    }
    for (const line of siblingLines) {
        console.log(`${line} (claimed by another live ticket; ignored)`);
    }
    if (!reseeded && moved.length > 0) {
        console.error(
            `\n${String(moved.length)} baseline path(s) moved; reseed only if this ticket intends it (${RESEED_VARIABLE}=1).`
        );
    }
    process.exitCode = exitCode;
};

// A module import must not run the gate; only the entry point does.
const entry = process.argv.at(1);
if (entry !== undefined && pathToFileURL(entry).href === import.meta.url) {
    main();
}
