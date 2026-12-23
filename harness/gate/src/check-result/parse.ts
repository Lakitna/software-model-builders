/**
The text half of `check-result`: read a ticket's `## Result` sections and the paths, citations and
ids a Result (or a `## Work` list) names. Pure and I/O-free, so `analyse.ts` can classify from the
parsed text and `collect.ts` can assemble a context without a second parser.
*/
import type { GateRecord } from '../gate-record';
import { MARKER as IDENTIFIER } from '../ids';

/**
A parsed `## Result — <stamp>` section and its `### ` subsections, or `{ found: false }` when the
ticket has none.
*/
export interface ParsedResult {
    readonly found: boolean;
    readonly stamp?: string;
    readonly body?: string;
    readonly sections?: Map<string, string>;
}

/**
One `tmp/gate/<id>/<gate>.exit.json` record and the path it was read from. The record is the shared
`GateRecord` as a partial view: `check-result` tolerates a malformed record as absent evidence, so it
never imposes the strict reader's field set.
*/
export interface GateRecordEntry {
    readonly gate?: string;
    readonly path?: string;
    readonly record: Partial<GateRecord>;
}

/**
The context fields the path-set derivations read.
*/
export interface PathContext {
    readonly ticketBody: string;
    readonly changed: readonly string[];
    readonly records?: readonly GateRecordEntry[];
}

export const linesOf = (text: string): string[] => text.split(/\r?\n/u);

