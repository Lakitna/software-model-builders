/**
RISK-app-tam-18 — the marker's picker policy and the draft it hands over.

DOM-free: the policy is pure once the style's fill data is given, and `markerDraft` is the marker's
seam over the shared `toMutable` copy.
*/
import { describe, expect, it } from 'vitest';

import { fillChipsFor, type StyleFills } from '@repo/styles';
import type { ColorPickerFills } from '@repo/ui';

import { markerDraft, markerPickerFills, toMutable } from '../../src/editor/domain/marker';

function pickerFills(): ColorPickerFills {
    const styleFills: StyleFills = {
        mode: 'pattern',
        patterns: [{ name: 'cross' }],
        patternSpacing: 6,
        patternStroke: 1,
        patternOpacity: 1,
    };
    const chips = fillChipsFor({
        fills: styleFills,
        shape: { color: '#1f4e79' },
        color: '#1f4e79',
        index: 0,
        ink: '#000000',
    });
    return {
        value: 'pat:cross',
        chips,
        select: () => chips,
        pattern: { setScale: () => chips },
        selectStop: () => {
            // Inert: the marker policy never asks this picker to change a gradient stop.
        },
    };
}

describe('RISK-app-tam-18 the marker fill policy', () => {
    it('hands a stored fill to the picker as a solid fill, dropping a legacy hatch', () => {
        const draft = markerDraft({
            color: '#1f4e79',
            fillPattern: 'cross',
            patternColor: '#ff0000',
            patternScale: 2,
            opacity: 0.5,
            gradientColors: ['#000000', '#ffffff'],
        });
        expect(draft).toEqual({
            color: '#1f4e79',
            opacity: 0.5,
            gradientColors: ['#000000', '#ffffff'],
        });
        expect(draft).not.toHaveProperty('fillPattern');
        expect(draft).not.toHaveProperty('patternColor');
        expect(draft).not.toHaveProperty('patternScale');
    });

    it('hands the marker picker no pattern scale control', () => {
        const fills = markerPickerFills(pickerFills());
        if (fills === undefined) {
            throw new Error('the marker picker policy handed back no fills');
        }
        expect(fills.pattern).toBeUndefined();
        expect(fills.chips.defaultKind).toBe('color');
        expect(fills.chips.patterns).toEqual([]);
    });

    it("keeps a region's hatch in the shared copy", () => {
        const draft = toMutable({
            color: '#c0392b',
            fillPattern: 'cross',
            patternColor: '#7a1f16',
            patternScale: 1.5,
        });
        expect(draft).toEqual({
            color: '#c0392b',
            fillPattern: 'cross',
            patternColor: '#7a1f16',
            patternScale: 1.5,
        });
    });
});
