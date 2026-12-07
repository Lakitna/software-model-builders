#!/usr/bin/env node
/**
Agent and skill reference lint.

  node lint-references.mjs [<root>] [--json]

Scans every file matching `.opencode/agents/<name>.md` and `.agents/skills/<name>/SKILL.md` under
`root` (default: the
current directory) for a pointer that no longer resolves:

- `path:line` and `path:from-to` — the path must exist and the line must be inside it.
- `§ Heading` and `§ Parent › Child` — the heading path must exist in the target file. A bold
  lead-in paragraph (`**Name.**`) counts as a heading, because `agent_memory/` uses one where it
  does not give a section a `##`. A reference without a file qualifier resolves in its own file;
  `analyzer.md § Analysis › Write the spec` resolves in that file.
- `step N` and `steps N-M` — the target file must still carry numbered steps and N (and M) must be
  one of them. A file without numbered steps is not a step target, so a reference to it is left
  alone: the file changed shape rather than the pointer going stale.

Only the three known shapes are matched, and only lines outside a fenced block are read; this is a
pointer resolver, not a prose judge. Each finding is one `error:` line naming the scanned file, the
line, the target and the reason, and the run exits 1. `--json` emits one
`{ file, line, target, reason }` row per finding. It never writes.
*/
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const AGENTS_DIRECTORY = path.join('.opencode', 'agents');
const SKILLS_DIRECTORY = path.join('.agents', 'skills');
const SKILL_FILE = 'SKILL.md';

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

// Parsed targets are read once; a file is a target for every scanned file that cites it.
const documentCache = new Map();

const USAGE = `Usage:
  node lint-references.mjs [<root>] [--json]

  <root>     Checkout to scan (default: the current directory)
  --json     Print machine-readable JSON instead of the default text
  -h, --help Show this message

Scans .opencode/agents/<name>.md and .agents/skills/<name>/SKILL.md for a step, § heading or
path:line pointer that no longer resolves. Read-only; exits 1 on a finding.`;

main();

function main() {
    const options = parseArguments(process.argv.slice(2));
    const root = path.resolve(options.root);
    const files = scannedFiles(root);
    if (files.length === 0) {
        fail(`No agent or skill files under ${root}.`);
    }
    printFindings(lintReferences(root, files), options.isJson);
}

function parseArguments(arguments_) {
    const options = { root: '.', isJson: false };

    for (const argument of arguments_) {
        if (argument === '--json') {
            options.isJson = true;
        } else if (argument === '--help' || argument === '-h') {
            console.log(USAGE);
            process.exit(0);
        } else if (argument.startsWith('-')) {
            fail(`Unknown option "${argument}".\n\n${USAGE}`);
        } else if (options.root === '.') {
            options.root = argument;
        } else {
            fail(`Unexpected argument "${argument}".\n\n${USAGE}`);
        }
    }

    return options;
}

/**
One finding per unresolved pointer, in file and line order. The scanned file is the document the
pointer is written in; the target is the file it names.
*/
function lintReferences(root, files) {
    const findings = [];
    for (const file of files) {
        const text = readFileSync(path.join(root, file), 'utf8');
        for (const reference of referencesIn(text)) {
            const found = resolveReference(root, file, reference);
            if (found !== undefined) {
                findings.push(found);
            }
        }
    }
    return findings.toSorted(
        (a, b) =>
            compareStrings(a.file, b.file) ||
            a.line - b.line ||
            compareStrings(a.target, b.target) ||
            compareStrings(a.reason, b.reason)
    );
}

/**
Every agent definition and skill file below `root`, with forward slashes so the report reads the
same on every platform.
*/
function scannedFiles(root) {
    const files = [];
    const agentEntries = readFolder(path.join(root, AGENTS_DIRECTORY));
    for (const entry of agentEntries) {
        if (entry.isFile() && entry.name.endsWith('.md')) {
            files.push(toPosix(path.join(AGENTS_DIRECTORY, entry.name)));
        }
    }
    const skillEntries = readFolder(path.join(root, SKILLS_DIRECTORY));
    for (const entry of skillEntries) {
        if (!entry.isDirectory()) {
            continue;
        }
        const candidate = path.join(SKILLS_DIRECTORY, entry.name, SKILL_FILE);
        if (existsSync(path.join(root, candidate))) {
            files.push(toPosix(candidate));
        }
    }
    return files.toSorted(compareStrings);
}

