/**
 * Contract tests for the shared filename normalisation (`REQ-pkg-ui-08`, and REQ-06 filename
 * sanitising requirements; the live dialog behavior stays covered by the apps' e2e suites).
 */
import { describe, expect, it } from 'vitest';

import { normalizeFilename } from '../../src/index';

describe('REQ-pkg-ui-08 normalizeFilename', () => {
    it('trims and appends the missing extension', () => {
        expect(normalizeFilename('  my model  ', 'fallback.png', 'png')).toBe('my model.png');
    });

    it('keeps an extension already present, case-insensitively', () => {
        expect(normalizeFilename('named.svg', 'fallback.svg', 'svg')).toBe('named.svg');
        expect(normalizeFilename('named.PNG', 'fallback.png', 'png')).toBe('named.PNG');
    });

    it('strips path separators and reserved characters', () => {
        expect(normalizeFilename(String.raw`a/b\c:d*e?f"g<h>i|j`, 'fallback.png', 'png')).toBe(
            'abcdefghij.png'
        );
    });

    it('falls back when nothing usable remains', () => {
        expect(normalizeFilename(' '.repeat(3), 'fallback.png', 'png')).toBe('fallback.png');
    });
});
