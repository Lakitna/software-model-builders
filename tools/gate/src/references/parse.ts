/**
Parse the three pointer shapes an agent or skill definition may carry.

A reference is a `path:line`/`path:from-to`, a `§` heading path, or a `step N`/`steps N-M`.
Only lines outside a fenced block are read: a fenced example is not a heading or a step, exactly as
the board's section readers treat it. The regexes and the parsed shapes moved verbatim from the
skill-era `lint-references.mjs` into `tools/gate` (`verify-references`), so a finding reads the same as
before.
*/
export interface Heading {
    readonly level: number;
    readonly text: string;
    readonly line: number;
}

export interface Document {
    readonly headings: readonly Heading[];
    readonly lines: readonly string[];
    readonly steps: ReadonlySet<number>;
    readonly text: string;
}

export interface PathReference {
    readonly kind: 'path';
    readonly line: number;
    readonly target: string;
    readonly start: number;
    readonly end: number | undefined;
    readonly index: number;
}

export interface StepReference {
    readonly kind: 'step';
    readonly line: number;
    readonly qualifier: string | undefined;
    readonly start: number;
    readonly end: number | undefined;
    readonly index: number;
}

export interface AnchorReference {
    readonly kind: 'anchor';
    readonly line: number;
    readonly qualifier: string | undefined;
    readonly anchor: string;
    readonly quoted: boolean;
    readonly index: number;
}

export type Reference = PathReference | StepReference | AnchorReference;

// The qualifier before a `step`/`§` reference is the last markdown file named on the line.
const MARKDOWN_FILE = /[\w./-]+\.md/gu;
const STEP_REFERENCE = /\bsteps?\s+(?<start>\d+)(?:\s*[–-]\s*(?<end>\d+))?/giu;
const SECTION_REFERENCE = /§\s*(?:"(?<quoted>[^"]{1,300})"|(?<plain>[^\n"]+))/gu;
// A line reference only points at a file shape the repo has, so a clock or a version is not a match.
const PATH_LINE =
    /(?<![\w./\\-])(?<path>(?:[\w.-]+\/)*[\w.-]+\.(?:md|mjs|cjs|js|jsx|ts|tsx|json|jsonc|ya?ml|css|html|txt)):(?<start>\d+)(?:-(?<end>\d+))?(?!\d)/gu;

// A fenced example is not a heading or a step, exactly as the board's section readers treat it.
const FENCE = /^\s{0,3}(?<marker>`{3,}|~{3,})/u;
const FENCE_END = /^\s{0,3}(?<marker>`{3,}|~{3,})\s*$/u;

/**
Whether each line sits inside a fenced block, index-aligned with `text.split(/\r?\n/u)`. The fence
markers and the lines between them are inside; the surrounding prose is not.
*/
export function fencedLineMask(text: string): boolean[] {
    const mask: boolean[] = [];
    let fence: string | undefined;
    for (const line of text.split(/\r?\n/u)) {
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        const marker = FENCE.exec(line)?.groups?.marker;
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        const end = FENCE_END.exec(line)?.groups?.marker;
        if (fence === undefined && marker === undefined) {
            mask.push(false);
        } else if (fence === undefined) {
            fence = marker;
            mask.push(true);
        } else {
            mask.push(true);
            if (end !== undefined && end.startsWith(fence[0]) && end.length >= fence.length) {
                fence = undefined;
            }
        }
    }
    return mask;
}

/**
The document's lines, its unfenced headings with their level, and the set of numbered steps it
carries. A fenced example is not a heading or a step, exactly as the board's section readers treat
it.
*/
export function parseDocument(text: string): Document {
    const lines = text.split(/\r?\n/u);
    const fenced = fencedLineMask(text);
    const headings: Heading[] = [];
    const steps = new Set<number>();
    for (const [index, line] of lines.entries()) {
        if (fenced.at(index) === true) {
            continue;
        }
        const heading = /^(?<marks>#{1,6})\s+(?<text>.+?)\s*$/u.exec(line);
        const lead =
            heading === null ? /^(?:[-*+]\s+)?\*\*(?<text>.+?)\*\*/u.exec(line) : undefined;
        const wrapped =
            heading === null && lead === null ? wrappedBoldLead(lines, fenced, index) : undefined;
        if (heading !== null) {
            headings.push({
                // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
                level: heading.groups?.marks.length ?? 0,
                // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
                text: heading.groups?.text ?? '',
                line: index + 1,
            });
        } else if (lead !== null && lead !== undefined) {
            // A bold lead-in (paragraph or list item) is how `agent_memory/` marks a section it does not give a `##`.
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            headings.push({ level: 7, text: lead.groups?.text ?? '', line: index + 1 });
        } else if (wrapped !== undefined) {
            // The same lead-in whose opening `**` closes on a later line: a long name wraps.
            headings.push({ level: 7, text: wrapped, line: index + 1 });
        }
        const step = /^\s*(?<number>\d+)\.\s+\S/u.exec(line);
        if (step !== null) {
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            steps.add(Number(step.groups?.number));
        }
    }
    return { headings, lines, steps, text };
}

// A bold lead-in opens with `**` at the line start, after at most a list marker. No leading `\s*`:
// that would anchor an indented continuation line, which is not a section lead.
const BOLD_LEAD_OPEN = /^(?:[-*+]\s+)?\*\*(?<text>[^\n]*)$/u;

/**
The text of a bold lead-in whose opening `**` has no closing `**` on its line, so the name wraps to
a later line: read forward to the line that closes the bold and join the parts. A blank line or a
fenced line ends it without a heading, and the indented continuation line the opener cannot match is
never a lead.
*/
function wrappedBoldLead(
    lines: readonly string[],
    fenced: readonly boolean[],
    index: number
): string | undefined {
    const start = BOLD_LEAD_OPEN.exec(lines[index] ?? '');
    if (start === null) {
        return undefined;
    }
    const rest = start.groups === undefined ? '' : start.groups.text;
    if (rest.includes('**')) {
        // The opening `**` is closed on its own line; the same-line match already holds it.
        return undefined;
    }
    const parts = [rest];
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
        const next = lines[cursor] ?? '';
        if (fenced.at(cursor) === true || next.trim() === '') {
            return undefined;
        }
        const closing = next.indexOf('**');
        if (closing !== -1) {
            parts.push(next.slice(0, closing));
            return parts.join(' ').trim();
        }
        parts.push(next);
    }
    return undefined;
}

