/**
 * The one fill rule every builder uses, expressed over a shape rather than a layer or a curve.
 *
 * A shape is anything the editor lets you colour: a pyramid layer, a graph curve, and whatever the
 * next builder draws. Each carries the same optional overrides — a hand-picked colour, a hatch, a
 * hatch tint, gradient stops, an opacity — and this module decides what actually gets painted.
 *
 * Precedence, in full: hand-picked colour (wins outright) → the shape's own hatch, or the style's
 * hatch cycle → the shape's own gradient stops, or the style's gradient cycle → the style's
 * positional palette → the shape's stored colour. A style whose colours are not palette-driven
 * (`colorSource !== 'palette'`) simply skips the palette step; it does *not* skip hatches, so a
 * shape can still be hatched under such a style. Both builders read the rule from here, so there is
 * one behaviour to reason about and one place to change it.
 */

import type { PatternName, StyleFills } from './types';

/**
A hatch a shape should be drawn with: the pattern kind plus the colour it is stroked in.
*/
export interface FillPattern {
    readonly name: PatternName;
    readonly color: string;
}

/**
Gradient stops, evenly spaced along the shape's diagonal.
*/
export interface FillGradient {
    readonly stops: readonly string[];
}

/**
Opacity bounds. Below the minimum a shape is effectively invisible; above 1 is meaningless.
*/
export const MIN_OPACITY = 0.05;
export const MAX_OPACITY = 1;

/**
Round to two decimals and hold inside the bounds. A non-finite value falls back to the caller's
default, which is per-builder data (an opaque layer, a half-transparent curve) rather than a rule.
*/
export function clampOpacity(value: number, fallback: number): number {
    return Number.isFinite(value)
        ? Math.min(MAX_OPACITY, Math.max(MIN_OPACITY, Math.round(value * 100) / 100))
        : fallback;
}

/**
The fill-related fields every shape carries. All the overrides are optional: absent means "follow
the style", which is what keeps a shared link short and an old link valid.
*/
export interface ShapeFill {
    /**
    Stored colour, `#rrggbb`. The floor of the precedence and what the colour picker edits.
    */
    readonly color: string;
    /**
    True once the user hand-picked `color`. Beats every style-driven fill.
    */
    readonly colorCustom?: boolean;
    /**
    Hatch the shape shows regardless of the style's cycle.
    */
    readonly fillPattern?: PatternName;
    /**
    Colour the shape's hatch is stroked in; falls back to the style's pattern colour, then ink.
    */
    readonly patternColor?: string;
    /**
    The shape's own gradient stops (2–6 colours). Beats the style's gradient cycle.
    */
    readonly gradientColors?: readonly string[];
    /**
    Fill opacity, 0.05–1. Absent means the builder's default.
    */
    readonly opacity?: number;
}

/**
A shape's opacity, or the builder's default when it has none.
*/
export function shapeOpacity(shape: ShapeFill, fallback: number): number {
    return shape.opacity ?? fallback;
}

/**
The style's hatch for this position, or `undefined` when the style is not pattern-filled.
`tint` is a per-shape colour override.
*/
export function stylePatternAt(
    fills: StyleFills,
    index: number,
    ink: string,
    tint?: string
): FillPattern | undefined {
    if (fills.mode !== 'pattern') {
        return undefined;
    }
    const entry = fills.patterns[index % fills.patterns.length];
    return { name: entry.name, color: tint ?? entry.color ?? ink };
}

/**
The style's gradient for this position, or `undefined` when the style is not gradient-filled.
*/
export function styleGradientAt(fills: StyleFills, index: number): FillGradient | undefined {
    if (fills.mode !== 'gradient') {
        return undefined;
    }
    const gradients = fills.gradients ?? [];
    return gradients.length === 0 ? undefined : gradients[index % gradients.length];
}

/**
The hatch this shape shows: its own, else the style's cycle. A hand-picked colour suppresses both, and
so does the shape's own gradient stops — those are an explicit choice, and without this a pattern
style (draftsman) would keep painting its cycling hatch and the gradient would never appear. An
explicit `fillPattern` still wins, because it is an override in its own right.
*/
export function patternForShape(
    fills: StyleFills,
    shape: ShapeFill,
    index: number,
    ink: string
): FillPattern | undefined {
    if (shape.colorCustom === true) {
        return undefined;
    }
    if (shape.fillPattern === undefined && shape.gradientColors !== undefined) {
        return undefined;
    }
    return shape.fillPattern === undefined
        ? stylePatternAt(fills, index, ink, shape.patternColor)
        : { name: shape.fillPattern, color: shape.patternColor ?? ink };
}

/**
The gradient this shape shows: its own stops, else the style's cycle. A hand-picked colour or an
explicit hatch suppresses it.
*/
export function gradientForShape(
    fills: StyleFills,
    shape: ShapeFill,
    index: number
): FillGradient | undefined {
    if (shape.colorCustom === true || shape.fillPattern !== undefined) {
        return undefined;
    }
    return shape.gradientColors !== undefined && shape.gradientColors.length >= 2
        ? { stops: shape.gradientColors }
        : styleGradientAt(fills, index);
}

/**
The paint a patterned shape references. A shape whose hatch is `none` is painted with no fill at all,
which is how the "colourless paper" patterns read.
*/
export function patternReference(pattern: FillPattern, prefix: string, index: number): string {
    return pattern.name === 'none' ? 'none' : `url(#${prefix}-pat-${String(index)})`;
}

/**
The paint a gradient-filled shape references.
*/
export function gradientReference(prefix: string, index: number): string {
    return `url(#${prefix}-grad-${String(index)})`;
}

export interface FillContext {
    readonly fills: StyleFills;
    readonly shape: ShapeFill;
    readonly index: number;
    /**
    Ink for the current theme — the last-resort hatch colour.
    */
    readonly ink: string;
    /**
    The style's positional palette for this theme, or `undefined` when the style is not
    palette-driven.
    */
    readonly palette: readonly string[] | undefined;
    /**
    Defs id prefix. Must match the one the `<defs>` were built with.
    */
    readonly prefix: string;
}

/**
What the shape is actually painted with: a hex colour, a `url(#…)` reference, or `'none'`.
*/
export function fillForShape(context: FillContext): string {
    const { fills, shape, index, ink, palette, prefix } = context;
    if (shape.colorCustom === true) {
        return shape.color;
    }
    const pattern = patternForShape(fills, shape, index, ink);
    if (pattern !== undefined) {
        return patternReference(pattern, prefix, index);
    }
    if (gradientForShape(fills, shape, index) !== undefined) {
        return gradientReference(prefix, index);
    }
    return palette === undefined ? shape.color : (palette[index % palette.length] ?? shape.color);
}

/**
A plain hex standing in for the shape's fill — what a swatch (and the colour picker seed) shows,
since a hatch or gradient cannot tint a 16px box meaningfully.
*/
export function swatchColorFor(
    shape: ShapeFill,
    palette: readonly string[] | undefined,
    index: number
): string {
    return shape.colorCustom === true
        ? shape.color
        : (palette?.[index % palette.length] ?? shape.color);
}

/**
The style's positional palette for a theme, or `undefined` when the style is not palette-driven.
*/
export function paletteForSource(
    colorSource: 'data' | 'palette',
    palettes: { readonly light: readonly string[]; readonly dark: readonly string[] },
    isDark: boolean
): readonly string[] | undefined {
    if (colorSource !== 'palette') {
        return undefined;
    }
    return isDark ? palettes.dark : palettes.light;
}
