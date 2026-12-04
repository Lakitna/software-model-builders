/**
 * Contract tests for the fill menu's data half: the preset row, the chips, the selection value and
 * the vocabulary that turns a `<select>` value into a choice. The pyramid and the graph read the
 * selection value to pick the active chip and the opening tab, so a wrong mapping shows up as "the
 * picker opened on the wrong tab" — too late, and only in one app.
 */
import { describe, expect, it } from 'vitest';

import type { MutableShapeFill, ShapeFill, StyleFills } from '../../src/index';
import {
    PATTERN_LABELS,
    PRESET_SWATCH_LIMIT,
    applyFillChoiceToShape,
    fillChipsFor,
    fillChoiceOf,
    fillSelectionFor,
    gradientForShape,
    isPatternName,
    patternTile,
    presetSwatchesFor,
} from '../../src/index';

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

const ANGLED: StyleFills = {
    ...GRADIENT,
    gradients: [{ stops: ['#ff9a9e', '#fad0c4'] }, { stops: ['#a18cd1', '#fbc2eb'], angle: 60 }],
};

const PALETTE = ['#111111', '#222222'];

describe('RISK-pkg-styles-08 presetSwatchesFor', () => {
    it('lists the palette first, then hatches, then gradient stops', () => {
        const swatches = presetSwatchesFor({ fills: PATTERNED, palette: PALETTE });

        expect(swatches.map((swatch) => swatch.color)).toEqual(['#111111', '#222222', '#b3455a']);
        expect(swatches.at(0)?.label).toBe('Palette 1');
        expect(swatches.at(2)?.label).toBe('Diagonal hatch');
    });

    it('skips the `none` hatch colour and hatches that have none', () => {
        const swatches = presetSwatchesFor({ fills: PATTERNED, palette: undefined });

        // Only `diag45` carries a colour; `cross` has none and `none` paints nothing.
        expect(swatches).toEqual([{ color: '#b3455a', label: 'Diagonal hatch' }]);
    });

    it('lifts gradient stops out of every gradient', () => {
        const swatches = presetSwatchesFor({ fills: GRADIENT, palette: undefined });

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
        });

        expect(swatches.map((swatch) => swatch.color)).toEqual(['#111111']);
    });

    it('normalizes every colour it offers, so a model can never receive junk', () => {
        const swatches = presetSwatchesFor({
            fills: { ...SOLID, gradients: [{ stops: ['rgb(0, 0, 255)', '#FFF'] }] },
            palette: ['#ABC'],
        });

        expect(swatches.map((swatch) => swatch.color)).toEqual(['#aabbcc', '#0000ff', '#ffffff']);
    });

    it('caps the row at the published limit', () => {
        const palette = Array.from(
            { length: PRESET_SWATCH_LIMIT + 8 },
            (_, index) => `#${index.toString(16).padStart(6, '0')}`
        );
        const swatches = presetSwatchesFor({ fills: PATTERNED, palette });

        expect(swatches).toHaveLength(PRESET_SWATCH_LIMIT);
    });

    it('offers nothing when the style paints no colour of its own', () => {
        // Classic is data-driven: no palette, no hatches, no gradient stops. The picker then hides
        // the preset row entirely rather than inventing an entry.
        const swatches = presetSwatchesFor({ fills: SOLID, palette: undefined });

        expect(swatches).toEqual([]);
    });
});

/**
The chip's mask and the painted `<pattern>` are two renderings of one tile. This is the anti-drift
assertion: the mask must contain exactly the path `patternTile` describes, and repeat at the tile edge.
*/
describe('RISK-pkg-styles-08 fillChipsFor hatch masks', () => {
    const chips = fillChipsFor({
        fills: PATTERNED,
        shape: { color: '#ffffff' },
        color: '#ffffff',
        index: 0,
        ink: '#000000',
    });

    function maskSvg(name: string): string {
        const chip = chips.patterns.find((entry) => entry.value === `pat:${name}`);
        const mask = chip?.mask ?? '';
        return decodeURIComponent(mask.slice(mask.indexOf(',') + 1, -2));
    }

    it('draws the hatch from the shared tile', () => {
        const tile = patternTile('diag45', PATTERNED.patternSpacing, PATTERNED.patternStroke);
        const expected = tile.shape.kind === 'path' ? tile.shape.d : '';

        expect(maskSvg('diag45')).toContain(`d="${expected}"`);
        expect(maskSvg('diag45')).toContain('width="10" height="10"');
    });

    it('draws the dot hatch as the same circle the defs draw', () => {
        expect(maskSvg('dots')).toContain('<circle cx="5" cy="5" r="2.2"');
    });

    it('gives every chip the tile size its mask repeats at', () => {
        for (const name of ['diag45', 'diag-45', 'cross', 'horizontal', 'dots']) {
            const chip = chips.patterns.find((entry) => entry.value === `pat:${name}`);
            expect(chip?.maskSize).toBe('10px 10px');
        }
    });
});

