/**
 * Component tests for the WCAG maths and the style contrast claims (REQ-07,
 * REQ-pkg-styles-07).
 *
 * Historical note: bartosz used to ship two mint bands at 1.4:1 on white as a deliberate
 * brand call. The palette has since been changed to purples that all reach 3:1, so
 * `validateAllStyles()` is now empty; do not reintroduce the low-contrast fills.
 */
import { describe, expect, it } from 'vitest';

import { getStyle } from '../../src/styles';
import {
    contrastRatio,
    relativeLuminance,
    validateAllStyles,
    validateStyle,
} from '../../src/styles/validate';

describe('WCAG maths', () => {
    it('computes relative luminance', () => {
        expect(relativeLuminance('#000000')).toBe(0);
        expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 6);
        expect(relativeLuminance('ffffff')).toBeCloseTo(1, 6);
    });

    it('treats an unparseable colour as black', () => {
        expect(relativeLuminance('not-a-colour')).toBe(0);
        expect(relativeLuminance('#fff')).toBe(0);
    });

    it('computes contrast ratios symmetrically', () => {
        expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
        expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
        expect(contrastRatio('#123456', '#123456')).toBeCloseTo(1, 10);
    });

    it('ignores an alpha suffix', () => {
        expect(contrastRatio('#123456', '#ffffff')).toBeCloseTo(
            contrastRatio('#123456ff', '#ffffff'),
            10
        );
    });
});

describe('style contrast claims', () => {
    it('passes the High contrast style at AAA for text', () => {
        expect(validateStyle(getStyle('contrast'), true)).toEqual([]);
    });

    it('exempts styles whose layer boundaries are drawn rather than filled', () => {
        for (const id of ['classic', 'draftsman', 'toon', 'de-stijl', 'unicorn']) {
            expect(validateStyle(getStyle(id), false), id).toEqual([]);
        }
    });

    it('reports no issues for the current palettes', () => {
        const issues = validateStyle(getStyle('bartosz'), false);

        expect(issues).toEqual([]);
    });

    it('validateAllStyles passes every registered style', () => {
        expect(validateAllStyles()).toEqual([]);
    });
});
