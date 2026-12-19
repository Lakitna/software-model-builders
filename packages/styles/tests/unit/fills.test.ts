/**
 * Pins the one fill rule every builder uses.
 *
 * This file is now the only place the precedence is written down, so the cases below are the
 * contract: what a shape's own overrides beat, what the style's cycle supplies, where the palette
 * steps in, and what `colorSource: 'data'` means (skip the *palette*, not the fills).
 */
import { describe, expect, it } from 'vitest';

import type { ShapeFill, StyleFills } from '../../src/index';
import {
    DEFAULT_GRADIENT_ANGLE,
    MAX_GRADIENT_STOPS,
    MAX_PATTERN_SCALE,
    MIN_PATTERN_SCALE,
    clampPatternScale,
    fillForShape,
    gradientForShape,
    insertGradientStop,
    normalizeGradientAngle,
    patternForShape,
    patternTile,
    removeGradientStop,
    shapeOpacity,
    styleGradientAt,
    stylePatternAt,
} from '../../src/index';

const PATTERN_FILLS: StyleFills = {
    mode: 'pattern',
    patterns: [{ name: 'diag45', color: '#b3455a' }, { name: 'cross' }, { name: 'none' }],
    patternSpacing: 10,
    patternStroke: 2,
    patternOpacity: 0.75,
};

const GRADIENT_FILLS: StyleFills = {
    mode: 'gradient',
    patterns: [{ name: 'none' }],
    gradients: [{ stops: ['#ff9a9e', '#fad0c4'] }, { stops: ['#a18cd1', '#fbc2eb'] }],
    patternSpacing: 6,
    patternStroke: 1,
    patternOpacity: 1,
};

const SOLID_FILLS: StyleFills = {
    mode: 'solid',
    patterns: [{ name: 'none' }],
    patternSpacing: 6,
    patternStroke: 1,
    patternOpacity: 1,
};

const PALETTE = ['#111111', '#222222', '#333333'];
const INK = '#000000';
const PREFIX = 'test';

function shape(overrides: Partial<ShapeFill> = {}): ShapeFill {
    const base: ShapeFill = { color: '#abcdef' };
    return Object.assign(base, overrides);
}

/**
The hatch tile, shared by the painted `<pattern>` and the picker's chip masks. The strings below are
the contract: `@repo/svg`'s `patternElement` draws exactly these, so a chip previews the tile it
applies.
*/
describe('RISK-pkg-styles-07 patternTile', () => {
    const DIAG45 = 'M0 10L10 0M-5 5L5 -5M5 15L15 5';
    const DIAG135 = 'M0 0L10 10M-5 5L5 15M5 -5L15 5';

    it('describes every hatch at the given tile size', () => {
        expect(patternTile('diag45', 10, 2)).toEqual({
            size: 10,
            stroke: 2,
            shape: { kind: 'path', d: DIAG45 },
        });
        expect(patternTile('diag-45', 10, 2).shape).toEqual({ kind: 'path', d: DIAG135 });
        expect(patternTile('horizontal', 10, 2).shape).toEqual({ kind: 'path', d: 'M0 5L10 5' });
        expect(patternTile('cross', 10, 2).shape).toEqual({
            kind: 'path',
            d: `${DIAG45} ${DIAG135}`,
        });
    });

    it('draws the dot hatch as a circle inside the tile', () => {
        expect(patternTile('dots', 10, 2).shape).toEqual({
            kind: 'circle',
            cx: 5,
            cy: 5,
            r: 2.2,
        });
    });

    it('draws nothing for `none`', () => {
        expect(patternTile('none', 10, 2).shape).toEqual({ kind: 'path', d: '' });
    });

    it('holds the tile and the stroke inside a visible minimum', () => {
        expect(patternTile('diag45', 0, 0)).toMatchObject({ size: 2, stroke: 1 });
        // A dot has to stay visible in a tile that is barely bigger than it.
        expect(patternTile('dots', 0, 0).shape).toMatchObject({ r: 1.1 });
    });

    it('scales the whole tile with the density, not just its spacing', () => {
        // The caller multiplies the style's spacing by the shape's scale; a 1.5× hatch must tile at
        // 15 units and draw the lines at that spacing too.
        const tile = patternTile('horizontal', 10 * 1.5, 2);

        expect(tile.size).toBe(15);
        expect(tile.shape).toEqual({ kind: 'path', d: 'M0 7.5L15 7.5' });
    });
});

