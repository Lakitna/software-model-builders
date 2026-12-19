/**
 * The board model: one frontmatter read/serialize round-trip, the shared `order` comparator and the
 * closing-column policy.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
    readTicket,
    serialize,
    splitLabels,
    type BoardTicket,
} from '../../src/model/frontmatter.ts';
import { compareOrder, insertionIndex } from '../../src/model/order.ts';
import { closingRefusal, hasClosingSection, isAbandonedWontfix } from '../../src/model/policy.ts';

const fixture = { roots: [] as string[] };

function boardTicket(id: string): BoardTicket {
    return {
        fields: new Map([
            ['id', id],
            ['order', id],
        ]),
        body: '',
        filePath: `${id}.md`,
    };
}

async function writeTicket(name: string, content: string): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'board-model-'));
    fixture.roots.push(root);
    const file = path.join(root, name);
    await writeFile(file, content);
    return file;
}

afterEach(async () => {
    for (const root of fixture.roots.splice(0)) {
        await rm(root, { recursive: true, force: true });
    }
});

const ROUND_TRIP = [
    '---',
    'id: "round-trip-00f2f7abf2"',
    'status: "todo"',
    'priority: "medium"',
    'assignee: null',
    'dueDate: null',
    'created: "2026-12-08T00:00:00.000Z"',
    'modified: "2026-12-08T00:00:00.000Z"',
    'completedAt: null',
    'labels: ["area:board", "size:l"]',
    'order: "a02"',
    '---',
    '',
    '# Round trip',
    '',
].join('\n');

const COMMA_AND_QUOTE_LABELS = [
    '---',
    'id: "comma-labels-00f2f7abf2"',
    'status: "todo"',
    'priority: "medium"',
    'assignee: null',
    'dueDate: null',
    'created: "2026-12-08T00:00:00.000Z"',
    'modified: "2026-12-08T00:00:00.000Z"',
    'completedAt: null',
    String.raw`labels: ["a,b", "a\"b"]`,
    'order: "a03"',
    '---',
    '',
    '# Comma and quote labels',
    '',
].join('\n');

describe('the board frontmatter model', () => {
    it('round-trips a quoted label list and bare null byte-for-byte', async () => {
        const file = await writeTicket('round-trip.md', ROUND_TRIP);
        const ticket = readTicket(file);

        if (ticket === undefined) {
            throw new Error('the fixture ticket did not parse');
        }

        expect(serialize(ticket)).toBe(ROUND_TRIP);
        expect(serialize(ticket)).toContain('assignee: null');
    });

    it('round-trips a comma- and quote-bearing label (RISK-tool-board-34)', async () => {
        const file = await writeTicket('comma-labels.md', COMMA_AND_QUOTE_LABELS);
        const ticket = readTicket(file);

        if (ticket === undefined) {
            throw new Error('the fixture ticket did not parse');
        }

        expect(splitLabels(ticket.fields.get('labels'))).toEqual(['a,b', 'a"b']);

        const first = serialize(ticket);
        const secondFile = await writeTicket('comma-labels-again.md', first);
        const second = readTicket(secondFile);

        if (second === undefined) {
            throw new Error('the re-read ticket did not parse');
        }

        expect(serialize(second)).toBe(first);
    });

    it('drops a present-but-empty order key', async () => {
        const file = await writeTicket(
            'no-order.md',
            ['---', 'id: "no-order"', 'status: "todo"', 'order:', '---', '', '# No order', ''].join(
                '\n'
            )
        );
        const ticket = readTicket(file);

        expect(ticket === undefined ? undefined : ticket.fields.has('order')).toBe(false);
    });
});

describe('the board order comparator', () => {
    it('compares all-digit keys numerically', () => {
        expect(compareOrder('2', '10')).toBeLessThan(0);
    });

    it('precedes a lower-case key with an upper-case one', () => {
        expect(compareOrder('a0A', 'a0a')).toBeLessThan(0);
    });

    it('sorts a missing key last', () => {
        expect(compareOrder(undefined, 'a0')).toBeGreaterThan(0);
    });

    it('resolves each place form to its index and refuses a missing anchor (RISK-tool-board-09)', () => {
        const others = [boardTicket('a'), boardTicket('b'), boardTicket('c')];

        expect(insertionIndex(others, { top: true })).toBe(0);
        expect(insertionIndex(others, { bottom: true })).toBe(others.length);
        expect(insertionIndex(others, { before: 'b' }, 'b')).toBe(1);
        expect(insertionIndex(others, { after: 'b' }, 'b')).toBe(2);
        expect(() => insertionIndex(others, { before: 'zzz' }, 'zzz')).toThrow(
            'No ticket "zzz" in that column'
        );
        expect(() => insertionIndex(others, {})).toThrow(
            'place needs --top, --bottom, --before <id> or --after <id>'
        );
    });
});

describe('the closing-column policy', () => {
    it('refuses a done move with no review section', () => {
        expect(closingRefusal({ id: 'x', status: 'done', body: '# X\n' })).toContain(
            'no review section'
        );
    });

    it('accepts Wontfix and Superseded for done only', () => {
        expect(hasClosingSection('done', '## Wontfix — stamp\n')).toBe(true);
        expect(hasClosingSection('owner-review', '## Wontfix — stamp\n')).toBe(false);
        expect(hasClosingSection('done', '## Superseded — stamp\n')).toBe(true);
        expect(hasClosingSection('owner-review', '## Superseded — stamp\n')).toBe(false);
    });

    it('does not read a heading inside a fenced block as a close', () => {
        expect(hasClosingSection('done', '```\n## Wontfix — stamp\n```\n')).toBe(false);
    });

    it('treats a done-only Wontfix heading as abandoned', () => {
        expect(isAbandonedWontfix('done', '## Wontfix — stamp\n')).toBe(true);
        expect(isAbandonedWontfix('owner-review', '## Wontfix — stamp\n')).toBe(false);
        expect(isAbandonedWontfix('done', '## Superseded — stamp\n')).toBe(false);
        expect(isAbandonedWontfix('done', '```\n## Wontfix — stamp\n```\n')).toBe(false);
    });
});
