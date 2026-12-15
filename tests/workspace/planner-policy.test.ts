/**
The Planner never pulls a ticket out of `backlog` (owner, answer A, 2026-12-07): `backlog` is the
owner's intent column, and only the owner moves a ticket from it into `to-analyze`. `moveTicket`
enforces backlog exits (`assertBacklogExit` in `tools/board/src/commands/write/move.ts`); this phrase
test still pins the definition, reading the real `.opencode/agents/planner.md` and redding if the
rule or the `to-plan`/`todo` scope disappears. It reads the definition, never runs a Planner, so it
carries no `RISK` id.
*/
import { describe, expect, it } from 'vitest';

import { read } from './helpers';

const PLANNER = '.opencode/agents/planner.md';

/**
The body of a level-two section, from its `## <heading>` line to the next `## ` heading. A missing
heading throws instead of returning `''`: a gate that cannot find the section must fail, not pass on
nothing.
*/
function sectionOf(source: string, heading: string): string {
    const headingLine = `${heading}\n`;
    const start = source.indexOf(headingLine);
    if (start === -1) {
        throw new Error(`${PLANNER} has no "${heading}" section`);
    }

    const body = source.slice(start + headingLine.length);
    const end = body.search(/^## /mu);

    return (end === -1 ? body : body.slice(0, end)).trim();
}

/**
The section with every run of whitespace collapsed to one space, so an assertion on a sentence is
not broken by the prose's line wrapping.
*/
function collapse(text: string): string {
    return text.replaceAll(/\s+/gu, ' ').trim();
}

describe('the Planner never pulls a backlog ticket', () => {
    const planner = read(PLANNER);

    it('states the no-backlog rule in ## Constraints', () => {
        const constraints = collapse(sectionOf(planner, '## Constraints'));

        expect(constraints).toContain('Never move a `backlog` ticket.');
        expect(constraints).toContain('only the owner moves a ticket out of it, into `to-analyze`');
    });

    it('scopes `## Plan the board` to `to-plan` and `todo`, never `to-analyze` or `backlog`', () => {
        const plan = collapse(sectionOf(planner, '## Plan the board'));

        expect(plan).toContain('`to-plan`');
        expect(plan).toContain('`todo`');
        expect(plan).not.toContain('to-analyze');
        expect(plan).not.toContain('backlog');
    });
});
