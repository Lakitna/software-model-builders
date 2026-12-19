/**
 * RISK-app-tam-51 — the canvas column matches the drawing.
 *
 * The column is one fixed width per app, and it is `SHEET_WIDTH` plus the card's own chrome: the
 * padding and border on each side, read from the app's card rule. The drawing width comes from
 * `vocabulary.ts` and the chrome from `src/styles.css`, so an edit to the drawing, the card's
 * padding or border, or the column fails here instead of shipping a card that does not hug its
 * sheet. The sheet must also carry exactly one rule targeting the card and exactly one `:root`
 * rule at a selector boundary — alone or anywhere in a selector list — so a duplicate that would
 * outrank either fails here instead of leaving the test reading the earlier rule.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { groupOf } from '@repo/e2e-support';

import { SHEET_WIDTH } from '../../src/vocabulary';

const APP_ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../..');
const SHEET = readFileSync(path.join(APP_ROOT, 'src', 'styles.css'), 'utf8');

/**
Rule openings that declare the plain `:root` rule: `:root` at a selector boundary, alone or
anywhere in a selector list. A theme rule (`:root[data-theme='dark']`) is a different selector.
*/
const ROOT_RULE = /(?:^|[},])\s*:root(?:\s*,\s*[^{}]+)?\s*\{/gmu;

/**
The body of the app's plain `:root` rule.
*/
function rootBlock(): string {
    const rules = SHEET.matchAll(ROOT_RULE).toArray();
    expect(
        rules.length,
        `src/styles.css must carry exactly one \`:root\` rule; found ${rules.length}`
    ).toBe(1);

    const start = SHEET.indexOf(':root', rules[0].index);
    if (start === -1) {
        throw new Error('src/styles.css has no `:root` rule');
    }
    return SHEET.slice(start, SHEET.indexOf('}', start));
}

/**
The app's sheet-card rule: the drawing plus its chrome.
*/
const CARD = '#test-automation-mindsets-container';

/**
Rule openings that target the card itself: `CARD` at a selector boundary, alone or anywhere in a
selector list. A descendant rule (`#test-automation-mindsets-container .point-handle`) or a
modifier rule (`#test-automation-mindsets-container.editing …`) is not one.
*/
const CARD_RULE = new RegExp(String.raw`(?:^|[},])\s*${CARD}(?:\s*,\s*[^{}]+)?\s*\{`, 'gmu');

function cardBlock(): string {
    const rules = SHEET.matchAll(CARD_RULE).toArray();
    expect(
        rules.length,
        `src/styles.css must carry exactly one \`${CARD}\` rule; found ${rules.length}`
    ).toBe(1);

    const start = SHEET.indexOf(CARD, rules[0].index);
    if (start === -1) {
        throw new Error(`src/styles.css has no \`${CARD}\` rule`);
    }
    return SHEET.slice(start, SHEET.indexOf('}', start));
}

/**
The card's chrome per side, read from the rule that sets it.
*/
function cardChrome(): number {
    const block = cardBlock();
    const padding = groupOf(block, /(?:^|\n)\s*padding:\s*(?<px>\d+)px;/u, 'px');
    const border = groupOf(block, /(?:^|\n)\s*border:\s*(?<px>\d+)px\s+\S/u, 'px');

    expect(padding, `${CARD} has no one-value padding: 12px`).toBeDefined();
    expect(border, `${CARD} has no border width`).toBeDefined();
    expect(block, `${CARD} must not set box-sizing — chrome owns border-box`).not.toContain(
        'box-sizing'
    );

    return 2 * (Number(padding) + Number(border));
}

describe('RISK-app-tam-51 the canvas column width', () => {
    it('pins --canvas-column-width to the drawing plus the card chrome', () => {
        const value = groupOf(rootBlock(), /--canvas-column-width:\s*(?<width>\d+)px;/u, 'width');
        expect(value, 'src/styles.css has no --canvas-column-width in :root').toBeDefined();
        expect(Number(value)).toBe(SHEET_WIDTH + cardChrome());
    });
});