/**
Resolve a fill the way a builder does, so each case stays one line.
*/
function resolve(
    fills: StyleFills,
    overrides: Partial<ShapeFill> = {},
    options: { palette?: readonly string[]; index?: number } = {}
): string {
    return fillForShape({
        fills,
        shape: shape(overrides),
        index: options.index ?? 0,
        ink: INK,
        palette: options.palette,
        prefix: PREFIX,
    });
}

describe('stylePatternAt', () => {
    it('returns the style pattern for the position, tinted by the caller when given', () => {
        expect(stylePatternAt(PATTERN_FILLS, 0, INK)).toStrictEqual({
            name: 'diag45',
            color: '#b3455a',
        });
        expect(stylePatternAt(PATTERN_FILLS, 0, INK, '#00ff00')).toStrictEqual({
            name: 'diag45',
            color: '#00ff00',
        });
    });

    it('wraps the cycle, and falls back to ink when the pattern carries no colour', () => {
        const wrapped = stylePatternAt(PATTERN_FILLS, 3, INK);
        expect(wrapped === undefined ? undefined : wrapped.name).toBe('diag45');
        expect(stylePatternAt(PATTERN_FILLS, 4, INK)).toStrictEqual({
            name: 'cross',
            color: INK,
        });
    });

    it('yields nothing for a style that is not pattern-filled', () => {
        expect(stylePatternAt(SOLID_FILLS, 0, INK)).toBeUndefined();
        expect(stylePatternAt(GRADIENT_FILLS, 0, INK)).toBeUndefined();
    });
});

describe('styleGradientAt', () => {
    it('returns the style gradient for the position, wrapping the cycle', () => {
        const first = styleGradientAt(GRADIENT_FILLS, 0);
        const second = styleGradientAt(GRADIENT_FILLS, 1);
        const wrapped = styleGradientAt(GRADIENT_FILLS, 2);
        expect(first === undefined ? undefined : first.stops).toStrictEqual(['#ff9a9e', '#fad0c4']);
        expect(second === undefined ? undefined : second.stops).toStrictEqual([
            '#a18cd1',
            '#fbc2eb',
        ]);
        // Two gradients, so index 2 wraps back to the first.
        expect(wrapped === undefined ? undefined : wrapped.stops).toStrictEqual([
            '#ff9a9e',
            '#fad0c4',
        ]);
    });

    it('yields nothing for a style that is not gradient-filled, or that declares none', () => {
        const noGradients = Object.assign(structuredClone(GRADIENT_FILLS), { gradients: [] });
        expect(styleGradientAt(SOLID_FILLS, 0)).toBeUndefined();
        expect(styleGradientAt(PATTERN_FILLS, 0)).toBeUndefined();
        expect(styleGradientAt(noGradients, 0)).toBeUndefined();
    });
});

describe('RISK-pkg-styles-04 patternForShape', () => {
    it("uses the shape's own hatch, tinted by its patternColor, over the style cycle", () => {
        expect(
            patternForShape(PATTERN_FILLS, shape({ fillPattern: 'dots' }), 0, INK)
        ).toStrictEqual({ name: 'dots', color: INK });
        expect(
            patternForShape(
                PATTERN_FILLS,
                shape({ fillPattern: 'dots', patternColor: '#00ff00' }),
                0,
                INK
            )
        ).toStrictEqual({ name: 'dots', color: '#00ff00' });
    });

    it("tints the style's hatch with the shape's patternColor", () => {
        expect(
            patternForShape(PATTERN_FILLS, shape({ patternColor: '#00ff00' }), 0, INK)
        ).toStrictEqual({ name: 'diag45', color: '#00ff00' });
    });

    it('yields nothing once a colour is hand-picked', () => {
        expect(
            patternForShape(
                PATTERN_FILLS,
                shape({ colorCustom: true, fillPattern: 'dots' }),
                0,
                INK
            )
        ).toBeUndefined();
    });

    it('yields nothing when the shape carries its own gradient stops, but keeps an explicit hatch', () => {
        // The stops are an explicit choice, so they beat the hatch this style would otherwise cycle —
        // without this a pattern style keeps painting its hatch and the gradient never appears.
        expect(
            patternForShape(
                PATTERN_FILLS,
                shape({ gradientColors: ['#111111', '#222222'] }),
                0,
                INK
            )
        ).toBeUndefined();
        expect(
            patternForShape(
                PATTERN_FILLS,
                shape({ fillPattern: 'dots', gradientColors: ['#111111', '#222222'] }),
                0,
                INK
            )
        ).toStrictEqual({ name: 'dots', color: INK });
    });

    it("carries the shape's hatch density, clamped, and leaves the style's own alone", () => {
        expect(patternForShape(PATTERN_FILLS, shape({ patternScale: 2 }), 0, INK)).toStrictEqual({
            name: 'diag45',
            color: '#b3455a',
            scale: 2,
        });
        const clamped = patternForShape(PATTERN_FILLS, shape({ patternScale: 99 }), 0, INK);
        expect(clamped === undefined ? undefined : clamped.scale).toBe(MAX_PATTERN_SCALE);
        // No scale stored means no `scale` key at all: every style hatch keeps its own density.
        expect(patternForShape(PATTERN_FILLS, shape(), 0, INK)).toStrictEqual({
            name: 'diag45',
            color: '#b3455a',
        });
    });
});

