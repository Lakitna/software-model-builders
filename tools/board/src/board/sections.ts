/**
 * The authored-section readers the board lints share: a section's body-relative lines, the fenced
 * masking it needs, the Work steps and their backticked spans, and the known shell-trap table. One
 * definition, so the checklist, command and Read-first lints cannot disagree about what a section or
 * a fenced example is.
 */
import { STAGES } from './constants.ts';
import { fencedLineMask } from '../model/policy.ts';
import type { Ticket } from './read.ts';

export { fencedLineMask, stripFencedBlocks } from '../model/policy.ts';

export interface SectionLine {
    readonly line: number;
    readonly text: string;
}

export const WORK_HEADING = /^## Work\b/u;
export const READ_FIRST_HEADING = /^## Read first\b/u;
/**
 * Only an unindented list item starts a Work step; an indented bullet continues its parent.
 */
const WORK_ITEM = /^(?:\d+\.|[-*+])\s+/u;
export const BACKTICKED_SPAN = /`[^`\n]+`/u;
export const BACKTICKED_SPANS = /`[^`\n]+`/gu;
const WORK_SECTION_SKIPPED_FOLDERS = new Set(['done', 'archived']);

/**
 * The authored sections a lint reads, with the body-relative line numbers they start on. A heading
 * inside a fenced block is not a section, and neither is a lower-level heading: only an unfenced next
 * `## ` ends the section, exactly as `manualChecklistItems` and `preconditionBody` treat fences. The
 * fenced lines themselves stay in the section, so a command after a fenced example is still read.
 */
export function sectionLines(body: string, heading: RegExp): SectionLine[] {
    const text = body;
    const lines = text.split(/\r?\n/u);
    const fenced = fencedLineMask(text);
    const isFenced = (index: number): boolean => fenced.at(index) === true;
    const start = lines.findIndex((line, index) => !isFenced(index) && heading.test(line));
    if (start === -1) {
        return [];
    }
    const section: SectionLine[] = [];
    for (let index = start + 1; index < lines.length; index += 1) {
        if (!isFenced(index) && lines[index].startsWith('## ')) {
            break;
        }
        section.push({ line: index + 1, text: lines[index] });
    }
    return section;
}

/**
 * `done/` and `archived/` are history, not a spec a lint should run against.
 */
export function isHistoryTicket(ticket: Pick<Ticket, 'folder'>): boolean {
    return WORK_SECTION_SKIPPED_FOLDERS.has(ticket.folder);
}

export interface CommandSection {
    readonly title: string;
    readonly heading: RegExp;
}

export const COMMAND_SECTIONS: readonly CommandSection[] = [
    { title: 'Work', heading: WORK_HEADING },
    { title: 'Read first', heading: READ_FIRST_HEADING },
    { title: 'Evidence', heading: /^## Evidence\b/u },
];

export interface CommandTrap {
    readonly label: string;
    readonly pattern: RegExp;
    readonly suggestion: string;
    readonly sections?: readonly string[];
}

/**
 * One table, so a trap and its suggestion cannot drift apart. Each pattern is a known shape from
 * `agent_memory/model-builders.md`, not a guess at an arbitrary command.
 */
export const COMMAND_TRAPS: readonly CommandTrap[] = [
    {
        label: 'rg ',
        pattern: /\brg\s+\S/u,
        suggestion: '`rg` is absent on the shell PATH; use `Select-String` or the `grep` tool.',
    },
    {
        label: 'pnpm --filter … -- ',
        pattern: /pnpm\s+--filter\b[^\n]*\s--(?:\s|$)/u,
        suggestion:
            'Use `pnpm --filter <pkg> exec <bin> <args>`; the `<script> -- <args>` separator drops the args.',
    },
    {
        label: "Get-Date -Format '…Z'",
        pattern: /Get-Date\s+-Format\s+['"][^'"]*Z['"]/u,
        suggestion:
            "Use `[DateTime]::UtcNow`; `Get-Date -Format '…Z'` appends a literal Z to local time.",
    },
    {
        label: '*>/ >',
        // Only a `>` that leads a redirect target: a blockquote and a prose comparison
        // (`count > 5`) are not captures.
        pattern: /(?:^|\s)\*?>\s*(?:\$null|[^\s]*[/\\][^\s]*|[^\s]+\.\w+)(?:\s|$)/u,
        suggestion:
            'Avoid `*>`/`>` capture; write the gate record with `pnpm gate`, or redirect with `Out-File -Width 5000`.',
    },
    {
        label: 'pnpm exec vitest run <member path>',
        // A root `pnpm exec vitest run` resolves the root project (`tests/workspace/**/*.test.ts`),
        // so a member spec under tools/, packages/ or apps/ collects no test and exits 1. A
        // `--config`/`--root` intent would name its own config, so only a bare member path matches.
        pattern: /\bpnpm\s+exec\s+vitest\s+run\s+(?:\.\/)?(?:tools|packages|apps)\//u,
        suggestion: 'Use pnpm --filter <pkg> exec vitest run tests/unit/<file>.test.ts.',
        sections: ['Work', 'Read first'],
    },
    {
        label: 'Get-Content/Set-Content',
        // The encoding flag is the correction this trap recommends, so only the unqualified
        // form is a finding.
        pattern: /\b(?:Get|Set)-Content\b(?!\s+-Encoding\s+utf8\b)/iu,
        suggestion:
            'Use `Get-Content -Encoding utf8` or the edit tools; the default encoding corrupts non-ASCII.',
    },
];

export interface WorkStep {
    readonly lines: SectionLine[];
}

export function workSteps(lines: readonly SectionLine[]): WorkStep[] {
    const steps: WorkStep[] = [];
    for (const line of lines) {
        if (steps.length === 0 || WORK_ITEM.test(line.text)) {
            steps.push({ lines: [] });
        }
        steps.at(-1)?.lines.push(line);
    }
    return steps;
}

export interface BacktickedSpan {
    readonly raw: string;
    readonly token: string;
}

export function backtickedSpans(lines: readonly SectionLine[]): BacktickedSpan[] {
    const spans: BacktickedSpan[] = [];
    for (const line of lines) {
        for (const match of line.text.matchAll(BACKTICKED_SPANS)) {
            const raw = match[0].slice(1, -1);
            spans.push({ raw, token: raw.trim() });
        }
    }
    return spans;
}

export function isWorkPath(token: string): boolean {
    const isEligible = token !== '' && !/\s/u.test(token) && !/[<>{}*?]/u.test(token);
    return (
        isEligible &&
        (/(?:^|\/)tests?\//u.test(token) ||
            /\.(?:[cm]?[jt]sx?|mjs|md|json|ya?ml|css|html|txt|png|svg)(?::\d+)?$/u.test(token))
    );
}

export function isTestPath(token: string): boolean {
    return /(?:^|\/)tests?\//u.test(token) || /\.(?:test|spec)\.[cm]?[jt]sx?$/u.test(token);
}

/**
 * A Work symbol is a code identifier, not a CLI flag, a ledger id, a glob, a stage word or prose: a
 * span that starts with `-`, is `RISK-*`/`REQ-*`, contains a glob character, is a stage name or is an
 * ordinary lowercase word is prose the lint must not judge. Of the remaining spans, only a
 * `CONSTANT_CASE` name or an identifier with a lower-to-upper transition, an underscore or a `$` is a
 * symbol, so a capitalized prose word (`Mutation`) stays silent.
 */
export function isSymbolToken(raw: string): boolean {
    const isProse =
        raw === '' ||
        /\s/u.test(raw) ||
        /^--?/u.test(raw) ||
        /^(?:RISK|REQ)-/u.test(raw) ||
        /[*/?]/u.test(raw) ||
        (STAGES as readonly string[]).includes(raw) ||
        /^[a-z][a-z0-9]*$/u.test(raw);
    return (
        !isProse &&
        (/^[A-Z][A-Z0-9_]+$/u.test(raw) ||
            /^[a-z][\w$]*[A-Z][\w$]*$/u.test(raw) ||
            /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/u.test(raw) ||
            /^_[\w$]+$/u.test(raw))
    );
}

// eslint-disable-next-line unicorn/consistent-boolean-name -- the name is the shared board section API.
export function readFirstMentions(text: string, token: string): boolean {
    const bare = token.replace(/:\d+.*$/u, '');
    if (text.includes(bare)) {
        return true;
    }
    if (!bare.includes('/')) {
        return false;
    }
    const base = bare.slice(bare.lastIndexOf('/') + 1);
    return base !== '' && text.includes(base);
}

export interface ReadFirstFinding {
    readonly id: string | undefined;
    readonly work: string;
    readonly missing: string;
}

export function addReadFirstFinding(
    findings: ReadFirstFinding[],
    seen: Set<string>,
    ticket: Pick<Ticket, 'id'>,
    step: WorkStep,
    missing: string
): void {
    const key = `${ticket.id}\n${missing}`;
    if (seen.has(key)) {
        return;
    }
    seen.add(key);
    findings.push({
        id: ticket.id,
        work: step.lines
            .map((line) => line.text.trim())
            .filter((text) => text !== '')
            .join(' '),
        missing,
    });
}
