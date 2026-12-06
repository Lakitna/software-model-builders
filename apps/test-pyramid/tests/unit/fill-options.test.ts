/**
 * Component tests for the per-layer fill menu (RISK-app-pyr-43).
 *
 * The menu's contents are pure data: which fills a style offers, and which one a layer is showing.
 * These replace the browser tests that opened the toolbar only to read a `<select>`'s options —
 * the toolbar's job is to map this list onto elements, and that mapping is covered by the one
 * interaction test that still drives a fill change end to end.
 */
import { describe, expect, it } from 'vitest';

import { PATTERN_LABELS, fillOptionsFor, fillSelectionFor } from '../../src/fill-options';
import type { GeneratorLayer } from '../../src/model';
import { getStyle } from '../../src/styles';

const classic = getStyle('classic');
const unicorn = getStyle('unicorn');

function layer(overrides: Partial<GeneratorLayer> = {}): GeneratorLayer {
    return { label: 'L', notes: '', color: '#123456', ...overrides };
}

function values(style: Parameters<typeof fillOptionsFor>[0], subject = layer()): string[] {
    return fillOptionsFor(style, subject).map((option) => option.value);
}

function labels(style: Parameters<typeof fillOptionsFor>[0], subject = layer()): string[] {
    return fillOptionsFor(style, subject).map((option) => option.label);
}

describe('fillOptionsFor', () => {
    it('always offers the style default, a custom colour and a custom gradient, in that order', () => {
        expect(labels(classic)).toEqual(['Style default', 'Custom color', 'Custom gradient']);
        expect(values(classic)).toEqual(['', 'color', 'grad:custom']);
    });

    it('offers a custom gradient even in a style that ships none', () => {
        // No style may limit what can be authored: classic ships no gradients, and still has the way in.
        expect(values(unicorn)).toContain('grad:custom');
        expect(values(classic)).toContain('grad:custom');
    });

    it('keeps an inherited pattern selectable after a style switch', () => {
        // The layer is hatched, the style offers no hatches: the override must stay resettable.
        const hatched = layer({ fillPattern: 'dots' });

        expect(values(classic, hatched)).toContain('pat:dots');
        expect(fillOptionsFor(classic, hatched)).toContainEqual({
            value: 'pat:dots',
            label: PATTERN_LABELS.dots,
        });
    });
});

describe('fillSelectionFor', () => {
    it('reports the strongest override the renderer would apply', () => {
        // A hand-picked colour beats an inherited pattern, which beats gradient stops — the same
        // precedence `effectiveLayer*` resolves fills with.
        expect(fillSelectionFor(layer({ colorCustom: true }))).toBe('color');
        expect(fillSelectionFor(layer({ fillPattern: 'diag45' }))).toBe('pat:diag45');
        expect(fillSelectionFor(layer({ gradientColors: ['#111111', '#222222'] }))).toBe(
            'grad:custom'
        );

        expect(
            fillSelectionFor(
                layer({
                    colorCustom: true,
                    fillPattern: 'diag45',
                    gradientColors: ['#111111', '#222222'],
                })
            )
        ).toBe('color');
        expect(
            fillSelectionFor(
                layer({ fillPattern: 'diag45', gradientColors: ['#111111', '#222222'] })
            )
        ).toBe('pat:diag45');
    });
});
