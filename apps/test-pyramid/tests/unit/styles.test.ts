/**
 * Component tests for the style registry and each style's structure (RISK-app-pyr-35).
 *
 * Style ids are public API — they live in shared links and stored preferences, so the
 * literal list is asserted. The per-style check pins the *shape* of a style (fills/label/frame
 * signature) so a refactor cannot silently drop a visual language while every screenshot still
 * happens to exist.
 */
import { describe, expect, it } from 'vitest';

import { STYLES } from '../../src/styles';
import type { PyramidStyle } from '../../src/styles/types';

const EXPECTED_IDS = ['classic', 'draftsman', 'contrast', 'toon', 'de-stijl', 'unicorn', 'bartosz'];

const EXPECTED_NAMES = [
    'Classic',
    'Draftsman',
    'High contrast',
    'Cartoon',
    'De Stijl',
    'Unicorn',
    'Bartosz',
];

const EXPECTED_SIGNATURES: Record<string, { fills: string; label: string; frame: string }> = {
    classic: { fills: 'solid', label: 'chip', frame: 'none' },
    draftsman: { fills: 'pattern', label: 'plain-halo', frame: 'double' },
    contrast: { fills: 'solid', label: 'chip', frame: 'none' },
    toon: { fills: 'solid', label: 'bubble', frame: 'single' },
    'de-stijl': { fills: 'solid', label: 'plate', frame: 'single' },
    unicorn: { fills: 'gradient', label: 'bubble', frame: 'single' },
    bartosz: { fills: 'solid', label: 'chip', frame: 'none' },
};

describe('style registry', () => {
    it('exposes the seven styles in their documented order', () => {
        expect(STYLES.map((style) => style.id)).toEqual(EXPECTED_IDS);
        expect(STYLES.map((style) => style.name)).toEqual(EXPECTED_NAMES);
    });
});

describe.each(STYLES.map((style) => [style.id, style] as const))(
    'style "%s" structure',
    (_id: string, style: PyramidStyle) => {
        it('keeps its fill, label and frame signature', () => {
            const expected = EXPECTED_SIGNATURES[style.id];

            expect(style.fills.mode).toBe(expected.fills);
            expect(style.label.mode).toBe(expected.label);
            expect(style.frame).toBe(expected.frame);
        });
    }
);