describe('RISK-pkg-styles-04 gradientForShape', () => {
    it("uses the shape's own stops over the style cycle", () => {
        expect(
            gradientForShape(GRADIENT_FILLS, shape({ gradientColors: ['#111111', '#222222'] }), 0)
        ).toStrictEqual({ stops: ['#111111', '#222222'], angle: DEFAULT_GRADIENT_ANGLE });
    });

    it('takes the direction from the shape, then the style, then the default', () => {
        const stops = ['#111111', '#222222'];
        const shapeDirected = gradientForShape(
            GRADIENT_FILLS,
            shape({ gradientColors: stops, gradientAngle: 90 }),
            0
        );
        expect(shapeDirected === undefined ? undefined : shapeDirected.angle).toBe(90);
        // A style gradient can carry its own direction...
        const angled: StyleFills = Object.assign(structuredClone(GRADIENT_FILLS), {
            gradients: [{ stops, angle: 300 }],
        });
        const styleDirected = gradientForShape(angled, shape(), 0);
        expect(styleDirected === undefined ? undefined : styleDirected.angle).toBe(300);
        // ...and the shape's own still beats it.
        const shapeWins = gradientForShape(angled, shape({ gradientAngle: 45 }), 0);
        expect(shapeWins === undefined ? undefined : shapeWins.angle).toBe(45);
    });

    it('falls back to the style cycle', () => {
        const cycle = gradientForShape(GRADIENT_FILLS, shape(), 1);
        expect(cycle === undefined ? undefined : cycle.stops).toStrictEqual(['#a18cd1', '#fbc2eb']);
    });

    it('is suppressed by a hand-picked colour or an explicit hatch', () => {
        expect(
            gradientForShape(
                GRADIENT_FILLS,
                shape({ colorCustom: true, gradientColors: ['#111111', '#222222'] }),
                0
            )
        ).toBeUndefined();
        expect(
            gradientForShape(
                GRADIENT_FILLS,
                shape({ fillPattern: 'dots', gradientColors: ['#111111', '#222222'] }),
                0
            )
        ).toBeUndefined();
    });
});

describe('clampPatternScale', () => {
    it('holds the multiplier inside its bounds, to two decimals', () => {
        expect(clampPatternScale(1.234)).toBe(1.23);
        expect(clampPatternScale(0.1)).toBe(MIN_PATTERN_SCALE);
        expect(clampPatternScale(9)).toBe(MAX_PATTERN_SCALE);
    });

    it('falls back to the style density for a non-finite value', () => {
        // oxlint-disable-next-line unicorn/prefer-number-properties -- old ESLint unicorn/prefer-global-number-constants forbids Number.NaN
        expect(clampPatternScale(NaN)).toBe(1);
        expect(clampPatternScale(Infinity)).toBe(1);
    });
});

