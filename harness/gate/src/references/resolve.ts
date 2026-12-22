/**
Resolve a parsed pointer against the target file.

A target that cannot be found is its own reason; a bare reference resolves in the scanned file. The
path, step and anchor resolvers — and the anchor helpers — moved verbatim from the skill-era
`lint-references.mjs` into `harness/gate` (`verify-references`), so a finding reads and sorts the same
as before.
*/
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { parseDocument } from './parse';
import type {
    AnchorReference,
    Document,
    Heading,
    PathReference,
    Reference,
    StepReference,
} from './parse';

export interface Finding {
    readonly file: string;
    readonly line: number;
    readonly target: string;
    readonly reason: string;
}

const AGENTS_DIRECTORY = path.join('.opencode', 'agents');

// Parsed targets are read once per absolute path; a file is a target for every scanned file that
// cites it. The absolute key keeps two fixture roots from sharing a stale document in-process.
const documentCache = new Map<string, Document | undefined>();

/**
`undefined` when the pointer resolves, otherwise the finding. A target file that cannot be found is
its own reason; a bare reference resolves in the scanned file.
*/
export function resolveReference(
    root: string,
    file: string,
    reference: Reference
): Finding | undefined {
    const qualifier = reference.kind === 'path' ? reference.target : reference.qualifier;
    const target = qualifier === undefined ? file : resolveTarget(root, qualifier, file);
    if (target === undefined) {
        return finding(file, reference.line, qualifier ?? file, 'target file not found');
    }

    const document = documentAt(root, target);
    if (document === undefined) {
        return finding(file, reference.line, target, 'target file not found');
    }

    if (reference.kind === 'path') {
        return resolvePathReference(file, reference, target, document);
    }
    return reference.kind === 'step'
        ? resolveStepReference(file, reference, target, document)
        : resolveAnchorReference(file, reference, target, document);
}

function resolvePathReference(
    file: string,
    reference: PathReference,
    target: string,
    document: Document
): Finding | undefined {
    const end = reference.end ?? reference.start;
    const lastLine = document.lines.length;
    return reference.start < 1 || end > lastLine
        ? finding(
              file,
              reference.line,
              `${target}:${String(reference.start)}${reference.end === undefined ? '' : `-${String(reference.end)}`}`,
              `line ${String(reference.start)}${reference.end === undefined ? '' : `-${String(reference.end)}`} is outside ${target} (${String(lastLine)} lines)`
          )
        : undefined;
}

/**
A `step N` is checked only when the target still numbers its steps; a file that uses bullets is a
different shape, not a stale pointer. A number the target does not carry is the finding.
*/
function resolveStepReference(
    file: string,
    reference: StepReference,
    target: string,
    document: Document
): Finding | undefined {
    if (document.steps.size === 0) {
        return;
    }
    const numbers = [reference.start, reference.end].filter(
        (number) => number !== undefined && !document.steps.has(number)
    );
    return numbers.length === 0
        ? undefined
        : finding(
              file,
              reference.line,
              target,
              `step ${numbers.join(' and ')} is not a numbered step in ${target}`
          );
}

function resolveAnchorReference(
    file: string,
    reference: AnchorReference,
    target: string,
    document: Document
): Finding | undefined {
    return isAnchorResolvedOrPrefix(document, reference.anchor, reference.quoted)
        ? undefined
        : finding(
              file,
              reference.line,
              target,
              `anchor "${reference.anchor}" not found in ${target}`
          );
}

/**
An unquoted anchor runs to the end of its line, so the prose after the heading name is still in the
span; drop trailing words from the final segment until the remaining text resolves. Only the last
segment is trimmed: an earlier segment may never be dropped, so a stale child cannot fall back to
its parent. A quoted anchor is exact: its quotes delimit the name, so a miss is a finding.
*/
function isAnchorResolvedOrPrefix(document: Document, anchor: string, isQuoted: boolean): boolean {
    if (isAnchorResolved(document, anchor)) {
        return true;
    }
    if (isQuoted) {
        return false;
    }
    const segments = anchorSegments(anchor);
    if (segments.length === 0) {
        return true;
    }
    const last = segments.length - 1;
    const words = segments[last].split(/\s+/u);
    for (let end = words.length - 1; end >= 1; end -= 1) {
        const candidate = [...segments.slice(0, last), words.slice(0, end).join(' ')].join(' › ');
        if (isAnchorResolvedWholeWord(document, candidate)) {
            return true;
        }
    }
    return false;
}

