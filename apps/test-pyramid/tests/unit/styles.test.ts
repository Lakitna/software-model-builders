/**
 * Component tests for the style registry and each style's structure (REQ-pkg-styles-01,
 * REQ-app-pyr-06).
 *
 * Style ids are public API — they live in shared links and stored preferences, so the
 * literal list is asserted. The per-style checks pin the *shape* of a style (roles, palette
 * keys, chrome tokens, fills/label/frame signature) so a refactor cannot silently drop a
 * visual language while every screenshot still happens to exist.
 */
import { describe, expect, it } from 'vitest';

import { PATTERN_TILE } from '@repo/styles';

import { DEFAULT_STYLE_ID, STYLES, getStyle, isValidStyleId } from '../../src/styles';
import type { PyramidStyle } from '../../src/styles/types';
import { contrastRatio } from '../../src/styles/validate';

const EXPECTED_IDS = ['classic', 'draftsman', 'contrast', 'toon', 'de-stijl', 'unicorn', 'bartosz'];

const ROLE_NAMES = ['title', 'label', 'notes', 'descriptor', 'attribution'] as const;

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

const CANVAS_KEYS = [
    'background',
    'separator',
    'notes',
    'hint',
    'chip',
    'chipStroke',
    'chipText',
    'title',
    'ink',
] as const;

const REQUIRED_CHROME_TOKENS = [
    '--background',
    '--surface',
    '--border',
    '--text',
    '--text-muted',
    '--accent',
    '--danger',
    '--hover',
    '--font-ui',
] as const;

const HEX_COLOR = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/iu;

const THEMES = ['light', 'dark'] as const;

/**
Primary-button text is 14px at normal weight, so 4.5:1 applies (WCAG 1.4.3) — not the 3:1
large-text threshold. Styles whose accent is a light colour must set a dark `--accent-ink`.
*/