describe('fillForShape', () => {
    it('references the hatch, and paints `none` for a colorless pattern', () => {
        expect(resolve(PATTERN_FILLS, { fillPattern: 'dots' })).toBe(`url(#${PREFIX}-pat-0)`);
        expect(resolve(PATTERN_FILLS, { fillPattern: 'none' })).toBe('none');
    });

    it('references the gradient when no hatch applies', () => {
        expect(resolve(GRADIENT_FILLS)).toBe(`url(#${PREFIX}-grad-0)`);
        expect(resolve(GRADIENT_FILLS, { gradientColors: ['#111111', '#222222'] })).toBe(
            `url(#${PREFIX}-grad-0)`
        );
    });

    it("references the shape's own gradient in a pattern style too", () => {
        // Draftsman cycles hatches: a shape that carries stops must paint them, not the hatch.
        expect(resolve(PATTERN_FILLS, { gradientColors: ['#111111', '#222222'] })).toBe(
            `url(#${PREFIX}-grad-0)`
        );
    });

    it("uses the style's palette positionally, then the stored colour as the floor", () => {
        expect(resolve(SOLID_FILLS, {}, { palette: PALETTE, index: 1 })).toBe('#222222');
        expect(resolve(SOLID_FILLS, {}, {})).toBe('#abcdef');
    });

    it('treats a data-coloured style as "skip the palette", not "skip the fills"', () => {
        // `palette: undefined` is what a `colorSource: 'data'` style passes in.
        expect(resolve(SOLID_FILLS, {}, {})).toBe('#abcdef');
        // …and a hatch still applies under such a style, which is the behaviour every builder shares.
        expect(resolve(PATTERN_FILLS, {}, {})).toBe(`url(#${PREFIX}-pat-0)`);
    });
});

describe('normalizeGradientAngle', () => {
    it('wraps into [0, 360) and rounds', () => {
        expect(normalizeGradientAngle(-10)).toBe(350);
        expect(normalizeGradientAngle(370)).toBe(10);
        expect(normalizeGradientAngle(360)).toBe(0);
        expect(normalizeGradientAngle(44.6)).toBe(45);
    });

    it('falls back to the default for a missing or non-finite angle', () => {
        expect(normalizeGradientAngle()).toBe(DEFAULT_GRADIENT_ANGLE);
        // oxlint-disable-next-line unicorn/prefer-number-properties -- old ESLint unicorn/prefer-global-number-constants forbids Number.NaN
        expect(normalizeGradientAngle(NaN)).toBe(DEFAULT_GRADIENT_ANGLE);
        expect(normalizeGradientAngle(Infinity)).toBe(DEFAULT_GRADIENT_ANGLE);
    });
});

describe('RISK-pkg-styles-06 insertGradientStop', () => {
    it('adds the midpoint of the neighbours after the given index', () => {
        expect(insertGradientStop(['#000000', '#ffffff'], 0)).toEqual([
            '#000000',
            '#808080',
            '#ffffff',
        ]);
    });

    it('never passes the maximum stop count', () => {
        const full = Array.from({ length: MAX_GRADIENT_STOPS }, () => '#000000');
        expect(insertGradientStop(full, 0)).toHaveLength(MAX_GRADIENT_STOPS);
    });

    it('clamps an out-of-range index instead of throwing', () => {
        expect(insertGradientStop(['#000000', '#ffffff'], 99)).toHaveLength(3);
    });
});

describe('RISK-pkg-styles-06 removeGradientStop', () => {
    it('drops the stop at the index', () => {
        expect(removeGradientStop(['#000000', '#808080', '#ffffff'], 1)).toEqual([
            '#000000',
            '#ffffff',
        ]);
    });

    it('never goes below two stops', () => {
        expect(removeGradientStop(['#000000', '#ffffff'], 0)).toEqual(['#000000', '#ffffff']);
    });
});

describe('RISK-pkg-styles-01 shapeOpacity', () => {
    it('falls back to the builder default when the shape has none', () => {
        expect(shapeOpacity(shape(), 1)).toBe(1);
        expect(shapeOpacity(shape({ opacity: 0.4 }), 1)).toBe(0.4);
    });

    it('clamps a stored opacity into the shared bounds, falling back for a non-finite one', () => {
        expect(shapeOpacity(shape({ opacity: 0 }), 1)).toBe(0.05);
        expect(shapeOpacity(shape({ opacity: 5 }), 1)).toBe(1);
        expect(shapeOpacity(shape({ opacity: 0.4 }), 1)).toBe(0.4);
        // oxlint-disable-next-line unicorn/prefer-number-properties -- old ESLint unicorn/prefer-global-number-constants forbids Number.NaN
        expect(shapeOpacity(shape({ opacity: NaN }), 0.5)).toBe(0.5);
    });
});
