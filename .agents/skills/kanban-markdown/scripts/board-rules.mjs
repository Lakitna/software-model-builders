/**
Board rules shared by the writer that enforces them and the query that audits or reports on them.

The closing-column rule: a ticket may only enter `done` or `owner-review` when its body carries the
Reviewer's verdict. The Analyzer's `## Wontfix` records a close with nothing to review, and only for
`done`: `owner-review` is a live column waiting on the owner, never a final resting place. A merge
retirement is the other `done`-only close: the member's body carries a `## Superseded` section naming
the umbrella it merged into, so it is legitimate history rather than a change to review. Wording
lives in `SKILL.md`.

The Preconditions reader: the writer's merge guard and the query's merge report both bound the match
to that section, so they share one definition rather than two that must agree.

No dependencies, so each board script stays runnable on its own.
*/

/**
Ordered as the board lists them; exported so a caller never restates the pair.
*/
export const CLOSING_STATUSES = ['done', 'owner-review'];

/**
Orders two `order` keys the way the queue reads them: all-digit keys compare numerically, a missing
key sorts last, and everything else compares by code unit. The writer's renumber and the query's
listing share this rule, so a placement and `--stage <column> --limit 1` name the same ticket.
*/
export function compareOrder(a, b) {
    if (a === b) {
        return 0;
    }
    if (a === undefined || b === undefined) {
        return a === undefined ? 1 : -1;
    }
    return /^\d+$/u.test(a) && /^\d+$/u.test(b) ? Number(a) - Number(b) : compareStrings(a, b);
}

function compareStrings(a, b) {
    if (a === b) {
        return 0;
    }
    return a < b ? -1 : 1;
}

const FENCE = /^\s{0,3}(?<marker>`{3,}|~{3,})/u;
const FENCE_END = /^\s{0,3}(?<marker>`{3,}|~{3,})\s*$/u;

/**
Whether an unfenced body line starts with `heading`. A heading quoted inside a fenced block is an
example, not a section, so the fenced lines are dropped before matching.
*/
export function bodyHasHeading(body, heading) {
    const pattern = new RegExp(String.raw`^${escapeRegExp(heading)}\b`, 'mu');
    return pattern.test(stripFencedBlocks(body));
}

/**
Whether a ticket carries a section that legitimately records its close: the Reviewer's verdict for
either closing column, or a `done`-only `## Wontfix`/`## Superseded`. The writer's refusal and the
query's archived-done report share this one definition, so a recognized close cannot drift between
them.
*/
export function hasClosingSection(status, body) {
    return (
        CLOSING_STATUSES.includes(status) &&
        (bodyHasHeading(body, '## Dev lead review') ||
            (status === 'done' &&
                (bodyHasHeading(body, '## Wontfix') || bodyHasHeading(body, '## Superseded'))))
    );
}

/**
The refusal message when a status move would close a ticket without a section recording why, or
`undefined` when the move is allowed. The message teaches the fix: append the verdict, or record a
wontfix.
*/
export function closingRefusal({ id, status, body }) {
    if (!CLOSING_STATUSES.includes(status) || hasClosingSection(status, body)) {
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
Whether each line of `text` sits inside a fenced block, index-aligned with `text.split(/\r?\n/u)`.
The fence markers and the lines between them are inside; the surrounding prose is not. A caller that
must keep the fenced lines (a command lint) still gets body-relative line numbers.
*/
export function fencedLineMask(text) {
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
A heading inside a fenced block is an example, not a section, so drop fenced lines before matching.
*/
export function stripFencedBlocks(text) {
    const lines = text.split(/\r?\n/u);
    const mask = fencedLineMask(text);
    return lines.filter((_, index) => mask.at(index) !== true).join('\n');
}

/**
The lines under `## Preconditions`, up to the next level-2 heading. A bare body search would refuse a
member whose id appears in prose or a `## Result`, so the section bounds the match; fenced lines are
examples, not dependencies, so they are dropped first exactly as `bodyHasHeading` drops them.
*/
export function preconditionBody(body) {
    const lines = stripFencedBlocks(body).split(/\r?\n/u);
    const start = lines.findIndex((line) => /^## Preconditions\b/u.test(line));
    if (start === -1) {
        return '';
    }
    const section = [];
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
The item texts under `## Manual checklist`, up to the next level-2 heading, or `[]` when there is no
section. Fenced lines are examples, not items, so they are dropped first exactly as in
`preconditionBody`; a soft-wrapped continuation line joins the item it directly follows, but a blank
line ends it, so a wrapped falsifier still counts while a later paragraph does not. A blank section,
the bare word `none`, or a lone `none — <reason>` item carries no item and is the explicit empty
checklist.
*/
export function manualChecklistItems(body) {
    const lines = stripFencedBlocks(body).split(/\r?\n/u);
    const start = lines.findIndex((line) => /^## Manual checklist\b/u.test(line));
    if (start === -1) {
        return [];
    }

    const items = [];
    let isContinuing = false;
    for (let index = start + 1; index < lines.length; index += 1) {
        const line = lines[index];
        if (line.startsWith('## ')) {
            break;
        }
        const match = CHECKLIST_ITEM.exec(line);
        if (match !== null) {
            items.push(match.groups.text.trim());
            isContinuing = true;
        } else if (line.trim() === '') {
            isContinuing = false;
        } else if (isContinuing) {
            items[items.length - 1] = `${items.at(-1)} ${line.trim()}`;
        }
    }
    const retained = items.filter((item) => item !== '');
    return retained.length === 1 && /^none\b/iu.test(retained[0]) ? [] : retained;
}

function escapeRegExp(text) {
    return text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
}
