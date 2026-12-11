/**
A ticket body is a delta, not a snapshot: board state goes stale the moment anything moves, so a count
of tickets in a column is never evidence in the body. The rule lives in `agent_memory/model-builders.md`
§ "A board snapshot is not a ticket premise", and `kanban-write-ticket` § Point, don't paste cites it
rather than restating it. No code path enforces the skill's wording, so this gate reads the real
`.agents/skills/kanban-write-ticket/SKILL.md` and reds if the board-state rule or its pointer
disappears. It reads the definition, never runs an agent, so it carries no `RISK` id.
*/
import { describe, expect, it } from 'vitest';

import { read } from './helpers';

const SKILL = '.agents/skills/kanban-write-ticket/SKILL.md';

/**
The body of a level-two section, from its `## <heading>` line to the next `## ` heading. A missing
heading throws instead of returning `''`: a gate that cannot find the section must fail, not pass on
nothing.
*/
function sectionOf(source: string, heading: string): string {
    const headingLine = `${heading}\n`;
    const start = source.indexOf(headingLine);
    if (start === -1) {
        throw new Error(`${SKILL} has no "${heading}" section`);
    }

    const body = source.slice(start + headingLine.length);
    const end = body.search(/^## /mu);

    return (end === -1 ? body : body.slice(0, end)).trim();
}

/**
The section with every run of whitespace collapsed to one space, so an assertion on a sentence is not
broken by the prose's line wrapping.
*/
function collapse(text: string): string {
    return text.replaceAll(/\s+/gu, ' ').trim();
}

describe('the ticket skill keeps board state out of the body', () => {
    const skill = read(SKILL);

    it("states the board-snapshot rule in ## Point, don't paste", () => {
        const point = collapse(sectionOf(skill, "## Point, don't paste"));

        expect(point).toContain('Board state is transient too');
        expect(point).toContain("a count of tickets in a column is not this change's evidence");
        expect(point).toContain('put the snapshot in the run report');
        expect(point).toContain('agent_memory/model-builders.md');
        expect(point).toContain('§ "A board snapshot is not a ticket premise"');
        expect(point).toContain('If a sentence would still be true for another ticket');
    });
});
