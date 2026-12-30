/**
 * The closing/merge policy: which body section records a legitimate close, and the readers the
 * commands (and the audit in a later chunk) share. A `## Dev lead review` admits either closing
 * column; `## Wontfix` and a merged member's `## Superseded` are `done` only. A `done` ticket
 * closed with the unfenced `## Wontfix` heading is abandoned: the heading is the record, not the
 * label.
 */

/**
 * Ordered as the board lists them; exported so a caller never restates the pair.
 */
export const CLOSING_STATUSES: readonly string[] = ['done', 'owner-review'];

/**
 * Whether an unfenced body line starts with `heading`. A heading quoted inside a fenced block is an
 * example, not a section, so the fenced lines are dropped before matching.
 */
export function bodyHasHeading(body: string, heading: string): boolean {
    const pattern = new RegExp(String.raw`^${escapeRegExp(heading)}\b`, 'mu');
    return pattern.test(stripFencedBlocks(body));
}

/**
 * Whether a ticket is abandoned: a `done` close recorded by the unfenced `## Wontfix` heading. The
 * `wontfix` label alone is not a close, the heading is `done`-only, and a fenced heading is an
 * example.
 */
export function isAbandonedWontfix(status: string, body: string): boolean {
    return status === 'done' && bodyHasHeading(body, '## Wontfix');
}

/**
 * Whether a ticket carries a section that legitimately records its close: the Reviewer's verdict for
 * either closing column, or a `done`-only `## Wontfix`/`## Superseded`.
 */
export function hasClosingSection(status: string, body: string): boolean {
    return (
        CLOSING_STATUSES.includes(status) &&
        (bodyHasHeading(body, '## Dev lead review') ||
            (status === 'done' &&
                (isAbandonedWontfix(status, body) || bodyHasHeading(body, '## Superseded'))))
    );
}

export interface ClosingRefusalInput {
    readonly id?: string;
    readonly status?: string;
    readonly body?: string;
}

/**
 * Whether a label set marks a dependency ticket the dependency-auditor has not signed off:
 * `dep-review` means the spec needs a new direct third-party package, and only the signed ticket
 * carries `dep-signoff`. The one predicate keeps the pair in one place for `move`, `new`, `merge`,
 * `merge-candidates` and the `audit` bypass report (`agent_memory/process.md` § "Dependency
 * readiness and sign-off").
 */
export function isUnsignedDependency(labels: readonly string[]): boolean {
    return labels.includes('dep-review') && !labels.includes('dep-signoff');
}

/**
 * The refusal message when a status move would close a ticket without a section recording why, or
 * `undefined` when the move is allowed.
 */
export function closingRefusal({
    id = '',
    status,
    body = '',
}: ClosingRefusalInput): string | undefined {
    if (
        status === undefined ||
        !CLOSING_STATUSES.includes(status) ||
        hasClosingSection(status, body)
    ) {
        return;
    }
    return (
        `refusing to close ${id} into ${status}: no review section.\n` +
        '  The Code Reviewer appends "## Dev lead review — <stamp>" and then moves it.\n' +
        `  A Developer hands over with \`move ${id} review\` (.opencode/agents/developer.md step 9).\n` +
        '  Closing without a change to review needs "## Wontfix — <stamp>" with its reason, for done only.\n' +
        '  A merged member is retired with "## Superseded — <stamp>" naming its umbrella, for done only.'
    );
}

/**
 * Whether each line of `text` sits inside a fenced block, index-aligned with `text.split(/\r?\n/u)`.
 * The fence markers and the lines between them are inside; the surrounding prose is not.
 */
export function fencedLineMask(text: string): boolean[] {
    const mask: boolean[] = [];
    let fence: string | undefined;
    for (const line of text.split(/\r?\n/u)) {
        const openMatch = FENCE.exec(line);
        const openGroups = openMatch === null ? undefined : openMatch.groups;
        const marker = openGroups === undefined ? undefined : openGroups.marker;
        const endMatch = FENCE_END.exec(line);
        const endGroups = endMatch === null ? undefined : endMatch.groups;
        const end = endGroups === undefined ? undefined : endGroups.marker;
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
 * A heading inside a fenced block is an example, not a section, so drop fenced lines before
 * matching.
 */
export function stripFencedBlocks(text: string): string {
    const lines = text.split(/\r?\n/u);
    const mask = fencedLineMask(text);
    return lines.filter((_, index) => mask.at(index) !== true).join('\n');
}

/**
 * The lines under `## Preconditions`, up to the next level-2 heading. Fenced lines are examples, not
 * dependencies.
 */
export function preconditionBody(body: string): string {
    const lines = stripFencedBlocks(body).split(/\r?\n/u);
    const start = lines.findIndex((line) => /^## Preconditions\b/u.test(line));
    if (start === -1) {
        return '';
    }
    const section: string[] = [];
    for (let index = start + 1; index < lines.length; index += 1) {
        if (lines[index].startsWith('## ')) {
            break;
        }
        section.push(lines[index]);
    }
    return section.join('\n');
}

const CHECKLIST_ITEM = /^\s*[-*+]\s+(?<text>.*)$/u;

/**
 * The item texts under `## Manual checklist`, up to the next level-2 heading, or `[]` when there is
 * no section. A blank section, the bare word `none`, or a lone `none — <reason>` item carries no
 * item.
 */
export function manualChecklistItems(body: string): string[] {
    const lines = stripFencedBlocks(body).split(/\r?\n/u);
    const start = lines.findIndex((line) => /^## Manual checklist\b/u.test(line));
    if (start === -1) {
        return [];
    }

    const items: string[] = [];
    let isContinuing = false;
    for (let index = start + 1; index < lines.length; index += 1) {
        const line = lines[index];
        if (line.startsWith('## ')) {
            break;
        }
        const match = CHECKLIST_ITEM.exec(line);
        if (match !== null) {
            const text = match.groups === undefined ? undefined : match.groups.text.trim();
            items.push(text ?? '');
            isContinuing = true;
        } else if (line.trim() === '') {
            isContinuing = false;
        } else if (isContinuing) {
            items[items.length - 1] = `${items.at(-1) ?? ''} ${line.trim()}`;
        }
    }
    const retained = items.filter((item) => item !== '');
    return retained.length === 1 && /^none\b/iu.test(retained[0]) ? [] : retained;
}

const FENCE = /^\s{0,3}(?<marker>`{3,}|~{3,})/u;
const FENCE_END = /^\s{0,3}(?<marker>`{3,}|~{3,})\s*$/u;

function escapeRegExp(text: string): string {
    return text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
}
