/**
`harness/gate/src/ticket-scope.ts`: the ticket's declared `## Work` delta scopes the test selection
input and the `check-result` scope recomputation, falling back to the whole changed set whenever the
body is absent, Work resolves no path, or no resolved Work path intersects the changed set.

RISK-harness-gate-22.
*/
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { workPathsOf } from '../../src/check-result/parse';
import { findTicketFile, readTicketBody, ticketScopedChanged } from '../../src/ticket-scope';

const CANDIDATES = new Set([
    'apps/alpha/src/a.ts',
    'apps/alpha/src/b.ts',
    'harness/gate/src/gate.ts',
]);

describe('ticket scope (RISK-harness-gate-22)', () => {
    it('resolves full-path and bare-name Work targets against candidates', () => {
        const body = [
            '## Work',
            '',
            '1. Edit `apps/alpha/src/a.ts` and `b.ts`.',
            '',
            '## Read first',
            '',
            '- `harness/gate/src/gate.ts`',
        ].join('\n');

        expect(workPathsOf(body, CANDIDATES)).toStrictEqual(
            new Set(['apps/alpha/src/a.ts', 'apps/alpha/src/b.ts'])
        );
    });

    it('excludes a ## Read first path from the ticket delta', () => {
        const body = [
            '## Work',
            '',
            '1. Edit `apps/alpha/src/a.ts`.',
            '',
            '## Read first',
            '',
            '- `harness/gate/src/gate.ts`',
            '',
        ].join('\n');

        expect(
            ticketScopedChanged(
                ['apps/alpha/src/a.ts', 'harness/gate/src/gate.ts'],
                CANDIDATES,
                body
            )
        ).toStrictEqual(['apps/alpha/src/a.ts']);
    });

    it('returns only the changed paths inside the resolved Work set', () => {
        const body = ['## Work', '', '1. Edit `apps/alpha/src/a.ts`.', ''].join('\n');
        const changed = ['apps/alpha/src/a.ts', 'apps/alpha/src/b.ts', 'harness/gate/src/gate.ts'];

        expect(ticketScopedChanged(changed, CANDIDATES, body)).toStrictEqual([
            'apps/alpha/src/a.ts',
        ]);
    });

    it('returns the whole changed set when the body is missing', () => {
        const changed = ['apps/alpha/src/a.ts', 'harness/gate/src/gate.ts'];
        const { missing }: { missing?: string } = {};

        expect(ticketScopedChanged(changed, CANDIDATES, missing)).toStrictEqual(changed);
    });

    it('returns the whole changed set when Work is empty', () => {
        const changed = ['apps/alpha/src/a.ts', 'harness/gate/src/gate.ts'];

        expect(ticketScopedChanged(changed, CANDIDATES, '## Work\n\n')).toStrictEqual(changed);
    });

    it('returns the whole changed set when no resolved Work path is in changed', () => {
        const changed = ['harness/gate/src/gate.ts'];
        const body = ['## Work', '', '1. Edit `apps/alpha/src/a.ts`.', ''].join('\n');

        expect(ticketScopedChanged(changed, CANDIDATES, body)).toStrictEqual(changed);
    });

    it('finds and reads a ticket under .devtool/features', async () => {
        const root = await mkdtemp(path.join(tmpdir(), 'ticket-scope-'));
        try {
            await mkdir(path.join(root, '.devtool', 'features'), { recursive: true });
            await writeFile(path.join(root, '.devtool', 'features', 'ticket-one.md'), '## Work\n');

            expect(findTicketFile(root, 'ticket-one')).toBe('.devtool/features/ticket-one.md');
            expect(readTicketBody(root, 'ticket-one')).toBe('## Work\n');
            expect(readTicketBody(root, 'absent-ticket')).toBeUndefined();
        } finally {
            await rm(root, { recursive: true, force: true });
        }
    });
});
