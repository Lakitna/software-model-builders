/**
 * RISK-pkg-styles-14 — the shared shell frame is owned once.
 *
 * The page frame used to be copy-pasted into every builder's `styles.css`, and it drifted: a rule
 * added in one app was missing in another, and the same block was retyped three times. The chrome
 * sheets (`src/chrome/`: base, colour picker, inline editor) now own the frame; a builder may
 * override a token or add a canvas rule, but re-declaring a shared frame selector is how a copy
 * silently re-enters. This fails loudly when it does. A rule counts only when it opens at a
 * selector boundary, so a scoped override is not drift.
 *
 * RISK-pkg-styles-20 — the directory and CHROME_SHEETS agree. The list is the one home; a sheet file
 * with no entry or an entry with no file is drift, so a fourth sheet is one file plus one constant.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { CHROME_SHEETS } from '../../src/index';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const APPS = path.join(ROOT, 'apps');
const CHROME_DIR = path.join(ROOT, 'packages/styles/src/chrome');
const CHROME_FILES = CHROME_SHEETS.map((name) => `packages/styles/src/chrome/${name}.css`);

/**
Selectors the shared chrome owns; a builder must not re-declare them. `.canvas-column` is
deliberately absent: each builder keeps its own canvas stacking there.
*/
const SHARED_SELECTORS = [
    '.app-header',
    '.app-title',
    '.controls',
    '.actions',
    '.toolbar',
    'button',
    '.share-menu',
    '.warning',
    '.layout',
    '.modal',
    '.modal-title',
    '.modal-preview',
    '.modal-body',
    '.modal-actions',
    '.field',
    '.field-label',
    '.field-hint',
    '.field-inline',
    '.field-row',
    '.field-control',
    '.field-unit',
    '.field-hint-end',
    '.segmented',
    '.segment',
    'body',
];

/**
Rule openings that declare `selector` itself: alone, or anywhere in a selector list. Block
comments are blanked first, because prose naming a selector (`…, body, header …` in every app
sheet's page-frame comment) would otherwise match and red a correct sheet. A descendant rule
(`.toolbar .field-inline`, `.field-inline input`), a compound form (`.field-inline:has(...)`) or
a longer class (`.field-inline-foo`) does not declare the shared selector's own frame.
*/
function hasRuleOpening(text: string, selector: string): boolean {
    const escaped = selector.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
    const stripped = text.replaceAll(/\/\*[\s\S]*?\*\//gu, ' ');
    return new RegExp(String.raw`(?:^|[},])\s*${escaped}(?:\s*,\s*[^{}]+)?\s*\{`, 'mu').test(
        stripped
    );
}

const appSheets = readdirSync(APPS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(APPS, entry.name, 'src', 'styles.css'))
    .filter((file) => existsSync(file))
    .map((file) => ({
        name: path.relative(ROOT, file).split(path.sep).join('/'),
        text: readFileSync(file, 'utf8'),
    }));

describe('RISK-pkg-styles-20 the chrome directory ties to CHROME_SHEETS', () => {
    it('holds exactly the sheets CHROME_SHEETS names', () => {
        const stems = readdirSync(CHROME_DIR)
            .filter((file) => file.endsWith('.css'))
            .map((file) => file.slice(0, -'.css'.length))
            .toSorted((left, right) => left.localeCompare(right));
        const named = [...CHROME_SHEETS].toSorted((left, right) => left.localeCompare(right));
        expect(
            stems,
            'a chrome sheet with no CHROME_SHEETS entry, or an entry with no file, is drift'
        ).toEqual(named);
    });
});

describe('RISK-pkg-styles-14 the shared shell frame is owned once', () => {
    it('declares each shared frame selector in the chrome sheets', () => {
        // Read lazily, and only files that exist: a CHROME_SHEETS entry with no file must red the
        // directory tie above, not throw ENOENT here before the tie has run.
        const chromeText = CHROME_FILES.filter((file) => existsSync(path.join(ROOT, file)))
            .map((file) => readFileSync(path.join(ROOT, file), 'utf8'))
            .join('\n');
        for (const selector of SHARED_SELECTORS) {
            expect(
                hasRuleOpening(chromeText, selector),
                `the chrome sheets are missing ${selector}`
            ).toBe(true);
        }
    });

    it('no builder re-declares a shared frame selector', () => {
        for (const sheet of appSheets) {
            for (const selector of SHARED_SELECTORS) {
                expect(
                    hasRuleOpening(sheet.text, selector),
                    `${sheet.name} re-declares ${selector} — move it to the chrome sheets instead`
                ).toBe(false);
            }
        }
    });
});
