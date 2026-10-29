/**
 * Contract tests for the picker's preset row: the colours the active style paints with, flattened
 * and de-duplicated. The fill *menu* is tested through the apps' Playwright suites; this file pins the
 * data half, which is what the picker renders.
 */
import { describe, expect, it } from 'vitest';

import type { StyleFills } from '../src/index';
import { PRESET_SWATCH_LIMIT, presetSwatchesFor } from '../src/index';

const SOLID: StyleFills = {
    mode: 'solid',
    patterns: [{ name: 'none' }],
    patternSpacing: 6,
    patternStroke: 1,
    patternOpacity: 1,
};

const PATTERNED: StyleFills = {
    mode: 'pattern',
    patterns: [{ name: 'diag45', color: '#b3455a' }, { name: 'cross' }, { name: 'none' }],
    patternSpacing: 10,
    patternStroke: 2,
    patternOpacity: 0.75,
};

const GRADIENT: StyleFills = {
    mode: 'gradient',
    patterns: [{ name: 'none' }],
    gradients: [{ stops: ['#ff9a9e', '#fad0c4'] }, { stops: ['#a18cd1', '#fbc2eb'] }],
    patternSpacing: 6,
    patternStroke: 1,
    patternOpacity: 1,
};

const PALETTE = ['#111111', '#222222'];
const INK = '#094f5d';

describe('presetSwatchesFor', () => {
    it('lists the palette first, then hatches, then gradient stops', () => {
        const swatches = presetSwatchesFor({
            fills: PATTERNED,
            palette: PALETTE,
            ink: INK,
        });

        expect(swatches.map((swatch) => swatch.color)).toEqual(['#111111', '#222222', '#b3455a']);
        expect(swatches.at(0)?.label).toBe('Palette 1');
        expect(swatches.at(2)?.label).toBe('Diagonal hatch');
    });

    it('skips the `none` hatch colour and hatches that have none', () => {
        const swatches = presetSwatchesFor({
            fills: PATTERNED,
            palette: undefined,
            ink: INK,
        });

        // Only `diag45` carries a colour; `cross` falls back to ink and `none` paints nothing.
        expect(swatches).toEqual([{ color: '#b3455a', label: 'Diagonal hatch' }]);
    });

    it('lifts gradient stops out of every gradient', () => {
        const swatches = presetSwatchesFor({ fills: GRADIENT, palette: undefined, ink: INK });

        expect(swatches.map((swatch) => swatch.color)).toEqual([
            '#ff9a9e',
            '#fad0c4',
            '#a18cd1',
            '#fbc2eb',
        ]);
        expect(swatches.at(3)?.label).toBe('Gradient stop 2');
    });

    it('de-duplicates case-insensitively across sources', () => {
        const swatches = presetSwatchesFor({
            fills: { ...PATTERNED, patterns: [{ name: 'diag45', color: '#111111' }] },
            palette: ['#111111'],
            ink: INK,
        });

        expect(swatches.map((swatch) => swatch.color)).toEqual(['#111111']);
    });

    it('normalizes every colour it offers, so a model can never receive junk', () => {
        const swatches = presetSwatchesFor({
            fills: { ...SOLID, gradients: [{ stops: ['rgb(0, 0, 255)', '#FFF'] }] },
            palette: ['#ABC'],
            ink: INK,
        });

        expect(swatches.map((swatch) => swatch.color)).toEqual(['#aabbcc', '#0000ff', '#ffffff']);
    });

    it('caps the row at the published limit', () => {
        const palette = Array.from(
            { length: PRESET_SWATCH_LIMIT + 8 },
            (_, index) => `#${index.toString(16).padStart(6, '0')}`
        );
        const swatches = presetSwatchesFor({ fills: PATTERNED, palette, ink: INK });

        expect(swatches).toHaveLength(PRESET_SWATCH_LIMIT);
    });

    it('falls back to the theme ink when the style offers no colour', () => {
        const swatches = presetSwatchesFor({ fills: SOLID, palette: undefined, ink: INK });

        expect(swatches).toEqual([{ color: '#094f5d', label: 'Ink' }]);
    });
});