/**
The `Custom gradient` chip, its stop row and its Angle row must show the ramp a click applies:
`gradientForShape()` is the resolver both the renderer and `applyFillChoiceToShape` use, so the chip
cannot promise a ramp the click does not write.
*/
describe('RISK-pkg-styles-08 fillChipsFor gradient seed', () => {
    const INK = '#000000';

    it('shows the colour-plus-shade seed when a solid policy carries unapplied gradients', () => {
        const fills: StyleFills = {
            ...SOLID,
            gradients: [{ stops: ['#ff9a9e', '#fad0c4', '#fbc2eb'] }],
        };
        const shape: ShapeFill = { color: '#c0392b' };
        const chips = fillChipsFor({ fills, shape, color: '#c0392b', index: 0, ink: INK });
        const draft: MutableShapeFill = { color: '#c0392b' };

        applyFillChoiceToShape(
            draft,
            { kind: 'customGradient' },
            { fills, index: 0, colour: '#c0392b', ink: INK }
        );

        const appliedStops = draft.gradientColors ?? [];
        expect(chips.gradientStops.map((chip) => chip.background)).toEqual(appliedStops);
        // The style ramp is not what the click writes: two seed stops, not three style stops.
        expect(chips.gradientStops).toHaveLength(2);
        expect(chips.gradients[0]?.background).toBe(
            `linear-gradient(${String(chips.gradientAngle)}deg, ${appliedStops.join(', ')})`
        );
    });

    it('shows the style gradient at the shape index when the style is gradient-filled', () => {
        const shape: ShapeFill = { color: '#c0392b' };
        const chips = fillChipsFor({
            fills: GRADIENT,
            shape,
            color: '#c0392b',
            index: 1,
            ink: INK,
        });
        const draft: MutableShapeFill = { color: '#c0392b' };

        applyFillChoiceToShape(
            draft,
            { kind: 'customGradient' },
            { fills: GRADIENT, index: 1, colour: '#c0392b', ink: INK }
        );

        expect(chips.gradientStops.map((chip) => chip.background)).toEqual(draft.gradientColors);
        // The cycle entry the shape paints, not the style's first gradient.
        expect(chips.gradientAngle).toBe(gradientForShape(GRADIENT, shape, 1)?.angle);
    });

    it("shows the style ramp's angle for a hand-picked colour", () => {
        const shape: ShapeFill = { color: '#c0392b', colorCustom: true };
        const chips = fillChipsFor({
            fills: ANGLED,
            shape,
            color: '#c0392b',
            index: 1,
            ink: INK,
        });
        const draft: MutableShapeFill = { color: '#c0392b', colorCustom: true };

        applyFillChoiceToShape(
            draft,
            { kind: 'customGradient' },
            { fills: ANGLED, index: 1, colour: '#c0392b', ink: INK }
        );

        expect(chips.gradientAngle).toBe(60);
        expect(gradientForShape(ANGLED, draft, 1)?.angle).toBe(60);
    });

    it("keeps a hand-picked colour shape's own angle", () => {
        const shape: ShapeFill = { color: '#c0392b', colorCustom: true, gradientAngle: 45 };
        const chips = fillChipsFor({
            fills: ANGLED,
            shape,
            color: '#c0392b',
            index: 1,
            ink: INK,
        });
        const draft: MutableShapeFill = { color: '#c0392b', colorCustom: true, gradientAngle: 45 };

        applyFillChoiceToShape(
            draft,
            { kind: 'customGradient' },
            { fills: ANGLED, index: 1, colour: '#c0392b', ink: INK }
        );

        expect(chips.gradientAngle).toBe(45);
        expect(draft.gradientAngle).toBe(45);
    });

    it('shows the default angle for a hand-picked colour under a solid policy', () => {
        const fills: StyleFills = {
            ...SOLID,
            gradients: [{ stops: ['#ff9a9e', '#fad0c4', '#fbc2eb'] }],
        };
        const chips = fillChipsFor({
            fills,
            shape: { color: '#c0392b', colorCustom: true },
            color: '#c0392b',
            index: 0,
            ink: INK,
        });

        expect(chips.gradientAngle).toBe(135);
    });

    it('ignores an explicit hatch the apply clears, at index 0', () => {
        const shape: ShapeFill = { color: '#c0392b', fillPattern: 'diag45' };
        const chips = fillChipsFor({
            fills: GRADIENT,
            shape,
            color: '#c0392b',
            index: 0,
            ink: INK,
        });
        const draft: MutableShapeFill = { color: '#c0392b', fillPattern: 'diag45' };

        applyFillChoiceToShape(
            draft,
            { kind: 'customGradient' },
            { fills: GRADIENT, index: 0, colour: '#c0392b', ink: INK }
        );

        expect(chips.gradientStops.map((chip) => chip.background)).toEqual(draft.gradientColors);
    });

    it('ignores an explicit hatch the apply clears, at index 1', () => {
        const shape: ShapeFill = { color: '#c0392b', fillPattern: 'diag45' };
        const chips = fillChipsFor({
            fills: GRADIENT,
            shape,
            color: '#c0392b',
            index: 1,
            ink: INK,
        });
        const draft: MutableShapeFill = { color: '#c0392b', fillPattern: 'diag45' };

        applyFillChoiceToShape(
            draft,
            { kind: 'customGradient' },
            { fills: GRADIENT, index: 1, colour: '#c0392b', ink: INK }
        );

        expect(chips.gradientStops.map((chip) => chip.background)).toEqual(draft.gradientColors);
    });

    it('still offers every style ramp alongside Custom gradient on a solid policy', () => {
        const fills: StyleFills = {
            ...SOLID,
            gradients: ['#111111', '#222222', '#333333', '#444444', '#555555', '#666666'].map(
                (stop) => ({ stops: [stop, '#ffffff'] })
            ),
        };
        const chips = fillChipsFor({
            fills,
            shape: { color: '#c0392b' },
            color: '#c0392b',
            index: 0,
            ink: INK,
        });

        expect(chips.gradients.map((chip) => chip.value)).toEqual([
            'grad:custom',
            'grad:0',
            'grad:1',
            'grad:2',
            'grad:3',
            'grad:4',
            'grad:5',
        ]);
    });
});

