/**
 * The coverage-handoff record grammar and body edits shared by the `coverage-handoff` command:
 * the `## Coverage handoff` section reader, the `CH1`/`CH2` id sequence, the append helper and
 * the JSON row shape. A heading or field inside a fenced block is an example, not a record.
 */
import { fencedLineMask, sectionLines } from '../board/sections.ts';
import { BoardError } from '../board/utility.ts';

export const COVERAGE_HANDOFF_LABEL = 'coverage-handoff';
const SECTION_HEADING = /^## Coverage handoff\b/u;
const RECORD_HEADING = /^### Coverage handoff (?<id>CH[1-9]\d*) — (?<status>open|resolved)\s*$/u;
const FIELD_LINE = /^- (?<key>[A-Za-z][A-Za-z ]*):\s?(?<value>.*)$/u;
const OPEN_KEYS = [
    'origin',
    'created',
    'tree',
    'review',
    'subject',
    'spec',
    'case',
    'claim',
    'ask',
    'blocking',
    'evidence',
] as const;
const RESOLUTION_KEYS = ['outcome', 'rows', 'tickets', 'resolution evidence', 'resolved'] as const;
const KNOWN_KEYS = new Set<string>([...OPEN_KEYS, ...RESOLUTION_KEYS]);

export interface ParsedCoverageHandoff {
    readonly id: string;
    readonly status: 'open' | 'resolved';
    readonly fields: Readonly<Record<string, string | undefined>>;
    readonly headingIndex: number;
    readonly lastFieldIndex: number;
}

interface RecordHeading {
    readonly id: string;
    readonly status: 'open' | 'resolved';
}

function parseRecordHeading(text: string): RecordHeading | undefined {
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
    const groups = RECORD_HEADING.exec(text)?.groups;
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
    if (groups?.id === undefined) {
        return;
    }
    const { id, status } = groups;
    return { id, status: status === 'resolved' ? 'resolved' : 'open' };
}

/**
 * Parses the unfenced records inside the ticket's `## Coverage handoff` section. Any unfenced
 * malformed heading, unknown key or missing required field is refused rather than ignored.
 */
export function parseCoverageHandoffs(body: string): ParsedCoverageHandoff[] {
    const mask = fencedLineMask(body);
    const records: ParsedCoverageHandoff[] = [];
    const seenIds = new Set<string>();
    let current:
        | {
              id: string;
              status: 'open' | 'resolved';
              headingIndex: number;
              lastFieldIndex: number;
              fields: Record<string, string | undefined>;
              keys: Set<string>;
          }
        | undefined;
    const finish = (): void => {
        const record = current;
        if (record === undefined) {
            return;
        }
        const required = record.status === 'open' ? OPEN_KEYS : [...OPEN_KEYS, ...RESOLUTION_KEYS];
        for (const key of required) {
            if ((record.fields[key] ?? '').trim() === '') {
                throw new BoardError(`Malformed coverage handoff ${record.id}: missing "${key}".`);
            }
        }
        if (record.status === 'open' && RESOLUTION_KEYS.some((key) => record.keys.has(key))) {
            throw new BoardError(
                `Malformed coverage handoff ${record.id}: an open record carries a resolution field.`
            );
        }
        records.push({
            id: record.id,
            status: record.status,
            fields: record.fields,
            headingIndex: record.headingIndex,
            lastFieldIndex: record.lastFieldIndex,
        });
        current = undefined;
    };

    for (const line of sectionLines(body, SECTION_HEADING)) {
        if (mask[line.line - 1] || line.text.trim() === '') {
            continue;
        }
        const heading = parseRecordHeading(line.text);
        if (heading !== undefined) {
            finish();
            const { id, status } = heading;
            if (seenIds.has(id)) {
                throw new BoardError(`Malformed coverage handoff: duplicate id ${id}.`);
            }
            seenIds.add(id);
            current = {
                id,
                status,
                headingIndex: line.line - 1,
                lastFieldIndex: line.line - 1,
                fields: {},
                keys: new Set(),
            };
            continue;
        }
        if (line.text.startsWith('###')) {
            throw new BoardError(`Malformed coverage handoff heading: ${line.text}`);
        }
        if (current === undefined) {
            throw new BoardError(`Malformed coverage handoff section line: ${line.text}`);
        }
        const match = FIELD_LINE.exec(line.text);
        const groups = match === null ? undefined : match.groups;
        if (groups === undefined) {
            throw new BoardError(`Malformed coverage handoff ${current.id}: ${line.text}`);
        }
        const { key, value } = groups;
        if (!KNOWN_KEYS.has(key)) {
            throw new BoardError(`Malformed coverage handoff ${current.id}: unknown key "${key}".`);
        }
        if (current.keys.has(key)) {
            throw new BoardError(
                `Malformed coverage handoff ${current.id}: duplicate key "${key}".`
            );
        }
        current.keys.add(key);
        current.fields[key] = value.trim();
        current.lastFieldIndex = line.line - 1;
    }
    finish();
    return records;
}

