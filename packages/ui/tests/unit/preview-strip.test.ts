/**
 * Pins the preview-strip arithmetic that keeps an export dialog from reflowing.
 *
 * The numbers here are the ones the stylesheets actually render, so a change to either side without
 * the other shows up as a failing assertion rather than as a dialog that moves under the pointer
 * while its preview loads.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { PREVIEW_STRIP, rasterPreviewHeight, vectorPreviewHeight } from '../../src/index';

const METRICS = { minHeight: 150, chrome: 29, maxWidth: 320, maxHeight: 240 };

describe('RISK-pkg-ui-03 rasterPreviewHeight', () => {
    it('fits a wide sheet into maxWidth and scales the height with it', () => {
        // 1280 × 640 fitted into 320 wide is 160 high.
        expect(rasterPreviewHeight({ width: 1280, height: 640 }, METRICS)).toBe(160);
    });

    it('never upscales a sheet narrower than maxWidth', () => {
        expect(rasterPreviewHeight({ width: 160, height: 90 }, METRICS)).toBe(90);
    });

    it('caps a tall sheet at maxHeight', () => {
        expect(rasterPreviewHeight({ width: 320, height: 2000 }, METRICS)).toBe(240);
    });

    it('rounds the fitted height', () => {
        // 1000 × 333 → 0.32 → 106.56 → 107
        expect(rasterPreviewHeight({ width: 1000, height: 333 }, METRICS)).toBe(107);
    });
});

describe('RISK-pkg-ui-03 vectorPreviewHeight', () => {
    it('fits into the maxWidth × maxHeight box without upscaling', () => {
        // Limited by width: 1280 × 640 → 320 × 160
        expect(vectorPreviewHeight({ width: 1280, height: 640 }, METRICS)).toBe(160);
        // Limited by height: 320 × 2000 → 38.4 × 240
        expect(vectorPreviewHeight({ width: 320, height: 2000 }, METRICS)).toBe(240);
        // Already small: unchanged
        expect(vectorPreviewHeight({ width: 160, height: 90 }, METRICS)).toBe(90);
    });

    it('agrees with the raster fit when only the width binds', () => {
        const sheet = { width: 1280, height: 640 };
        expect(vectorPreviewHeight(sheet, METRICS)).toBe(rasterPreviewHeight(sheet, METRICS));
    });
});

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const CHROME_CSS = readFileSync(
    path.join(ROOT, 'packages', 'styles', 'src', 'chrome', 'base.css'),
    'utf8'
);

/**
The declaration body of one selector, without its braces.
*/
const ruleBody = (selector: string): string => {
    const start = CHROME_CSS.indexOf(`${selector} {`);
    if (start === -1) {
        throw new Error(`base.css has no \`${selector}\` rule`);
    }
    return CHROME_CSS.slice(start, CHROME_CSS.indexOf('}', start));
};

const declaration = (body: string, property: string): string => {
    const match = new RegExp(String.raw`(?:^|[\s;])${property}\s*:\s*([^;]+);`, 'u').exec(body);
    if (match?.[1] === undefined) {
        throw new Error(`no \`${property}\` declaration in:\n${body}`);
    }
    return match[1].trim();
};

/**
The first numeric length in a value (`14px`, `1px solid …`, `320px`).
*/
const length = (value: string): number => {
    const match = /(?<value>-?\d*\.?\d+)/u.exec(value);
    if (match?.groups?.value === undefined) {
        throw new Error(`no length in \`${value}\``);
    }
    return Number(match.groups.value);
};

describe('RISK-pkg-ui-03 PREVIEW_STRIP mirrors `.modal-preview`', () => {
    it('derives the strip geometry from chrome/base.css', () => {
        const strip = ruleBody('.modal-preview');
        const image = ruleBody('.modal-preview img');

        // A single `padding` value applies to all four sides; the reserved chrome is the vertical
        // pair plus the bottom border that the strip's box height includes.
        const padding = length(declaration(strip, 'padding'));
        const border = length(declaration(strip, 'border-bottom'));

        expect(PREVIEW_STRIP).toEqual({
            minHeight: length(declaration(strip, 'min-height')),
            chrome: padding * 2 + border,
            maxWidth: length(declaration(image, 'max-width')),
            maxHeight: length(declaration(image, 'max-height')),
        });
    });
});
