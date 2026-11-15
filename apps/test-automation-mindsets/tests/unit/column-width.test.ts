/**
 * REQ-pkg-styles-02 — the canvas column matches the drawing.
 *
 * The column is one fixed width per app, and it is the drawing plus the card's 12 px padding and
 * 1 px border each side. This reads the stylesheet the app actually ships, not a constant, so an
 * edit to either side without the other fails here instead of shipping a card that does not hug its
 * sheet.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { SHEET_WIDTH } from '../../src/vocabulary';

const APP_ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../..');
const SHEET = readFileSync(path.join(APP_ROOT, 'src', 'styles.css'), 'utf8');

/**
The body of the app's plain `:root` rule.
*/
function rootBlock(): string {
    const start = SHEET.indexOf(':root {');
    if (start === -1) {
        throw new Error('src/styles.css has no `:root` rule');
    }
    return SHEET.slice(start, SHEET.indexOf('}', start));
}

describe('REQ-pkg-styles-02 the canvas column width', () => {
    it('pins --canvas-column-width to the drawing plus the card chrome', () => {
        const value = /--canvas-column-width:\s*(?<width>\d+)px;/u.exec(rootBlock())?.groups?.width;
        expect(value, 'src/styles.css has no --canvas-column-width in :root').toBeDefined();
        expect(Number(value)).toBe(SHEET_WIDTH + 26);
    });
});
