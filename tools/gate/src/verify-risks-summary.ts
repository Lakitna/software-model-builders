/**
The summary reconciliation phase of `verify-risks`: reconcile each ledger's derived summary table
and `Medium+ totals:` line with its sections. It lives beside the ledger readers so `verify-risks.ts`
stays clear of the 400-line source budget, and reads the risk-heading grammar from them.
*/
import { readFile } from 'node:fs/promises';

import { documentsNamed, RISK_HEADING_ID, splitCells } from './verify-risks-ledger';

const summaryCells = (line: string): string[] => {
    const cells = splitCells(line).map((cell) => cell.trim());
    return cells.slice(cells[0] === '' ? 1 : 0, cells.at(-1) === '' ? -1 : undefined);
};

const isSummaryHeader = (line: string): boolean =>
    summaryCells(line).join('|') === 'Risk|Tier|Kind|Status';

const SUMMARY_SEPARATOR = /^:?-+:?$/u;
const TOTALS_COUNT = /(?<count>\d+)\s+(?<status>[a-z_]+)/gu;
const SUMMARY_ID = /^RISK-[a-z0-9-]+$/u;
const FIELDS = ['Tier', 'Kind', 'Status'] as const;

type Field = (typeof FIELDS)[number];
const FIELD_NAMES: readonly string[] = FIELDS;

const isField = (value: string): value is Field => FIELD_NAMES.includes(value);

interface SummaryRow {
    readonly tier: string;
    readonly kind: string;
    readonly status: string;
}

interface ParsedLedger {
    readonly headings: Set<string>;
    readonly rows: Map<string, SummaryRow>;
    readonly fieldsBySection: Map<string, Map<string, string>>;
    readonly hasSummary: boolean;
    readonly totals: string | undefined;
}

const parseSummaryRow = (line: string): readonly [string, SummaryRow] | undefined => {
    const cells = summaryCells(line);
    if (cells.some((cell) => SUMMARY_SEPARATOR.test(cell))) {
        return undefined;
    }
    const id = (cells[0] ?? '').replaceAll('`', '');
    return SUMMARY_ID.test(id)
        ? [id, { tier: cells[1] ?? '', kind: cells[2] ?? '', status: cells[3] ?? '' }]
        : undefined;
};

const parseSectionField = (line: string): readonly [string, string] | undefined => {
    const cells = summaryCells(line);
    const [field, value] = cells;
    return cells.length === 2 && isField(field) ? [field, value] : undefined;
};

const parseLedger = (text: string): ParsedLedger => {
    const headings = new Set<string>();
    const rows = new Map<string, SummaryRow>();
    const fieldsBySection = new Map<string, Map<string, string>>();
    let hasSummary = false;
    let isSummaryOpen = false;
    let currentSection: string | undefined;
    let totals: string | undefined;
    for (const line of text.split('\n')) {
        const isTableLine = line.trimStart().startsWith('|');
        if (line.startsWith('### ')) {
            isSummaryOpen = false;
            // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
            currentSection = RISK_HEADING_ID.exec(line)?.groups?.id;
            if (currentSection !== undefined) {
                headings.add(currentSection);
                fieldsBySection.set(currentSection, new Map());
            }
            continue;
        }
        if (line.startsWith('Medium+ totals:')) {
            totals ??= line;
            continue;
        }
        if (isSummaryOpen && isTableLine) {
            const row = parseSummaryRow(line);
            if (row !== undefined) {
                rows.set(...row);
            }
            continue;
        }
        if (!isTableLine) {
            isSummaryOpen = false;
            continue;
        }
        if (isSummaryHeader(line)) {
            hasSummary = true;
            isSummaryOpen = true;
            continue;
        }
        if (currentSection === undefined) {
            continue;
        }
        const field = parseSectionField(line);
        if (field === undefined) {
            continue;
        }
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        fieldsBySection.get(currentSection)?.set(...field);
    }
    return { headings, rows, fieldsBySection, hasSummary, totals };
};

