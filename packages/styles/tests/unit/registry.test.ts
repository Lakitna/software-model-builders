/**
 * Contract tests for the generic style registry (backs RISK-pkg-styles-05 style-id stability —
 * the ids themselves are app data; the *machinery* is shared).
 */
import { describe, expect, it } from 'vitest';

import { DEFAULT_STYLE_ID, createStyleRegistry } from '../../src/index';

interface FakeStyle {
    id: string;
    name: string;
}

const classic: FakeStyle = { id: 'classic', name: 'Classic' };
const toon: FakeStyle = { id: 'toon', name: 'Toon' };

const registry = createStyleRegistry<FakeStyle>([classic, toon]);

describe('RISK-pkg-styles-05 style registry', () => {
    it('defaults the fallback id to classic', () => {
        expect(DEFAULT_STYLE_ID).toBe('classic');
    });

    it('resolves known ids', () => {
        expect(registry.getStyle('toon')).toBe(toon);
    });

    it('falls back for unknown or absent ids (forward-compat)', () => {
        expect(registry.getStyle('no-such-style')).toBe(classic);
        expect(registry.getStyle(undefined)).toBe(classic);
    });

    it('validates ids, undefined-safe', () => {
        expect(registry.isValidStyleId('toon')).toBe(true);
        expect(registry.isValidStyleId('no-such-style')).toBe(false);
        expect(registry.isValidStyleId(undefined)).toBe(false);
    });

    it('throws when the fallback id is missing', () => {
        expect(() => createStyleRegistry<FakeStyle>([toon])).toThrow(/classic/u);
    });

    it('honours an explicit fallback id', () => {
        const custom = createStyleRegistry<FakeStyle>([classic, toon], 'toon');
        expect(custom.getStyle('no-such-style')).toBe(toon);
    });
});
