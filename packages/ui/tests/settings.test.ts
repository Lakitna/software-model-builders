/**
 * Contract tests for the settings helpers (backs the apps' REQ-10/12 "settings persist"
 * requirements; the localStorage round-trip itself is covered by the apps' e2e suites, which
 * seed and read real storage).
 */
import { describe, expect, it } from 'vitest';

import { clampPngWidth, isStoredBoolean, textOr, themeOr } from '../src/index';

describe('clampPngWidth', () => {
    it('falls back for non-finite input', () => {
        expect(clampPngWidth(NaN)).toBe(1500);
    });

    it('clamps to the dialog bounds and rounds', () => {
        expect(clampPngWidth(50)).toBe(120);
        expect(clampPngWidth(99_999)).toBe(8000);
        expect(clampPngWidth(799.6)).toBe(800);
    });
});

describe('stored-value guards', () => {
    it('textOr keeps usable strings only', () => {
        expect(textOr('ok', 'fb')).toBe('ok');
        expect(textOr(' '.repeat(3), 'fb')).toBe('fb');
        expect(textOr(42, 'fb')).toBe('fb');
    });

    it('themeOr accepts only the two known themes', () => {
        expect(themeOr('dark', 'light')).toBe('dark');
        expect(themeOr('neon', 'light')).toBe('light');
    });

    it('isStoredBoolean accepts real booleans only', () => {
        expect(isStoredBoolean(false)).toBe(true);
        expect(isStoredBoolean('true')).toBe(false);
    });
});
