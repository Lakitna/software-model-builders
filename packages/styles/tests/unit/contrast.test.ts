/**
 * Contract tests for the shared WCAG contrast maths: the sRGB channel curve, relative
 * luminance for a hex colour (optional `#`, non-hex falling back to 0), and the contrast
 * ratio's 21:1 maximum, symmetry and alpha handling.
 */
import { describe, expect, it } from 'vitest';

import { channelLuminance, contrastRatio, relativeLuminance } from '../../src/index';

describe('contrast maths', () => {
    it('maps 8-bit channels through the sRGB curve', () => {
        expect(channelLuminance(0)).toBeCloseTo(0, 5);
        expect(channelLuminance(255)).toBeCloseTo(1, 5);
        // Below the linear threshold (10/255 < 0.03928): pure linear segment.
        expect(channelLuminance(10)).toBeCloseTo(10 / 255 / 12.92, 5);
    });

    it('computes relative luminance for black and white', () => {
        expect(relativeLuminance('#000000')).toBeCloseTo(0, 5);
        expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
        // The leading '#' is optional.
        expect(relativeLuminance('ffffff')).toBeCloseTo(1, 5);
    });

    it('returns 0 for anything that is not a 6-digit hex color', () => {
        expect(relativeLuminance('#ff00')).toBe(0);
        expect(relativeLuminance('rebeccapurple')).toBe(0);
    });

    it('puts black-on-white at the 21:1 maximum', () => {
        expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    });

    it('is symmetric and ignores alpha suffixes', () => {
        expect(contrastRatio('#1e232b', '#e8eaee')).toBe(contrastRatio('#e8eaee', '#1e232b'));
        expect(contrastRatio('#00000080', '#ffffff')).toBeCloseTo(21, 1);
    });
});
