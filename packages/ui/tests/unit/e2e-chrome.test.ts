/**
 * RISK-pkg-ui-26 — the component harness pages link the shared chrome sheets.
 *
 * The five fixture pages under `tests/e2e/` hand-write their stylesheet `<link>`s, while the harness
 * copy entries in `packages/ui/tsdown.config.ts` derive from `CHROME_SHEETS`. Without a tie a fourth
 * sheet is copied into `dist/e2e` and linked by no page, or a reorder leaves the pages on the old
 * cascade, and nothing reds. This reads each page's chrome links and requires exactly the sheets the
 * list names, in the list's order.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CHROME_SHEETS } from '@repo/styles';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const E2E = path.join(ROOT, 'packages/ui/tests/e2e');
const PAGES = ['index.html', 'inline.html', 'gesture.html', 'export.html', 'chrome.html'];

/**
The local stylesheet `<link>`s a page carries, in document order. The harness pages link only the
chrome sheets, so an extra unlisted link reds too — a stale sheet left on a page is drift in the
other direction.
*/
function chromeLinks(html: string): string[] {
    return html
        .matchAll(/<link\s+rel="stylesheet"\s+href="\.\/(?<sheet>[^"]+\.css)"\s*\/?>/gu)
        .map((match) => {
            const { groups } = match;
            return groups === undefined ? undefined : groups.sheet;
        })
        .filter((sheet): sheet is string => sheet !== undefined)
        .toArray();
}

describe('RISK-pkg-ui-26 the harness pages link the chrome sheets', () => {
    it.each(PAGES)('%s links exactly CHROME_SHEETS in order', (page) => {
        const html = readFileSync(path.join(E2E, page), 'utf8');
        const expected = CHROME_SHEETS.map((name) => `${name}.css`);
        expect(
            chromeLinks(html),
            `${page} must link the chrome sheets CHROME_SHEETS names, in that order`
        ).toEqual(expected);
    });
});