export const normalizePath = (value: string): string =>
    value.replaceAll('\\', '/').replace(/^\.\//u, '');

/**
A full repo-relative path with a file extension the tickets cite. The leading-dot segment is why the
first group allows `.` and the ticket's `.opencode/agents/...` is read as one path.
*/
const PATH_TOKEN =
    /(?<path>(?:\.{1,2}\/)?(?:[\w.-]+\/)+[\w.-]+\.(?:json|tsx|mjs|ya?ml|html|css|txt|js|ts|md|tmpl))/gu;
const ROOT_FILE = /\b(?:package\.json|RISKS\.md|REQUIREMENTS\.md|tsconfig\.json)\b/gu;
const BARE_FILE =
    /(?<![\w./-])(?<name>[\w-]+\.(?:mjs|js|ts|tsx|md|json|css|ya?ml|html|txt|tmpl))(?![\w./-])/gu;
const CITATION = /(?<![.\w:/-])(?<path>(?:[.\w-]+\/)*[.\w-]+\.[a-z]+):(?<line>\d+)/gu;

/**
The latest `## Result — <stamp>` section of a ticket body, sliced at the next `## ` heading, with its
`### ` subsections. A ticket without one is `{ found: false }`, never an empty pass.
*/
export const parseResult = (body: string): ParsedResult => {
    const lines = linesOf(body);
    const start = lines.findLastIndex((line) => line.startsWith('## Result — '));
    if (start === -1) {
        return { found: false };
    }
    const sections = new Map<string, string[]>();
    let current: string | undefined;
    const rest = lines.slice(start + 1);
    const nextHeading = rest.findIndex((line) => line.startsWith('## '));
    const end = nextHeading === -1 ? rest.length : nextHeading;
    for (const line of rest.slice(0, end)) {
        if (line.startsWith('### ')) {
            current = line.slice(4).trim();
            sections.set(current, []);
        } else if (current !== undefined) {
            const section = sections.get(current);
            if (section !== undefined) {
                section.push(line);
            }
        }
    }
    return {
        found: true,
        stamp: lines[start].slice('## Result — '.length).trim(),
        body: lines.slice(start, start + 1 + end).join('\n'),
        sections: new Map([...sections].map(([name, content]) => [name, content.join('\n')])),
    };
};

/**
The text under one `## <heading>` of the ticket body, up to the next `## ` heading.
*/
export const topSection = (body: string, heading: string): string | undefined => {
    const lines = linesOf(body);
    const start = lines.findIndex((line) => line.trimEnd() === heading);
    if (start === -1) {
        return;
    }
    const end = lines.findIndex((line, index) => index > start && line.startsWith('## '));
    return lines.slice(start + 1, end === -1 ? lines.length : end).join('\n');
};

const addPath = (paths: Set<string>, value: string): void => {
    const candidate = normalizePath(value.trim());
    if (
        candidate !== '' &&
        !candidate.startsWith('/') &&
        !candidate.startsWith('http') &&
        !candidate.startsWith('tmp/') &&
        !candidate.startsWith('dist/') &&
        !candidate.startsWith('node_modules/')
    ) {
        paths.add(candidate);
    }
};

/**
Every full path in a block of prose — the `## Work` edit targets, a Result citation.
*/
const extractPaths = (text: string): Set<string> => {
    const paths = new Set<string>();
    const spans: { start: number; end: number }[] = [];
    for (const match of text.matchAll(PATH_TOKEN)) {
        const { groups } = match;
        addPath(paths, groups === undefined ? '' : groups.path);
        spans.push({ start: match.index, end: match.index + match[0].length });
    }
    for (const match of text.matchAll(ROOT_FILE)) {
        // A root name inside a full path is the same claim, not a second one, so only a standalone
        // bare root name (`RISKS.md`) is added.
        if (spans.some((span) => match.index >= span.start && match.index < span.end)) {
            continue;
        }
        addPath(paths, match[0]);
    }
    return paths;
};

/**
A historical blob a `git show`/`git diff` names by `<rev>:<path>` — `HEAD`, `HEAD~1` or a hex
abbreviation, optionally with `^`/`~` suffixes, at the repo root or nested. No Work step edits a
committed blob, so this span is a read.
*/
const GIT_OBJECT = /\b(?:[0-9a-f]{7,40}|HEAD)(?:[\^~]\d*)*:(?:[.\w-]+\/)*[.\w-]+\.[a-z]+/gu;

/**
The `## Work` edit targets: full paths plus the bare file names the Work list writes
(`developer.md`); a bare name is resolved against the tree later, because it can be ambiguous. A
Work `path:line` citation or `<rev>:<path>` object reference names a file the step reads, not writes,
so both spans are stripped first, as a Result citation already is in `claimPathsOf`.
*/
export const extractPathTokens = (text: string): Set<string> => {
    const written = text.replaceAll(CITATION, ' ').replaceAll(GIT_OBJECT, ' ');
    const tokens = extractPaths(written);
    for (const match of written.matchAll(BARE_FILE)) {
        const { groups } = match;
        tokens.add(groups === undefined ? '' : groups.name);
    }
    return tokens;
};

/**
The paths a `### Changed` section claims: the `git status --short` block (` M path`, `?? path`,
`R  old -> new`) and the path that opens each bullet (`` - `path` — … ``). A path quoted later in a
bullet's prose is a reference, not a claim, so it is not read as a changed file.
*/
export const extractChangedPaths = (sectionText: string): Set<string> => {
    const paths = new Set<string>();
    for (const line of linesOf(sectionText)) {
        const status = /^\s*[MADRCU?!]{1,2}\s+(?<tail>.+)$/u.exec(line);
        if (status !== null) {
            const tail = status.groups === undefined ? '' : status.groups.tail;
            addPath(paths, tail.split(' -> ').at(-1) ?? '');
        }
        const bullet = /^\s*[-*]\s+`(?<value>[^`]+)`/u.exec(line);
        if (bullet === null) {
            continue;
        }
        const bulletPaths = extractPaths(bullet.groups === undefined ? '' : bullet.groups.value);
        for (const token of bulletPaths) {
            addPath(paths, token);
        }
    }
    return paths;
};

/**
Every `path:line` a Result cites. The file and line are resolved by the caller; the script checks
that they exist, not that the prose beside them is true.
*/
export const extractCitations = (text: string): { path: string; line: number }[] =>
    Array.from(text.matchAll(CITATION), (match) => {
        const { groups } = match;
        return {
            path: normalizePath(groups === undefined ? '' : groups.path),
            line: Number(groups === undefined ? 0 : groups.line),
        };
    });

/**
Every `RISK-*`/`REQ-*` id a Result cites.
*/
export const extractIdentifiers = (text: string): Set<string> =>
    new Set(Array.from(text.matchAll(IDENTIFIER), (match) => match[0]));

export const checklistItems = (sectionText: string): string[] =>
    linesOf(sectionText)
        .map((line) => {
            const match = /^\s*[-*]\s+(?<item>.+)$/u.exec(line);
            const groups = match === null ? undefined : match.groups;
            return groups === undefined ? undefined : groups.item;
        })
        .filter((item): item is string => item !== undefined);

export const trackedPathsOf = (records: readonly GateRecordEntry[]): Set<string> =>
    new Set(records.flatMap(({ record }) => Object.keys(record.treePaths ?? {})));

/**
The ticket's write set: `## Work` edit targets ∪ `### Changed` claims ∪ Result `path:line` paths.
`## Read first` is deliberately absent — a file read is not a file written. The citation paths are
for the drift baseline only; a claim is `## Work` ∪ `### Changed` (see `claimPathsOf`).
*/
export const ticketPathsOf = (context: PathContext, result: ParsedResult): Set<string> => {
    const changed = new Set(context.changed.map((value) => normalizePath(value)));
    const tracked = trackedPathsOf(context.records ?? []);
    const candidates = changed.union(tracked);
    const work = topSection(context.ticketBody, '## Work') ?? '';
    const changedText = result.found
        ? ((result.sections === undefined ? undefined : result.sections.get('Changed')) ?? '')
        : '';
    const tokens = new Set([...extractPathTokens(work), ...extractChangedPaths(changedText)]);
    if (result.found) {
        const citations = extractCitations(result.body ?? '');
        for (const citation of citations) {
            if (citation.path.includes('/')) {
                tokens.add(citation.path);
            }
        }
    }
    return resolveTokens(tokens, candidates);
};

/**
The ticket's claim set: `## Work` edit targets ∪ `### Changed` claims. A Result `path:line` is a
reference, not a write, so a cited but unchanged file is never an unclaimed change.
*/
export const claimPathsOf = (context: PathContext, result: ParsedResult): Set<string> => {
    const changed = new Set(context.changed.map((value) => normalizePath(value)));
    const tracked = trackedPathsOf(context.records ?? []);
    const candidates = changed.union(tracked);
    const work = topSection(context.ticketBody, '## Work') ?? '';
    const changedText = result.found
        ? ((result.sections === undefined ? undefined : result.sections.get('Changed')) ?? '')
        : '';
    const tokens = new Set([...extractPathTokens(work), ...extractChangedPaths(changedText)]);
    return resolveTokens(tokens, candidates);
};

/**
The ticket's `## Work` edit targets resolved against `candidates`: the declared delta the `test`
gate scopes its selection input to and `check-result` recomputes the closure from.
*/
export const workPathsOf = (body: string, candidates: ReadonlySet<string>): Set<string> => {
    const work = topSection(body, '## Work') ?? '';
    return resolveTokens(extractPathTokens(work), candidates);
};

/**
Resolve each token to a repo-relative path: a full path is kept, and a bare file name that is itself
a changed/tracked candidate resolves to that exact path first. Only then does the unique-basename
rule apply, because a token equal to a candidate is already a complete repo-relative path.
*/
const resolveTokens = (tokens: Set<string>, candidates: ReadonlySet<string>): Set<string> => {
    const resolved = new Set<string>();
    for (const token of tokens) {
        if (token.includes('/')) {
            resolved.add(token);
            continue;
        }
        if (candidates.has(token)) {
            resolved.add(token);
            continue;
        }
        const matches = [...candidates].filter((candidate) => candidate.endsWith(`/${token}`));
        if (matches.length === 1) {
            resolved.add(matches[0]);
        }
    }
    return resolved;
};
