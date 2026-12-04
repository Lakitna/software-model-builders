/**
 * Component tests for the per-layer fill menu (RISK-app-pyr-43).
 *
 * The menu's contents are pure data: which fills a style offers, and which one a layer is showing.
 * These replace the browser tests that opened the toolbar only to read a `<select>`'s options —
 * the toolbar's job is to map this list onto elements, and that mapping is covered by the one
 * interaction test that still drives a fill change end to end.
 */
import { describe, expect, it } from 'vitest';

import {
    PATTERN_LABELS,
    fillChipsFor,
    fillOptionsFor,
    fillSelectionFor,
} from '../../src/fill-options';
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

const INK = '#000000';

function chipsFor(
    style: Parameters<typeof fillChipsFor>[0],
    subject: GeneratorLayer = layer(),
    index = 0
): ReturnType<typeof fillChipsFor> {
    return fillChipsFor(style, subject, subject.color, index, INK);
}

describe('fillOptionsFor', () => {
    it('always offers the style default, a custom colour and a custom gradient, in that order', () => {
        expect(labels(classic)).toEqual(['Style default', 'Custom color', 'Custom gradient']);
        expect(values(classic)).toEqual(['', 'color', 'grad:custom']);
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

    it('offers a custom gradient even in a style that ships none', () => {
        // No style may limit what can be authored: classic ships no gradients, and still has the way in.
        expect(values(unicorn)).toContain('grad:custom');
        expect(values(classic)).toContain('grad:custom');
    });

    it('offers exactly one custom gradient, whatever the layer already carries', () => {
        const withStops = layer({ gradientColors: ['#111111', '#222222'] });
        for (const subject of [layer(), withStops]) {
            expect(
                values(classic, subject).filter((value) => value === 'grad:custom')
            ).toHaveLength(1);
        }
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

describe('fillChipsFor', () => {
    it('offers a gradient in a style that ships none, seeded from the layer colour', () => {
        const chips = chipsFor(classic);

        expect(chips.gradients.map((chip) => chip.label)).toContain('Custom gradient');
        // Two *different* stops: a flat seed would look solid, and the click would read as a no-op.
        expect(chips.gradientStops).toHaveLength(2);
        expect(chips.gradientStops[0]?.background).toBe('#123456');
        expect(chips.gradientStops[1]?.background).not.toBe('#123456');
    });

    it('reports the kind the style paints, so the picker can open on the right tab', () => {
        expect(chipsFor(classic).defaultKind).toBe('color');
        expect(chipsFor(draftsman).defaultKind).toBe('pattern');
        expect(chipsFor(unicorn).defaultKind).toBe('gradient');
    });

    it("reports the hatch the style paints for the shape's position", () => {
        // Draftsman cycles hatches: the same layer paints diag45 at 0 and diag-45 at 1.
        expect(chipsFor(draftsman, layer(), 0).defaultPattern).toBe('diag45');
        expect(chipsFor(draftsman, layer(), 1).defaultPattern).toBe('diag-45');
        // A style-default hatch previews as the hatch, in the style's own colour.
        expect(chipsFor(draftsman).preview).toBe('#b3455a');
        // A solid style has no hatch to report.
        expect(chipsFor(classic).defaultPattern).toBeUndefined();
    });

    it('hands the stops the gradient tab edits back as chips, with their own names', () => {
        const chips = chipsFor(unicorn, layer({ gradientColors: ['#111111', '#222222'] }));

        expect(chips.gradientStops.map((chip) => chip.background)).toEqual(['#111111', '#222222']);
        expect(chips.gradientStops.map((chip) => chip.label)).toEqual([
            'Gradient start',
            'Gradient end',
        ]);
    });
});
