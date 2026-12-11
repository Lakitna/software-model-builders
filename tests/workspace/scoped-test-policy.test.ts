/**
The owner's scoped-record decision (2026-12-11): a scoped `test` record is closure evidence only when
it can convince the reviewer that the selection logic is sound, and a full `test` record at the same
`head` is the baseline. No code path enforces the agent instructions, so this gate reads the real
`developer.md` step 7 and `code-reviewer.md` step 7 and reds if the scoped/full rule disappears. It
reads the definitions, never runs an agent, so it carries no `RISK` id.

The gate that writes and checks the scope is `gate-a-changed-scope-6f0f6c9dcf` (chunk 1/2); the
closure check is `chunk-22-gate-a-scop-f294789c04` (chunk 2/2).
*/
import { describe, expect, it } from 'vitest';

import { read } from './helpers';

const DEVELOPER = '.opencode/agents/developer.md';
const REVIEWER = '.opencode/agents/code-reviewer.md';

/**
The text with every run of whitespace collapsed to one space, so an assertion on a sentence is not
broken by the prose's line wrapping.
*/
function collapse(text: string): string {
    return text.replaceAll(/\s+/gu, ' ').trim();
}

describe('a scoped test record is closure evidence only when its selection is sound', () => {
    it('developer.md allows a scoped run and keeps the plan-boundary full regression', () => {
        const developer = collapse(read(DEVELOPER));

        expect(developer).toContain('scoped `pnpm gate test --changed`');
        expect(developer).toContain('a full `test` record proves the same `head`');
        expect(developer).toContain('plan-boundary full regression stays required');
        expect(developer).toContain('`pnpm check-result` blocks a scoped `test` record');
    });

    it('code-reviewer.md admits a scoped record only with its scope and full baseline', () => {
        const reviewer = collapse(read(REVIEWER));

        expect(reviewer).toContain(
            'scoped `test` record is closure evidence only when its scope is sound'
        );
        expect(reviewer).toContain('green full `test` record at the same `head`');
        expect(reviewer).toContain('plan-boundary full regression is still required');
    });
});