/**
Every pointer on an unfenced line, with its line number. A quoted `§` anchor may wrap: the anchor
is the text between its quotes, so a heading split over two lines still resolves.
*/
export function referencesIn(text: string): Reference[] {
    const fenced = fencedLineMask(text);
    const references = [
        ...pathReferences(text, fenced),
        ...stepReferences(text, fenced),
        ...anchorReferences(text, fenced),
    ];
    return references.toSorted((a, b) => a.index - b.index);
}

function pathReferences(text: string, fenced: readonly boolean[]): Reference[] {
    const references: Reference[] = [];
    for (const match of text.matchAll(PATH_LINE)) {
        const line = lineAt(text, match.index);
        if (fenced.at(line - 1) === true) {
            continue;
        }
        references.push({
            kind: 'path',
            line,
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            target: match.groups?.path ?? '',
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            start: Number(match.groups?.start),
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            end: match.groups?.end === undefined ? undefined : Number(match.groups.end),
            index: match.index,
        });
    }
    return references;
}

function stepReferences(text: string, fenced: readonly boolean[]): Reference[] {
    const references: Reference[] = [];
    for (const match of text.matchAll(STEP_REFERENCE)) {
        const line = lineAt(text, match.index);
        if (fenced.at(line - 1) === true) {
            continue;
        }
        references.push({
            kind: 'step',
            line,
            qualifier: qualifierBefore(text, match.index),
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            start: Number(match.groups?.start),
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            end: match.groups?.end === undefined ? undefined : Number(match.groups.end),
            index: match.index,
        });
    }
    return references;
}

function anchorReferences(text: string, fenced: readonly boolean[]): Reference[] {
    const references: Reference[] = [];
    for (const match of text.matchAll(SECTION_REFERENCE)) {
        const line = lineAt(text, match.index);
        if (fenced.at(line - 1) === true) {
            continue;
        }
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        const quoted = match.groups?.quoted;
        const anchor =
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            quoted === undefined ? plainAnchor(match.groups?.plain ?? '') : quoted.trim();
        if (anchor === '') {
            continue;
        }
        references.push({
            kind: 'anchor',
            line,
            qualifier: qualifierBefore(text, match.index),
            anchor,
            quoted: quoted !== undefined,
            index: match.index,
        });
    }
    return references;
}

/**
An unquoted anchor runs to the end of the line, so cut the prose that follows it: a semicolon, a
close paren, a comma or a dash ends the heading name, and a trailing period is punctuation.
*/
export function plainAnchor(text: string): string {
    return text
        .replaceAll(/\s*[;)].*$/gu, '')
        .replaceAll(/,\s.*$/gu, '')
        .replaceAll(/\s+[–—-]{1,2}\s+.*$/gu, '')
        .replaceAll(/\s+\([^)]*\)\s*$/gu, '')
        .trim()
        .replaceAll(/[.:]+$/gu, '')
        .trim();
}

/**
The last markdown file named before `index` on its line, or `undefined` when the pointer has no
qualifier and resolves in its own file.
*/
export function qualifierBefore(text: string, index: number): string | undefined {
    const start = text.lastIndexOf('\n', index - 1) + 1;
    const prefix = text.slice(start, index);
    const last = prefix.matchAll(MARKDOWN_FILE).toArray().at(-1);
    return last === undefined ? undefined : last[0];
}

function lineAt(text: string, index: number): number {
    let line = 1;
    for (let position = 0; position < index; position += 1) {
        if (text[position] === '\n') {
            line += 1;
        }
    }
    return line;
}
