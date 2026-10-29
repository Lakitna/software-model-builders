/**
 * Pins the one fill rule both builders use.
 *
 * This file is now the only place the precedence is written down, so the cases below are the
 * contract: what a shape's own overrides beat, what the style's cycle supplies, where the palette
 * steps in, and what `colorSource: 'data'` means (skip the *palette*, not the fills).
 */
import { describe, expect, it } from 'vitest';

import type { ShapeFill, StyleFills } from '../src/index';
import {
    MAX_PATTERN_SCALE,
    MIN_PATTERN_SCALE,
    clampPatternScale,
    fillForShape,
    gradientForShape,
    patternForShape,
    shapeOpacity,
    styleGradientAt,
    stylePatternAt,
    swatchColorFor,
} from '../src/index';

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
    return { color: '#abcdef', ...overrides };
}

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
        expect(stylePatternAt(PATTERN_FILLS, 3, INK)?.name).toBe('diag45');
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
        expect(styleGradientAt(GRADIENT_FILLS, 0)?.stops).toStrictEqual(['#ff9a9e', '#fad0c4']);
        expect(styleGradientAt(GRADIENT_FILLS, 1)?.stops).toStrictEqual(['#a18cd1', '#fbc2eb']);
        // Two gradients, so index 2 wraps back to the first.
        expect(styleGradientAt(GRADIENT_FILLS, 2)?.stops).toStrictEqual(['#ff9a9e', '#fad0c4']);
    });

    it('yields nothing for a style that is not gradient-filled, or that declares none', () => {
        expect(styleGradientAt(SOLID_FILLS, 0)).toBeUndefined();
        expect(styleGradientAt(PATTERN_FILLS, 0)).toBeUndefined();
        expect(styleGradientAt({ ...GRADIENT_FILLS, gradients: [] }, 0)).toBeUndefined();
    });
});

describe('patternForShape', () => {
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
        expect(patternForShape(PATTERN_FILLS, shape({ patternScale: 99 }), 0, INK)?.scale).toBe(
            MAX_PATTERN_SCALE
        );
        // No scale stored means no `scale` key at all: every style hatch keeps its own density.
        expect(patternForShape(PATTERN_FILLS, shape(), 0, INK)).toStrictEqual({
            name: 'diag45',
            color: '#b3455a',
        });
    });
});

describe('gradientForShape', () => {
    it("uses the shape's own stops over the style cycle", () => {
        expect(
            gradientForShape(GRADIENT_FILLS, shape({ gradientColors: ['#111111', '#222222'] }), 0)
        ).toStrictEqual({ stops: ['#111111', '#222222'] });
    });

    it('falls back to the style cycle', () => {
        expect(gradientForShape(GRADIENT_FILLS, shape(), 1)?.stops).toStrictEqual([
            '#a18cd1',
            '#fbc2eb',
        ]);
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
        expect(clampPatternScale(NaN)).toBe(1);
        expect(clampPatternScale(Infinity)).toBe(1);
    });
});

describe('fillForShape', () => {
    it('lets a hand-picked colour win over every style-driven fill', () => {
        expect(resolve(PATTERN_FILLS, { colorCustom: true }, { palette: PALETTE })).toBe('#abcdef');
        expect(resolve(GRADIENT_FILLS, { colorCustom: true }, { palette: PALETTE })).toBe(
            '#abcdef'
        );
    });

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
        // …and a hatch still applies under such a style, which is the behaviour both builders share.
        expect(resolve(PATTERN_FILLS, {}, {})).toBe(`url(#${PREFIX}-pat-0)`);
    });
});

describe('swatchColorFor', () => {
    it('never shows a hatch or gradient, only a hex', () => {
        expect(swatchColorFor(shape(), PALETTE, 0)).toBe('#111111');
        expect(swatchColorFor(shape({ colorCustom: true }), PALETTE, 0)).toBe('#abcdef');
        expect(swatchColorFor(shape(), undefined, 0)).toBe('#abcdef');
    });
});

describe('shapeOpacity', () => {
    it('falls back to the builder default when the shape has none', () => {
        expect(shapeOpacity(shape(), 1)).toBe(1);
        expect(shapeOpacity(shape({ opacity: 0.4 }), 1)).toBe(0.4);
    });
});
