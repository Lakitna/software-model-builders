/**
 * Contract tests for the shared filename normalisation (`RISK-pkg-ui-12`; the live dialog behavior
 * stays covered by the apps' e2e suites).
 */
import { describe, expect, it } from 'vitest';

import { normalizeFilename } from '../../src/index';

describe('RISK-pkg-ui-12 normalizeFilename', () => {
    it('trims and appends the missing extension', () => {
        expect(normalizeFilename('  my model  ', 'fallback.png', 'png')).toBe('my model.png');
    });

    it('falls back when nothing usable remains', () => {
        expect(normalizeFilename(' '.repeat(3), 'fallback.png', 'png')).toBe('fallback.png');
    });
});