/**
Re-pressing the active `Custom gradient` chip is not a data change: the shape's own stops and angle
survive because the branch resolves the ramp the chip showed before it clears the shape.
*/
describe('RISK-pkg-styles-08 applyFillChoiceToShape keeps own stops', () => {
    const INK = '#000000';
    const OWN_STOPS = ['#111111', '#222222'];
    const ownStopsShape = (): MutableShapeFill => ({
        color: '#c0392b',
        gradientColors: [...OWN_STOPS],
        gradientAngle: 45,
    });

    it('keeps the own stops and angle of a solid policy shape when Custom gradient is re-pressed', () => {
        const fills: StyleFills = {
            ...SOLID,
            gradients: [{ stops: ['#ff9a9e', '#fad0c4', '#fbc2eb'] }],
        };
        const shape = ownStopsShape();

        applyFillChoiceToShape(
            shape,
            { kind: 'customGradient' },
            { fills, index: 0, colour: '#c0392b', ink: INK }
        );

        expect(shape.gradientColors).toEqual(OWN_STOPS);
        expect(shape.gradientAngle).toBe(45);
    });

    it('keeps the own stops of a gradient style shape instead of the style ramp at its index', () => {
        const shape = ownStopsShape();

        applyFillChoiceToShape(
            shape,
            { kind: 'customGradient' },
            { fills: GRADIENT, index: 1, colour: '#c0392b', ink: INK }
        );

        expect(shape.gradientColors).toEqual(OWN_STOPS);
        expect(shape.gradientColors).not.toEqual(['#a18cd1', '#fbc2eb']);
    });

    it('leaves the chip, the row and the click agreeing on one ramp', () => {
        const shape = ownStopsShape();
        const chips = fillChipsFor({
            fills: GRADIENT,
            shape,
            color: '#c0392b',
            index: 1,
            ink: INK,
        });

        applyFillChoiceToShape(
            shape,
            { kind: 'customGradient' },
            { fills: GRADIENT, index: 1, colour: '#c0392b', ink: INK }
        );

        expect(chips.gradientStops.map((chip) => chip.background)).toEqual(shape.gradientColors);
        expect(chips.gradientAngle).toBe(gradientForShape(GRADIENT, shape, 1)?.angle);
    });
});