function readFolder(directory) {
    try {
        return readdirSync(directory, { withFileTypes: true });
    } catch {
        return [];
    }
}

/**
Whether each line sits inside a fenced block, index-aligned with `text.split(/\r?\n/u)`. The fence
markers and the lines between them are inside; the surrounding prose is not.
*/
function fencedLineMask(text) {
    const mask = [];
    let fence;
    for (const line of text.split(/\r?\n/u)) {
        const marker = FENCE.exec(line)?.groups?.marker;
        const end = FENCE_END.exec(line)?.groups?.marker;
        if (fence === undefined && marker === undefined) {
            mask.push(false);
        } else if (fence === undefined) {
            fence = marker;
            mask.push(true);
        } else {
            mask.push(true);
            if (end?.startsWith(fence[0]) && end.length >= fence.length) {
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
function parseDocument(text) {
    const lines = text.split(/\r?\n/u);
    const fenced = fencedLineMask(text);
    const headings = [];
    const steps = new Set();
    for (const [index, line] of lines.entries()) {
        if (fenced.at(index) === true) {
            continue;
        }
        const heading = /^(?<marks>#{1,6})\s+(?<text>.+?)\s*$/u.exec(line);
        const lead = heading === null ? /^\*\*(?<text>.+?)\*\*/u.exec(line) : undefined;
        if (heading !== null) {
            headings.push({
                level: heading.groups.marks.length,
                text: heading.groups.text,
                line: index + 1,
            });
        } else if (lead !== null) {
            // A bold lead-in is how `agent_memory/` marks a section it does not give a `##`.
            headings.push({ level: 7, text: lead.groups.text, line: index + 1 });
        }
        const step = /^\s*(?<number>\d+)\.\s+\S/u.exec(line);
        if (step !== null) {
            steps.add(Number(step.groups.number));
        }
    }
    return { headings, lines, steps, text };
}

/**
Every pointer on an unfenced line, with its line number. A quoted `§` anchor may wrap: the anchor
is the text between its quotes, so a heading split over two lines still resolves.
*/
function referencesIn(text) {
    const references = [];
    const fenced = fencedLineMask(text);

    for (const match of text.matchAll(PATH_LINE)) {
        const line = lineAt(text, match.index);
        if (fenced.at(line - 1) === true) {
            continue;
        }
        references.push({
            kind: 'path',
            line,
            target: match.groups.path,
            start: Number(match.groups.start),
            end: match.groups.end === undefined ? undefined : Number(match.groups.end),
            index: match.index,
        });
    }

    for (const match of text.matchAll(STEP_REFERENCE)) {
        const line = lineAt(text, match.index);
        if (fenced.at(line - 1) === true) {
            continue;
        }
        references.push({
            kind: 'step',
            line,
            qualifier: qualifierBefore(text, match.index),
            start: Number(match.groups.start),
            end: match.groups.end === undefined ? undefined : Number(match.groups.end),
            index: match.index,
        });
    }

    for (const match of text.matchAll(SECTION_REFERENCE)) {
        const line = lineAt(text, match.index);
        if (fenced.at(line - 1) === true) {
            continue;
        }
        const anchor =
            match.groups.quoted === undefined
                ? plainAnchor(match.groups.plain)
                : match.groups.quoted.trim();
        if (anchor === '') {
            continue;
        }
        references.push({
            kind: 'anchor',
            line,
            qualifier: qualifierBefore(text, match.index),
            anchor,
            quoted: match.groups.quoted !== undefined,
            index: match.index,
        });
    }

    return references.toSorted((a, b) => a.index - b.index);
}

/**
An unquoted anchor runs to the end of the line, so cut the prose that follows it: a semicolon, a
close paren, a comma or a dash ends the heading name, and a trailing period is punctuation.
*/
function plainAnchor(text) {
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
function qualifierBefore(text, index) {
    const start = text.lastIndexOf('\n', index - 1) + 1;
    const prefix = text.slice(start, index);
    return prefix.matchAll(MARKDOWN_FILE).toArray().at(-1)?.[0];
}

/**
`undefined` when the pointer resolves, otherwise the finding. A target file that cannot be found is
its own reason; a bare reference resolves in the scanned file.
*/
function resolveReference(root, file, reference) {
    const qualifier = reference.kind === 'path' ? reference.target : reference.qualifier;
    const target = qualifier === undefined ? file : resolveTarget(root, qualifier, file);
    if (target === undefined) {
        return finding(file, reference.line, qualifier, 'target file not found');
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

function resolvePathReference(file, reference, target, document) {
    const end = reference.end ?? reference.start;
    const lastLine = document.lines.length;
    return reference.start < 1 || end > lastLine
        ? finding(
              file,
              reference.line,
              `${target}:${reference.start}${reference.end === undefined ? '' : `-${reference.end}`}`,
              `line ${reference.start}${reference.end === undefined ? '' : `-${reference.end}`} is outside ${target} (${lastLine} lines)`
          )
        : undefined;
}

/**
A `step N` is checked only when the target still numbers its steps; a file that uses bullets is a
different shape, not a stale pointer. A number the target does not carry is the finding.
*/
function resolveStepReference(file, reference, target, document) {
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

function resolveAnchorReference(file, reference, target, document) {
    return anchorResolvesOrPrefix(document, reference.anchor, reference.quoted)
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
function anchorResolvesOrPrefix(document, anchor, quoted) {
    if (anchorResolves(document, anchor)) {
        return true;
    }
    if (quoted) {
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
        if (anchorResolvesWholeWord(document, candidate)) {
            return true;
        }
    }
    return false;
}

function anchorSegments(anchor) {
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
function anchorResolvesWholeWord(document, anchor) {
    const segments = anchorSegments(anchor);
    let from = 0;
    let parentLevel = 0;
    for (const segment of segments) {
        const match = findHeading(
            document.headings,
            segment,
            from,
            parentLevel,
            headingMatchesWholeWord
        );
        if (match === -1) {
            return false;
        }
        from = match + 1;
        parentLevel = document.headings[match].level;
    }
    return true;
}

function headingMatchesWholeWord(headingText, segment) {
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
function anchorResolves(document, anchor) {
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

function findHeading(headings, segment, from, parentLevel, matches = headingMatches) {
    for (let index = from; index < headings.length; index += 1) {
        const heading = headings[index];
        if (heading.level <= parentLevel) {
            return -1;
        }
        if (matches(heading.text, segment)) {
            return index;
        }
    }
    return -1;
}

function headingMatches(headingText, segment) {
    return normalizeHeading(headingText).startsWith(normalizeHeading(segment));
}

/**
Heading and anchor comparison ignores the markdown that decorates a name (backticks, emphasis,
quotes), collapses whitespace and drops trailing punctuation.
*/
function normalizeHeading(text) {
    return text
        .replaceAll(/[`*]/gu, '')
        .replaceAll(/\s+/gu, ' ')
        .replaceAll(/^["'“”]+|["'“”]+$/gu, '')
        .replaceAll(/[.:;,]+$/gu, '')
        .trim()
        .toLowerCase();
}

function resolveTarget(root, qualifier, currentFile) {
    const clean = qualifier.replace(/^\.\//u, '');
    const candidates = [
        path.join(root, clean),
        path.join(root, path.dirname(currentFile), clean),
        path.join(root, AGENTS_DIRECTORY, path.basename(clean)),
    ];
    const found = candidates.find((candidate) => existsSync(candidate));
    return found === undefined ? undefined : toPosix(path.relative(root, found));
}

function documentAt(root, relative) {
    if (!documentCache.has(relative)) {
        documentCache.set(relative, readDocument(root, relative));
    }
    return documentCache.get(relative);
}

function readDocument(root, relative) {
    let document;
    try {
        document = parseDocument(readFileSync(path.join(root, relative), 'utf8'));
    } catch {
        // An unreadable target is not a document; the caller reports it as not found.
    }
    return document;
}

function finding(file, line, target, reason) {
    return { file, line, target, reason };
}

function lineAt(text, index) {
    let line = 1;
    for (let position = 0; position < index; position += 1) {
        if (text[position] === '\n') {
            line += 1;
        }
    }
    return line;
}

function toPosix(file) {
    return file.split(path.sep).join('/');
}

function printFindings(findings, isJson) {
    if (isJson) {
        console.log(JSON.stringify(findings, undefined, 2));
        if (findings.length > 0) {
            process.exitCode = 1;
        }
        return;
    }
    for (const found of findings) {
        console.error(`error: ${found.file}:${found.line}: ${found.target}: ${found.reason}`);
    }
    if (findings.length > 0) {
        process.exit(1);
    }
    console.log('Clean: every step, § heading and path:line pointer resolves.');
}

function compareStrings(a, b) {
    if (a === b) {
        return 0;
    }
    return a < b ? -1 : 1;
}

function fail(message) {
    console.error(message);
    process.exit(1);
}
