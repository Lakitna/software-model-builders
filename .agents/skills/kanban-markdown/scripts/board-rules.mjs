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
key sorts last, and everything else compares by code unit. The writer's head guard and the query's
listing share this rule, so `--stage <column> --limit 1` and a merge's "head" name the same ticket.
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
The refusal message when a status move would close a ticket without a section recording why, or
`undefined` when the move is allowed. The message teaches the fix: append the verdict, or record a
wontfix.
*/
export function closingRefusal({ id, status, body }) {
    if (!CLOSING_STATUSES.includes(status)) {
        return;
    }
    const hasVerdict = bodyHasHeading(body, '## Dev lead review');
    const hasWontfix = status === 'done' && bodyHasHeading(body, '## Wontfix');
    const hasSuperseded = status === 'done' && bodyHasHeading(body, '## Superseded');
    if (hasVerdict || hasWontfix || hasSuperseded) {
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
A heading inside a fenced block is an example, not a section, so drop fenced lines before matching.
*/
export function stripFencedBlocks(text) {
    const kept = [];
    let fence;
    for (const line of text.split(/\r?\n/u)) {
        const marker = FENCE.exec(line)?.groups?.marker;
        const end = FENCE_END.exec(line)?.groups?.marker;
        if (fence === undefined && marker === undefined) {
            kept.push(line);
        } else if (fence === undefined) {
            fence = marker;
        } else if (end?.startsWith(fence[0]) && end.length >= fence.length) {
            fence = undefined;
        }
    }
    return kept.join('\n');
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
