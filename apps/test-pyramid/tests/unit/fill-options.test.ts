/**
 * Component tests for the per-layer fill menu (REQ-07).
 *
 * The menu's contents are pure data: which fills a style offers, and which one a layer is showing.
 * These replace the browser tests that opened the toolbar only to read a `<select>`'s options —
 * the toolbar's job is to map this list onto elements, and that mapping is covered by the one
 * interaction test that still drives a fill change end to end.
 */
import { describe, expect, it } from 'vitest';

import { fillOptionsFor, fillSelectionFor, PATTERN_LABELS } from '../../src/fill-options';
import type { GeneratorLayer } from '../../src/model';
import { getStyle } from '../../src/styles';

const classic = getStyle('classic');
const draftsman = getStyle('draftsman');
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
    it('always offers the style default and a custom colour, in that order', () => {
        expect(labels(classic)).toEqual(['Style default', 'Custom color']);
        expect(values(classic)).toEqual(['', 'color']);
    });

    it('adds one option per hatch pattern in a pattern style', () => {
        const options = fillOptionsFor(draftsman, layer());

        expect(options).toContainEqual({ value: 'pat:diag45', label: 'Diagonal hatch' });
        // De-duplicated: a style may reference the same pattern for several palette tokens.
        expect(new Set(options.map((option) => option.value)).size).toBe(options.length);
        // Every pattern option carries the visible label, never the raw token.
        for (const option of options) {
            expect(option.label).not.toBe('');
            expect(option.label).not.toMatch(/^pat:/u);
        }
    });

    it('offers a custom gradient only in a gradient style', () => {
        expect(values(unicorn)).toContain('grad:custom');
        expect(values(classic)).not.toContain('grad:custom');
    });

    it('offers a custom gradient once a layer carries gradient stops, in any style', () => {
        const withStops = layer({ gradientColors: ['#111111', '#222222'] });
        expect(values(classic, withStops)).toContain('grad:custom');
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

    it('does not repeat a pattern the style already offers', () => {
        const hatched = layer({ fillPattern: 'diag45' });
        const options = fillOptionsFor(draftsman, hatched);

        expect(options.filter((option) => option.value === 'pat:diag45')).toHaveLength(1);
    });
});

describe('fillSelectionFor', () => {
    it('shows the style default when the layer has no override', () => {
        expect(fillSelectionFor(layer())).toBe('');
    });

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