/**
The one transition every builder runs. Every case below is a rule the two editors used to reimplement
separately — and got slightly differently (the graph kept a stale `gradientAngle`).
*/
describe('RISK-pkg-styles-08 applyFillChoiceToShape', () => {
    const context = { fills: PATTERNED, index: 1, colour: '#123456', ink: '#000000' };

    it('paints the picked colour and clears every style-driven fill', () => {
        const shape: MutableShapeFill = {
            color: '#ffffff',
            fillPattern: 'diag45',
            patternColor: '#ff0000',
            patternScale: 2,
            gradientColors: ['#111111', '#222222'],
            gradientAngle: 90,
        };

        applyFillChoiceToShape(shape, { kind: 'customColor' }, context);

        // `patternColor` survives on purpose: it is inert without a hatch, and dropping fields the
        // user did not touch would rewrite payloads that are otherwise unchanged.
        expect(shape).toEqual({ color: '#123456', colorCustom: true, patternColor: '#ff0000' });
    });

    it('stores the hatch the chip showed, tinted with the picker colour, and keeps the density', () => {
        const shape: MutableShapeFill = {
            color: '#ffffff',
            colorCustom: true,
            patternScale: 1.5,
            gradientColors: ['#111111', '#222222'],
            gradientAngle: 45,
        };

        applyFillChoiceToShape(shape, { kind: 'pattern', name: 'cross' }, context);

        expect(shape).toEqual({
            color: '#ffffff',
            fillPattern: 'cross',
            patternColor: '#123456',
            patternScale: 1.5,
        });
    });

    it('drops the hatch density when the shape stops hatching', () => {
        const shape: MutableShapeFill = { color: '#ffffff', fillPattern: 'dots', patternScale: 3 };

        applyFillChoiceToShape(shape, { kind: 'customColor' }, context);

        expect(shape.patternScale).toBeUndefined();
    });

    it('leaves nothing behind for style default', () => {
        const shape: MutableShapeFill = {
            color: '#ffffff',
            colorCustom: true,
            fillPattern: 'diag45',
            patternScale: 2,
            gradientColors: ['#111111', '#222222'],
            gradientAngle: 270,
        };

        applyFillChoiceToShape(shape, { kind: 'styleDefault' }, context);

        expect(shape).toEqual({ color: '#ffffff' });
    });

    it('seeds a custom gradient from the style gradient the shape was showing', () => {
        const shape: MutableShapeFill = { color: '#ffffff' };

        applyFillChoiceToShape(
            shape,
            { kind: 'customGradient' },
            { ...context, fills: GRADIENT, index: 1 }
        );

        expect(shape.gradientColors).toEqual(['#a18cd1', '#fbc2eb']);
    });

    it('seeds colour plus a shade when the style ships no gradients', () => {
        const shape: MutableShapeFill = { color: '#ffffff' };

        applyFillChoiceToShape(shape, { kind: 'customGradient' }, { ...context, fills: SOLID });

        // Halfway to the far end of the scale: #123456 is dark, so it lightens toward white.
        expect(shape.gradientColors).toEqual(['#123456', '#899aab']);
    });

    it('copies the chosen style gradient and clears a hand-picked colour', () => {
        const shape: MutableShapeFill = { color: '#ffffff', colorCustom: true, gradientAngle: 90 };

        applyFillChoiceToShape(
            shape,
            { kind: 'styleGradient', index: 0 },
            { ...context, fills: GRADIENT }
        );

        expect(shape).toEqual({
            color: '#ffffff',
            gradientColors: ['#ff9a9e', '#fad0c4'],
            gradientAngle: 90,
        });
    });

    it('leaves a gradient shape without stops when the style ships none that index', () => {
        const shape: MutableShapeFill = { color: '#ffffff' };

        applyFillChoiceToShape(
            shape,
            { kind: 'styleGradient', index: 3 },
            { ...context, fills: GRADIENT }
        );

        expect(shape.gradientColors).toBeUndefined();
    });

    it('drops the direction when the shape leaves a gradient (the drift the copies had)', () => {
        // REGRESSION: the graph's copy forgot this, so a curve that stopped being a gradient kept a
        // stale angle that came back the next time it gained stops.
        const shape: MutableShapeFill = {
            color: '#ffffff',
            gradientColors: ['#111111', '#222222'],
            gradientAngle: 210,
        };

        applyFillChoiceToShape(shape, { kind: 'customColor' }, context);

        expect(shape.gradientAngle).toBeUndefined();
    });
});