const compareSummaryIds = (document: string, parsed: ParsedLedger): string[] => {
    const problems: string[] = [];
    for (const id of parsed.headings) {
        if (!parsed.rows.has(id)) {
            problems.push(`${document}: ${id}: heading has no summary-table row`);
        }
    }
    for (const id of parsed.rows.keys()) {
        if (!parsed.headings.has(id)) {
            problems.push(`${document}: ${id}: summary-table row has no section heading`);
        }
    }
    return problems;
};

const fieldValue = (row: SummaryRow, field: Field): string => {
    const values: Record<Field, string> = {
        Tier: row.tier,
        Kind: row.kind,
        Status: row.status,
    };
    return values[field];
};

const compareSummaryFields = (document: string, parsed: ParsedLedger): string[] => {
    const problems: string[] = [];
    for (const [id, row] of parsed.rows) {
        const section = parsed.fieldsBySection.get(id);
        if (section === undefined) {
            continue;
        }
        for (const field of FIELDS) {
            const sectionValue = section.get(field);
            const tableValue = fieldValue(row, field);
            if (sectionValue === undefined) {
                problems.push(
                    `${document}: ${id}: section has no ${field} row for the summary table's '${tableValue}'`
                );
                continue;
            }
            if (sectionValue.toLowerCase() !== tableValue.toLowerCase()) {
                problems.push(
                    `${document}: ${id}: ${field} is '${tableValue}' in the summary table but '${sectionValue}' in its section`
                );
            }
        }
    }
    return problems;
};

const compareTotals = (document: string, parsed: ParsedLedger, totals: string): string[] => {
    const problems: string[] = [];
    const declared = new Map<string, number>();
    for (const match of totals.matchAll(TOTALS_COUNT)) {
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        const count = match.groups?.count;
        // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain
        const status = match.groups?.status;
        if (count !== undefined && status !== undefined) {
            declared.set(status, Number(count));
        }
    }
    const derived = new Map<string, number>();
    for (const row of parsed.rows.values()) {
        if (row.tier.toLowerCase() === 'low') {
            continue;
        }
        const status = row.status.toLowerCase();
        derived.set(status, (derived.get(status) ?? 0) + 1);
    }
    const statuses = new Set([...derived.keys(), ...declared.keys()]);
    for (const status of statuses) {
        const expected = derived.get(status) ?? 0;
        const actual = declared.get(status) ?? 0;
        if (expected !== actual) {
            problems.push(
                `${document}: Medium+ totals line says ${String(actual)} ${status}, but the table's non-low rows count ${String(expected)}`
            );
        }
    }
    return problems;
};

const reconcileLedger = (document: string, parsed: ParsedLedger): string[] => {
    const problems: string[] = [];
    if (!parsed.hasSummary) {
        problems.push(`${document}: missing the summary table (| Risk | Tier | Kind | Status |)`);
    }
    if (parsed.totals === undefined) {
        problems.push(`${document}: missing the 'Medium+ totals:' line`);
    }
    if (parsed.hasSummary) {
        problems.push(
            ...compareSummaryIds(document, parsed),
            ...compareSummaryFields(document, parsed)
        );
    }
    if (parsed.hasSummary && parsed.totals !== undefined) {
        problems.push(...compareTotals(document, parsed, parsed.totals));
    }
    return problems;
};

/**
Reconcile each ledger's derived summary with its sections: the table's id set against the
`### RISK-… — ` heading set, each row's `Tier`/`Kind`/`Status` against the section's field rows,
and the `Medium+ totals:` line against the table's non-low rows grouped by `Status`. A ledger
missing either the table or the totals line is itself a finding; a section missing a `Tier`, `Kind`
or `Status` field row is itself a finding.
*/
export const checkRiskLedgerSummaries = async (root: string): Promise<string[]> => {
    const problems: string[] = [];
    const documents = await documentsNamed(root, 'RISKS.md');
    for (const { path: document } of documents) {
        let text: string;
        try {
            text = await readFile(document, 'utf8');
        } catch {
            continue;
        }
        problems.push(...reconcileLedger(document, parseLedger(text)));
    }
    return problems;
};