// Role families are quoted CSS tokens (`'Patrick Hand'`); the manifest lists bare names.
function unquote(family: string): string {
    return family.replaceAll(/^['"]|['"]$/gu, '');
}

describe('style registry', () => {
    it('exposes the seven styles in their documented order', () => {
        expect(STYLES.map((style) => style.id)).toEqual(EXPECTED_IDS);
        expect(STYLES.map((style) => style.name)).toEqual(EXPECTED_NAMES);
    });

    it('keeps ids and names unique', () => {
        expect(new Set(STYLES.map((style) => style.id)).size).toBe(STYLES.length);
        expect(new Set(STYLES.map((style) => style.name)).size).toBe(STYLES.length);
    });

    it('defaults to classic and falls back to it for unknown ids', () => {
        expect(DEFAULT_STYLE_ID).toBe('classic');
        expect(getStyle(undefined).id).toBe(DEFAULT_STYLE_ID);
        expect(getStyle('does-not-exist').id).toBe(DEFAULT_STYLE_ID);
        expect(getStyle('unicorn').id).toBe('unicorn');
    });

    it('validates ids', () => {
        for (const id of EXPECTED_IDS) {
            expect(isValidStyleId(id)).toBe(true);
        }
        expect(isValidStyleId('nope')).toBe(false);
        expect(isValidStyleId('')).toBe(false);
        expect(isValidStyleId(undefined)).toBe(false);
    });
});

describe.each(STYLES.map((style) => [style.id, style] as const))(
    'style "%s" structure',
    (id: string, style: PyramidStyle) => {
        it('has every typography role with a positive size and weight', () => {
            const { roles } = style.typography;
            const roleNames = Object.keys(roles);

            expect(roleNames).toHaveLength(ROLE_NAMES.length);
            for (const roleName of ROLE_NAMES) {
                expect(roleNames).toContain(roleName);
                const role = roles[roleName];
                expect(role.size).toBeGreaterThan(0);
                expect(role.weight).toBeGreaterThan(0);
            }
            expect(roles.notes.lineHeight).toBeGreaterThan(0);
            expect(roles.descriptor.lineHeight).toBeGreaterThan(0);
            expect(style.typography.fallback).not.toBe('');
        });

        it('declares only typefaces it also bundles', () => {
            const declared = new Set(
                style.typography.fonts.map(([family, weight]) => `${family}@${String(weight)}`)
            );

            for (const roleName of ROLE_NAMES) {
                const role = style.typography.roles[roleName];
                if (role.family === '') {
                    continue;
                }
                expect(
                    declared.has(`${unquote(role.family)}@${String(role.weight)}`),
                    `${id}: ${role.family} ${String(role.weight)} is not in typography.fonts`
                ).toBe(true);
            }
        });

        it('defines both canvas palettes with valid colours', () => {
            for (const theme of THEMES) {
                const palette = style.canvas[theme];
                for (const key of CANVAS_KEYS) {
                    expect(palette[key], `${id}/${theme}/${key}`).toMatch(HEX_COLOR);
                }
            }
        });

        it('has a coherent layout', () => {
            const { layout } = style;

            expect(layout.padding).toBeGreaterThan(0);
            expect(layout.minLayerHeight).toBeGreaterThan(0);
            expect(layout.minLayerHeight).toBeLessThanOrEqual(layout.maxLayerHeight);
            expect(layout.baseUnit).toBeGreaterThan(0);
            expect(layout.targetAspect).toBeGreaterThan(0);
            expect(layout.legendWidth).toBeGreaterThan(0);
        });

        it('keeps its fill, label and frame signature', () => {
            const expected = EXPECTED_SIGNATURES[style.id];

            expect(style.fills.mode).toBe(expected.fills);
            expect(style.label.mode).toBe(expected.label);
            expect(style.frame).toBe(expected.frame);
        });

        it('tiles its hatches at the one shared size', () => {
            // A hatch picked in one style must read like the same hatch in another; the per-layer
            // `patternScale` is the knob for a denser or looser tile.
            expect(style.fills.patternSpacing).toBe(PATTERN_TILE);
        });

        it('hatches at every position of its cycle', () => {
            if (style.fills.mode !== 'pattern') {
                return;
            }
            // A bare-paper entry would make every sixth layer paint nothing. "No fill" is the alpha
            // row's job, not a pattern, so the cycle holds hatches only.
            for (const pattern of style.fills.patterns) {
                expect(pattern.name).not.toBe('none');
            }
        });

        it('ships the fills its mode requires', () => {
            const { fills } = style;

            switch (fills.mode) {
                case 'pattern': {
                    expect(fills.patterns.length).toBeGreaterThan(0);
                    break;
                }
                case 'gradient': {
                    const gradients = fills.gradients ?? [];
                    expect(gradients.length).toBeGreaterThan(0);
                    for (const gradient of gradients) {
                        expect(gradient.stops.length).toBeGreaterThanOrEqual(2);
                        for (const stop of gradient.stops) {
                            expect(stop).toMatch(HEX_COLOR);
                        }
                    }
                    break;
                }
                case 'solid': {
                    break;
                }
                default: {
                    break;
                }
            }
        });

        it('provides the full chrome token set for both themes', () => {
            for (const theme of THEMES) {
                const tokens = style.chrome[theme];
                for (const token of REQUIRED_CHROME_TOKENS) {
                    expect(tokens[token], `${id}/${theme}/${token}`).toBeTruthy();
                }
            }
        });

        if (id === 'contrast') {
            return;
        } // High contrast inverts its primary button (21:1).

        for (const theme of THEMES) {
            const key = `${id}:${theme}`;

            it(`keeps primary-button text readable on the accent (${theme})`, () => {
                const tokens = style.chrome[theme];
                const accent = tokens['--accent'];
                const ink = tokens['--accent-ink'] ?? '#ffffff';
                const ratio = contrastRatio(ink, accent);

                expect(
                    ratio,
                    `${key}: ${ink} on ${accent} = ${ratio.toFixed(2)}:1`
                ).toBeGreaterThanOrEqual(4.5);
            });
        }
    }
);