export function nextCoverageHandoffId(records: readonly ParsedCoverageHandoff[]): string {
    const used = new Set(records.map((record) => Number(record.id.slice(2))));
    let next = 1;
    while (used.has(next)) {
        next += 1;
    }
    return `CH${String(next)}`;
}

export function coverageHandoffBodyEol(body: string): string {
    return body.includes('\r\n') ? '\r\n' : '\n';
}

/**
 * Appends record lines to the ticket's `## Coverage handoff` section, creating it at the end of the
 * body with a blank line before it when absent. Every existing line is preserved.
 */
export function appendCoverageHandoffRecord(body: string, recordLines: readonly string[]): string {
    const eol = coverageHandoffBodyEol(body);
    const lines = body.split(/\r?\n/u);
    const mask = fencedLineMask(body);
    const headingIndex = lines.findIndex(
        (line, index) => !mask[index] && SECTION_HEADING.test(line)
    );
    if (headingIndex === -1) {
        let separator = '';
        if (body.length > 0) {
            if (body.endsWith(`${eol}${eol}`)) {
                separator = '';
            } else if (body.endsWith(eol)) {
                separator = eol;
            } else {
                separator = `${eol}${eol}`;
            }
        }
        return `${body}${separator}## Coverage handoff${eol}${eol}${recordLines.join(eol)}${eol}`;
    }
    let sectionEnd = lines.length;
    for (let index = headingIndex + 1; index < lines.length; index += 1) {
        if (!mask[index] && lines[index].startsWith('## ')) {
            sectionEnd = index;
            break;
        }
    }
    let insertion = sectionEnd;
    while (insertion > headingIndex + 1 && lines[insertion - 1] === '') {
        insertion -= 1;
    }
    lines.splice(insertion, 0, '', ...recordLines);
    return lines.join(eol);
}

export function coverageHandoffJson(record: ParsedCoverageHandoff): Record<string, string> {
    const { fields } = record;
    const row: Record<string, string> = {
        id: record.id,
        origin: fields.origin ?? '',
        status: record.status,
        created: fields.created ?? '',
        tree: fields.tree ?? '',
        review: fields.review ?? '',
        subject: fields.subject ?? '',
        spec: fields.spec ?? '',
        case: fields.case ?? '',
        claim: fields.claim ?? '',
        ask: fields.ask ?? '',
        blocking: fields.blocking ?? '',
        evidence: fields.evidence ?? '',
    };
    if (record.status === 'resolved') {
        row.outcome = fields.outcome ?? '';
        row.rows = fields.rows ?? '';
        row.tickets = fields.tickets ?? '';
        row.resolutionEvidence = fields['resolution evidence'] ?? '';
        row.resolved = fields.resolved ?? '';
    }
    return row;
}