describe('RISK-pkg-styles-08 fillSelectionFor', () => {
    it('reports what the shape paints, in the menu vocabulary', () => {
        expect(fillSelectionFor({ color: '#123456' })).toBe('');
        expect(fillSelectionFor({ color: '#123456', fillPattern: 'dots' })).toBe('pat:dots');
        expect(fillSelectionFor({ color: '#123456', gradientColors: ['#111111', '#222222'] })).toBe(
            'grad:custom'
        );
    });

    it('follows the fill rule: a hand-picked colour beats a hatch, a hatch beats the stops', () => {
        expect(
            fillSelectionFor({
                color: '#123456',
                colorCustom: true,
                fillPattern: 'dots',
                gradientColors: ['#111111', '#222222'],
            })
        ).toBe('color');

        expect(
            fillSelectionFor({
                color: '#123456',
                fillPattern: 'dots',
                gradientColors: ['#111111', '#222222'],
            })
        ).toBe('pat:dots');
    });
});

describe('RISK-pkg-styles-08 fillChoiceOf', () => {
    it('reads every value the menu can produce', () => {
        expect(fillChoiceOf('')).toEqual({ kind: 'styleDefault' });
        expect(fillChoiceOf('color')).toEqual({ kind: 'customColor' });
        expect(fillChoiceOf('grad:custom')).toEqual({ kind: 'customGradient' });
        expect(fillChoiceOf('pat:diag45')).toEqual({ kind: 'pattern', name: 'diag45' });
    });

    it('reads a style gradient by index', () => {
        expect(fillChoiceOf('grad:0')).toEqual({ kind: 'styleGradient', index: 0 });
        expect(fillChoiceOf('grad:3')).toEqual({ kind: 'styleGradient', index: 3 });
    });

    it('refuses anything that is not a fill', () => {
        expect(fillChoiceOf('pat:nope')).toBeUndefined();
        expect(fillChoiceOf('grad:x')).toBeUndefined();
        expect(fillChoiceOf('grad:-1')).toBeUndefined();
        expect(fillChoiceOf('grad:1.5')).toBeUndefined();
        expect(fillChoiceOf('bogus')).toBeUndefined();
    });

    it('round-trips what fillSelectionFor reports', () => {
        const shapes: readonly ShapeFill[] = [
            { color: '#123456' },
            { color: '#123456', colorCustom: true },
            { color: '#123456', fillPattern: 'cross' },
            { color: '#123456', gradientColors: ['#111111', '#222222'] },
        ];

        for (const shape of shapes) {
            expect(fillChoiceOf(fillSelectionFor(shape))).toBeDefined();
        }
    });
});

describe('RISK-pkg-styles-08 isPatternName', () => {
    it('accepts exactly the names in the register', () => {
        for (const name of Object.keys(PATTERN_LABELS)) {
            expect(isPatternName(name)).toBe(true);
        }
        expect(isPatternName('nope')).toBe(false);
        expect(isPatternName('')).toBe(false);
        expect(isPatternName(42)).toBe(false);
        expect(isPatternName(undefined)).toBe(false);
        expect(isPatternName({ name: 'dots' })).toBe(false);
    });
});

describe('RISK-pkg-styles-08 PATTERN_LABELS', () => {
    it('labels every hatch, and keeps none in the register without offering it', () => {
        expect(PATTERN_LABELS).toEqual({
            none: 'Plain (no fill)',
            diag45: 'Diagonal hatch',
            'diag-45': 'Reverse diagonal hatch',
            cross: 'Cross hatch',
            dots: 'Dots',
            horizontal: 'Horizontal lines',
        });
    });
});
