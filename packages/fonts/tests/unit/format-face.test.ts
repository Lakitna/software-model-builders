/**
 * Unit tests for the font generator's entry emitter: `quoteTsString()` escapes families and URLs
 * for single-quoted TypeScript string literals, and `formatFace()` reproduces Prettier's one-line
 * and multiline layouts on the escaped form.
 */
import { describe, expect, it } from 'vitest';

import { formatFace, quoteTsString } from '../../scripts/format-face';

describe('quoteTsString', () => {
    it('leaves a quote-free value as a single-quoted literal', () => {
        expect(quoteTsString('Jost')).toBe("'Jost'");
    });

    it('escapes apostrophes and backslashes', () => {
        expect(quoteTsString(String.raw`O'Reilly\Sans`)).toBe(String.raw`'O\'Reilly\\Sans'`);
    });
});

describe('formatFace', () => {
    it('emits a short quote-free face on one line', () => {
        expect(
            formatFace({
                family: 'Jost',
                weight: 400,
                url: '../fonts/jost-latin-400-f94cffda16.woff2',
            })
        ).toBe(
            "    { family: 'Jost', weight: 400, url: '../fonts/jost-latin-400-f94cffda16.woff2' },"
        );
    });

    it('emits a quote-free face over 100 characters as a multiline object', () => {
        expect(
            formatFace({
                family: 'Atkinson Hyperlegible',
                weight: 400,
                url: '../fonts/atkinson-hyperlegible-latin-400-d64ba838ef.woff2',
            })
        ).toBe(
            [
                '    {',
                "        family: 'Atkinson Hyperlegible',",
                '        weight: 400,',
                "        url: '../fonts/atkinson-hyperlegible-latin-400-d64ba838ef.woff2',",
                '    },',
            ].join('\n')
        );
    });

    it('escapes an apostrophe in family and a quote and backslash in url', () => {
        const family = String.raw`O'Reilly\Sans`;
        const url = String.raw`../fonts/o'neil\x.woff2`;

        expect(formatFace({ family, weight: 400, url })).toBe(
            String.raw`    { family: 'O\'Reilly\\Sans', weight: 400, url: '../fonts/o\'neil\\x.woff2' },`
        );
    });
});
