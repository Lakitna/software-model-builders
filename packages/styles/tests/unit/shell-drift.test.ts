/**
 * REQ-pkg-styles-02 — the shared shell frame is owned once.
 *
 * The page frame used to be copy-pasted into every builder's `styles.css`, and it drifted: a rule
 * added in one app was missing in another, and the same block was retyped three times. `chrome.css`
 * now owns the frame; a builder may override a token or add a canvas rule, but re-declaring a shared
 * frame selector is how a copy silently re-enters. This fails loudly when it does.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const APPS = path.join(ROOT, 'apps');
const CHROME_FILE = 'packages/styles/src/chrome.css';

/**
Selectors the shared chrome owns; a builder must not re-declare them. `.canvas-column` and
`.toolbar` are deliberately absent: each builder keeps its own canvas stacking there.
*/
const SHARED_SELECTORS = [
    '.app-header',
    '.app-title',
    '.controls',
    '.actions',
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
    '.segmented',
    '.segment',
    'body',
];

const chromeText = readFileSync(path.join(ROOT, CHROME_FILE), 'utf8');

const appSheets = readdirSync(APPS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(APPS, entry.name, 'src', 'styles.css'))
    .filter((file) => existsSync(file))
    .map((file) => ({
        name: path.relative(ROOT, file).split(path.sep).join('/'),
        text: readFileSync(file, 'utf8'),
    }));

describe('REQ-pkg-styles-02 the shared shell frame is owned once', () => {
    it('declares each shared frame selector in chrome.css', () => {
        for (const selector of SHARED_SELECTORS) {
            expect(chromeText, `chrome.css is missing ${selector}`).toContain(`${selector} {`);
        }
    });

    it('no builder re-declares a shared frame selector', () => {
        for (const sheet of appSheets) {
            for (const selector of SHARED_SELECTORS) {
                expect(
                    sheet.text,
                    `${sheet.name} re-declares ${selector} — move it to chrome.css instead`
                ).not.toContain(`${selector} {`);
            }
        }
    });
});
