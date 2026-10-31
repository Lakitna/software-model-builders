/**
REQ-app-tam-05 — style ids are public API: they live in share links and stored
preferences, so the shipped list is pinned literally and an unknown id falls back to the default.
*/
import { describe, expect, it } from 'vitest';

import { DEFAULT_STYLE_ID, STYLES, getStyle, isValidStyleId } from '../../src/style';

describe('style registry', () => {
    it('ships exactly these ids', () => {
        expect(STYLES.map((style) => style.id)).toEqual(['skeleton']);
        expect(DEFAULT_STYLE_ID).toBe('skeleton');
    });

    it('falls back to the default for an unknown or missing id', () => {
        expect(getStyle('nope')).toBe(STYLES[0]);
        expect(getStyle(undefined)).toBe(STYLES[0]);
        expect(isValidStyleId('nope')).toBe(false);
        expect(isValidStyleId(undefined)).toBe(false);
        expect(isValidStyleId('skeleton')).toBe(true);
    });
});
