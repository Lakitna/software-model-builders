/**
 * The board model: one frontmatter read path and one serialize path.
 *
 * YAML `key: value` lines only, in the shape the board extension writes: a top-level block between
 * `---` fences, quoted scalars, an inline `[ ... ]` label list and bare `null` for an unset field.
 * The listing and the write commands both read a ticket through `readTicket()` and write it back
 * through `serialize()`, so field order, quoting and the `order`/`null` rules cannot drift.
 */
import { readFileSync } from 'node:fs';

const QUOTES = new Set(['"', "'"]);
export const FRONTMATTER = /^---\r?\n(?<body>[\s\S]*?)\r?\n---\r?\n?/u;
export const FIELD = /^(?<key>[A-Za-z][\w-]*):\s?(?<value>.*)$/u;
/**
 * Canonical field order the extension parses; a field outside this list keeps its own order after
 * these.
 */
export const FIELDS = [
    'id',
    'status',
    'priority',
    'assignee',
    'dueDate',
    'created',
    'modified',
    'completedAt',
    'labels',
    'order',
] as const;
/**
 * Fields whose empty value serialises as bare `null`. `epic` is the board's legacy nullable field,
 * outside `FIELDS`, and unset must stay bare null rather than the string `"null"`.
 */
export const UNSET: ReadonlySet<string> = new Set(['assignee', 'dueDate', 'completedAt', 'epic']);

export interface BoardTicket {
    readonly fields: Map<string, string>;
    readonly body: string;
    readonly filePath: string;
}

/**
 * Reads one ticket file, or `undefined` for a `.md` with no frontmatter block (a stray note, not an
 * error). The body keeps whatever followed the closing fence, so a rewrite is byte-preserving.
 */
export function readTicket(filePath: string): BoardTicket | undefined {
    const text = readFileSync(filePath, 'utf8');
    const fields = parseFrontmatter(text);
    if (fields === undefined) {
        return;
    }

    const match = FRONTMATTER.exec(text);
    const headerLength = match === null ? 0 : match[0].length;
    return { fields, body: text.slice(headerLength), filePath };
}

/**
 * Parses the top-level fields into a Map. A present-but-empty `order` (bare `:`, `null` or `~`) is no
 * key at all, so `compareOrder` sorts it last; a quoted `order: ""` stays the empty string.
 */
export function parseFrontmatter(text: string): Map<string, string> | undefined {
    const match = FRONTMATTER.exec(text);
    const groups = match === null ? undefined : match.groups;
    const body = groups === undefined ? undefined : groups.body;
    if (body === undefined) {
        return;
    }

    const fields = new Map<string, string>();
    for (const line of body.split(/\r?\n/u)) {
        const field = FIELD.exec(line);
        if (field === null) {
            continue;
        }
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        const key = field.groups?.key;
        if (key === undefined) {
            continue;
        }
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        const raw = field.groups?.value.trim() ?? '';
        if (key === 'order' && ['', 'null', '~'].includes(raw)) {
            continue;
        }
        const value = unquote(raw);
        // Bare `null` and "null" both mean unset, so a re-read ticket serialises back to bare null.
        fields.set(key, value === 'null' && UNSET.has(key) ? '' : value);
    }
    return fields;
}

/**
 * Strips one layer of matching single or double quotes.
 */
export function unquote(value: string): string {
    const [first] = value;
    const last = value.at(-1);
    const isQuoted = QUOTES.has(first) && first === last;
    return isQuoted ? value.slice(1, -1) : value;
}

/**
 * Canonical order, double quotes and bare nulls: what the extension parses.
 */
export function serialize(ticket: BoardTicket): string {
    const extra = ticket.fields
        .keys()
        .filter((field) => !(FIELDS as readonly string[]).includes(field))
        .toArray();
    const keys = [...FIELDS.filter((field) => ticket.fields.has(field)), ...extra];
    const lines = keys.map((field) => `${field}: ${format(field, ticket.fields.get(field))}`);
    return `---\n${lines.join('\n')}\n---\n${ticket.body}`;
}

export function format(field: string, value = ''): string {
    if (field === 'labels') {
        return formatLabels(splitLabels(value));
    }
    return value === '' && UNSET.has(field) ? 'null' : JSON.stringify(value);
}

/**
 * The canonical label list, JSON-quoted element by element so a comma or quote inside a label is
 * data: `format` writes it, and any writer that builds the raw field reuses it rather than a plain
 * join, which `splitLabels` would read back as extra labels.
 */
export function formatLabels(labels: readonly string[]): string {
    return `[${labels.map((label) => JSON.stringify(label)).join(', ')}]`;
}

export function splitLabels(value = ''): string[] {
    return splitLabelElements(value.replaceAll(/^\[|\]$/gu, ''))
        .map((label) => decodeLabel(label.trim()))
        .filter((label) => label.length > 0);
}

/**
 * Splits the list body on commas that sit outside a double-quoted element, so `["a,b"]` stays one
 * label: `format` JSON-quotes each label and a comma or quote inside it is data, not a separator.
 */
function splitLabelElements(body: string): string[] {
    const elements: string[] = [];
    let current = '';
    let isQuoted = false;
    let isEscaped = false;
    for (const character of body) {
        if (isEscaped) {
            current += character;
            isEscaped = false;
        } else if (isQuoted && character === '\\') {
            current += character;
            isEscaped = true;
        } else if (character === '"') {
            current += character;
            isQuoted = !isQuoted;
        } else if (character === ',' && !isQuoted) {
            elements.push(current);
            current = '';
        } else {
            current += character;
        }
    }
    elements.push(current);
    return elements;
}

/**
 * Decodes one trimmed element. `format` writes a JSON string, so a fully double-quoted element is
 * parsed as one; every other form (including the legacy `[area:board, size:l]` list) keeps the
 * strip-one-quote-layer behaviour. A malformed quoted element is not dropped.
 */
function decodeLabel(label: string): string {
    if (label.length >= 2 && label.startsWith('"') && label.endsWith('"')) {
        try {
            const parsed: unknown = JSON.parse(label);
            return typeof parsed === 'string' ? parsed : label;
        } catch {
            return unquote(label);
        }
    }
    return unquote(label);
}
