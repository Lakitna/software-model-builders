/**
 * RISK-pkg-styles-14 — the shared shell frame is owned once.
 *
 * The page frame used to be copy-pasted into every builder's `styles.css`, and it drifted: a rule
 * added in one app was missing in another, and the same block was retyped three times. The chrome
 * sheets (`src/chrome/`: base, colour picker, inline editor) now own the frame; a builder may
 * override a token or add a canvas rule, but re-declaring a shared frame selector is how a copy
 * silently re-enters. This fails loudly when it does. A rule counts only when it opens at a
 * selector boundary, so a scoped override is not drift.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const APPS = path.join(ROOT, 'apps');
const CHROME_FILES = [
    'packages/styles/src/chrome/base.css',
    'packages/styles/src/chrome/color-picker.css',
    'packages/styles/src/chrome/inline-editor.css',
];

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

const chromeText = CHROME_FILES.map((file) => readFileSync(path.join(ROOT, file), 'utf8')).join(
    '\n'
);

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

describe('RISK-pkg-styles-14 the shared shell frame is owned once', () => {
    it('declares each shared frame selector in the chrome sheets', () => {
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
