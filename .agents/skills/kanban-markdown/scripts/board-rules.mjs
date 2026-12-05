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

function escapeRegExp(text) {
    return text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
}