function anchorSegments(anchor: string): string[] {
    return anchor
        .split('›')
        .map((segment) => segment.trim())
        .filter((segment) => segment !== '');
}

/**
A trimmed candidate must match whole words: a trailing word cut through a heading's own word (a
stale `specification` against `spec`) is not prose after the name, so it does not resolve. A heading
may still carry a suffix the candidate omits when the suffix starts with punctuation (a date, a
colon and a clause).
*/
function isAnchorResolvedWholeWord(document: Document, anchor: string): boolean {
    const segments = anchorSegments(anchor);
    let from = 0;
    let parentLevel = 0;
    for (const segment of segments) {
        const match = findHeading(
            document.headings,
            segment,
            from,
            parentLevel,
            isHeadingMatchedWholeWord
        );
        if (match === -1) {
            return false;
        }
        from = match + 1;
        parentLevel = document.headings[match].level;
    }
    return true;
}

function isHeadingMatchedWholeWord(headingText: string, segment: string): boolean {
    const heading = normalizeHeading(headingText);
    const wanted = normalizeHeading(segment);
    return (
        heading === wanted ||
        (heading.startsWith(wanted) && /^\s*[^\p{L}\p{N}\s]/u.test(heading.slice(wanted.length)))
    );
}

/**
A heading path resolves when its first segment matches a heading and every later segment matches a
heading nested under the previous one. A heading may carry a suffix the anchor omits (a date, a
colon and a clause), so the heading text only has to start with the segment.
*/
function isAnchorResolved(document: Document, anchor: string): boolean {
    const segments = anchor
        .split('›')
        .map((segment) => segment.trim())
        .filter((segment) => segment !== '');
    if (segments.length === 0) {
        return true;
    }

    let from = 0;
    let parentLevel = 0;
    for (const segment of segments) {
        const match = findHeading(document.headings, segment, from, parentLevel);
        if (match === -1) {
            return false;
        }
        from = match + 1;
        parentLevel = document.headings[match].level;
    }
    return true;
}

function findHeading(
    headings: readonly Heading[],
    segment: string,
    from: number,
    parentLevel: number,
    isMatch: (headingText: string, segment: string) => boolean = isHeadingMatch
): number {
    for (let index = from; index < headings.length; index += 1) {
        const heading = headings[index];
        if (heading.level <= parentLevel) {
            return -1;
        }
        if (isMatch(heading.text, segment)) {
            return index;
        }
    }
    return -1;
}

function isHeadingMatch(headingText: string, segment: string): boolean {
    return normalizeHeading(headingText).startsWith(normalizeHeading(segment));
}

/**
Heading and anchor comparison ignores the markdown that decorates a name (backticks, emphasis,
quotes), collapses whitespace and drops trailing punctuation.
*/
function normalizeHeading(text: string): string {
    return text
        .replaceAll(/[`*]/gu, '')
        .replaceAll(/\s+/gu, ' ')
        .replaceAll(/^["'“”]+|["'“”]+$/gu, '')
        .replaceAll(/[.:;,]+$/gu, '')
        .trim()
        .toLowerCase();
}

export function resolveTarget(
    root: string,
    qualifier: string,
    currentFile: string
): string | undefined {
    const clean = qualifier.replace(/^\.\//u, '');
    const candidates = [
        path.join(root, clean),
        path.join(root, path.dirname(currentFile), clean),
        path.join(root, AGENTS_DIRECTORY, path.basename(clean)),
    ];
    const found = candidates.find((candidate) => existsSync(candidate));
    return found === undefined ? undefined : toPosix(path.relative(root, found));
}

export function documentAt(root: string, relative: string): Document | undefined {
    const key = path.join(root, relative);
    if (!documentCache.has(key)) {
        documentCache.set(key, readDocument(root, relative));
    }
    return documentCache.get(key);
}

function readDocument(root: string, relative: string): Document | undefined {
    let document: Document | undefined;
    try {
        document = parseDocument(readFileSync(path.join(root, relative), 'utf8'));
    } catch {
        // An unreadable target is not a document; the caller reports it as not found.
    }
    return document;
}

function finding(file: string, line: number, target: string, reason: string): Finding {
    return { file, line, target, reason };
}

function toPosix(file: string): string {
    return file.split(path.sep).join('/');
}
