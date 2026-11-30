/**
REQ-app-tam-10 / REQ-app-tam-19 — the marker's picker policy and the draft it hands over.

DOM-free: the policy is pure once the style's fill data is given, and `markerDraft` is the marker's
seam over the shared `toMutable` copy.
*/
import { describe, expect, it } from 'vitest';

import { markerDraft, markerFills, toMutable } from '../../src/editor/domain/marker';
import { getStyle } from '../../src/styles';

describe('REQ-app-tam-10 the marker fill policy', () => {
    it("carries the style's gradients but not its hatch cycle", () => {
        const unicorn = getStyle('unicorn');
        const fills = markerFills(unicorn.fills);
        expect(fills.mode).toBe('solid');
        expect(fills.patterns).toEqual([{ name: 'none' }]);
        expect(fills.gradients).toEqual(unicorn.fills.gradients);
    });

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
