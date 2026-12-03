/**
The landing page has one static meta description and one static lede, and `scripts/assemble-site.mjs`
copies `site/index.html` verbatim into `dist/`, so a stale sentence ships unchanged. The page's cards
are the builders the site actually offers; the description must name every one of them, and both
sentences must count them. Reading the source here is the cheap tier: it needs no browser and no
assembled build, and it fails when a new card lands without its copy.
*/
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const LANDING = readFileSync(new URL('../../site/index.html', import.meta.url), 'utf8');

function description(): string {
    const content = /name="description"\s+content="(?<content>[^"]*)"/u.exec(LANDING)?.groups
        ?.content;
    if (content === undefined) {
        throw new Error('site/index.html has no <meta name="description">');
    }
    return content;
}

function builderNames(): string[] {
    return LANDING.matchAll(/<h2>(?<name>[^<]+)<\/h2>/gu)
        .map((match) => match.groups?.name ?? '')
        .toArray();
}

const COUNT_WORDS: readonly (string | undefined)[] = [
    'zero',
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
];

function countWord(count: number): string {
    const word = COUNT_WORDS[count];
    if (word === undefined) {
        throw new Error(
            `site/index.html counts ${count} builders; extend COUNT_WORDS in tests/workspace/site-landing.test.ts`
        );
    }
    return word;
}

function countedWord(text: string, phrase: string): string {
    const match = new RegExp(String.raw`\b(?<word>[A-Za-z]+)\s+${phrase}\b`, 'u').exec(text);
    if (match?.groups?.word === undefined) {
        throw new Error('site/index.html no longer says "<count> <phrase>"');
    }
    return match.groups.word.toLowerCase();
}

function lede(): string {
    const content = /<p class="lede">(?<content>[\s\S]*?)<\/p>/u.exec(LANDING)?.groups?.content;
    if (content === undefined) {
        throw new Error('site/index.html has no .lede');
    }
    return content;
}

describe('the landing page description', () => {
    it('names every builder the page lists', () => {
        const names = builderNames();
        expect(names.length).toBeGreaterThan(0);
        const copy = description().toLowerCase();
        for (const name of names) {
            expect(copy).toContain(name.toLowerCase());
        }
    });

    it('does not carry the stale two-builder count', () => {
        expect(description()).not.toContain('Two WYSIWYG model builders');
    });

    it('counts the builders it names', () => {
        expect(countedWord(description(), 'WYSIWYG model builders')).toBe(
            countWord(builderNames().length)
        );
    });
});

describe('the landing page lede', () => {
    it('counts the builders it names', () => {
        expect(countedWord(lede(), 'small builders')).toBe(countWord(builderNames().length));
    });
});
