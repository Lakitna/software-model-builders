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

import { parseHex, toHex } from './color';
import type { PatternName, StyleFills } from './types';

/**
A hatch a shape should be drawn with: the pattern kind plus the colour it is stroked in.
*/
export interface FillPattern {
    readonly name: PatternName;
    readonly color: string;
    /**
    Multiplier on the style's tile spacing for this shape. Absent means the style's own density,
    which is what every style-driven hatch and every stored model without the field gets.
    */
    readonly scale?: number;
}

/**
Gradient stops, evenly spaced from one end of the ramp to the other, plus the direction it runs in.
*/
export interface FillGradient {
    readonly stops: readonly string[];
    /**
    CSS degrees: `0` points to the top, `90` to the right. Resolved on every read — a style gradient
    may carry one, a shape's own `gradientAngle` overrides it, and the fallback is
    `DEFAULT_GRADIENT_ANGLE`.
    */
    readonly angle: number;
}

/**
The default direction, in CSS degrees: top-left to bottom-right, which is what every gradient drawn
before the angle existed looked like.
*/
export const DEFAULT_GRADIENT_ANGLE = 135;

/**
How many stops a ramp may have. Two is a gradient; more is a ramp. Eight is where the row still fits
in the popover and the URL still reads.
*/
export const MIN_GRADIENT_STOPS = 2;
export const MAX_GRADIENT_STOPS = 8;

/**
The stop bounds as one object, for the parsers: `isHexColorList` takes its range from the caller, so
this is where both builders read it from.
*/
export const GRADIENT_STOP_BOUNDS = { min: MIN_GRADIENT_STOPS, max: MAX_GRADIENT_STOPS };

/**
Wrap an angle into `[0, 360)` and round it, so a typed `-10` and a typed `370` land in the same
place. A non-finite value falls back to the default direction.
*/
export function normalizeGradientAngle(value: number | undefined): number {
    if (value === undefined || !Number.isFinite(value)) {
        return DEFAULT_GRADIENT_ANGLE;
    }
    const wrapped = ((Math.round(value) % 360) + 360) % 360;
    return wrapped;
}

/**
Insert a stop after `index`, coloured by the midpoint of its neighbours — so adding a stop deepens the
ramp instead of changing it. Returns a new array; the stop count never passes `MAX_GRADIENT_STOPS`.
*/
export function insertGradientStop(stops: readonly string[], index: number): string[] {
    const next = [...stops];
    if (next.length >= MAX_GRADIENT_STOPS) {
        return next;
    }
    const at = Math.min(Math.max(index, 0), next.length - 1);
    const left = next.at(at) ?? '#000000';
    const right = next.at(at + 1) ?? left;
    next.splice(at + 1, 0, mixHex(left, right));
    return next;
}

/**
Drop the stop at `index`, never going below two — the two ends of a ramp are not removable.
*/
export function removeGradientStop(stops: readonly string[], index: number): string[] {
    const next = [...stops];
    if (next.length <= MIN_GRADIENT_STOPS) {
        return next;
    }
    next.splice(Math.min(Math.max(index, 0), next.length - 1), 1);
    return next;
}

/**
Halfway between two channel values.
*/
function midChannel(left: number, right: number): number {
    return Math.round((left + right) / 2);
}

/**
Halfway between two `#rrggbb` colours, channel by channel. Malformed input falls back to the first
colour, so a broken style can never produce a non-colour stop.
*/
function mixHex(left: string, right: string): string {
    const a = parseHex(left);
    const b = parseHex(right);
    if (a === undefined || b === undefined) {
        return left;
    }
    return toHex({
        r: midChannel(a.r, b.r),
        g: midChannel(a.g, b.g),
        b: midChannel(a.b, b.b),
        a: 1,
    });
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
Pattern scale bounds, as a multiplier on the style's tile spacing: half density to three times it.
Below 0.5 the tiles stop reading as a hatch and turn into texture; above 3 the last line disappears
from most shapes.
*/
export const MIN_PATTERN_SCALE = 0.5;
export const MAX_PATTERN_SCALE = 3;

/**
The hatch tile size, in user units, for **every** style (owner decision 2026-10-29: draftsman's tile
is the reference). One number on purpose — a hatch picked in one style has to read like the same
hatch in another, and the per-shape `patternScale` is the knob for "denser or looser".
*/
export const PATTERN_TILE = 10;

/**
The hatch line weight, in user units, for **every** style (owner decision 2026-10-29). Paired with
`PATTERN_TILE`: density is the per-shape `patternScale`, weight is the style's, and both are the same
everywhere so a hatch reads alike no matter where it is picked.
*/
export const PATTERN_STROKE = 2;

/**
One hatch tile, as data: the tile edge, the stroke weight, and the shape drawn inside it. Both
renderers of a hatch build from this — `@repo/svg`'s `patternElement` (the `<pattern>` a shape
paints) and the colour picker's chip mask (`fill-options.ts`, an SVG data URI) — so a 30px chip can
never preview a different hatch from the one the shape paints. Pure maths and string building: no
DOM, so it is unit-testable.
*/
export interface PatternTile {
    /**
    Tile edge in user units: the `<pattern>`'s width and height, and the mask's background size.
    */
    readonly size: number;
    /**
    Line weight for a stroked tile.
    */
    readonly stroke: number;
    readonly shape:
        | { readonly kind: 'path'; readonly d: string }
        | {
              readonly kind: 'circle';
              readonly cx: number;
              readonly cy: number;
              readonly r: number;
          };
}

/**
The tile geometry for `name`, at a given spacing (the style's tile × the shape's density) and stroke
weight. The two floors are defensive — a tile under 2 units stops reading as a hatch and a hairline
under 1 disappears — and every shipped style already uses `PATTERN_TILE` / `PATTERN_STROKE`.
*/
export function patternTile(name: PatternName, spacing: number, stroke: number): PatternTile {
    const size = Math.max(2, spacing);
    const weight = Math.max(1, stroke);
    const span = String(size);
    const halfNeg = String(-size / 2);
    const halfPos = String(size / 2);
    const oneAndHalf = String(size * 1.5);
    // The same three paths for every caller: `diag45` climbs left-to-right (y grows downward).
    const d45 = `M0 ${span}L${span} 0M${halfNeg} ${halfPos}L${halfPos} ${halfNeg}M${halfPos} ${oneAndHalf}L${oneAndHalf} ${halfPos}`;
    const d135 = `M0 0L${span} ${span}M${halfNeg} ${halfPos}L${halfPos} ${oneAndHalf}M${halfPos} ${halfNeg}L${oneAndHalf} ${halfPos}`;
    const dHorizontal = `M0 ${halfPos}L${span} ${halfPos}`;
    switch (name) {
        case 'none': {
            // No hatch: an empty path renders nothing, which is what `none` means.
            return { size, stroke: weight, shape: { kind: 'path', d: '' } };
        }
        case 'diag45': {
            return { size, stroke: weight, shape: { kind: 'path', d: d45 } };
        }
        case 'diag-45': {
            return { size, stroke: weight, shape: { kind: 'path', d: d135 } };
        }
        case 'cross': {
            return { size, stroke: weight, shape: { kind: 'path', d: `${d45} ${d135}` } };
        }
        case 'horizontal': {
            return { size, stroke: weight, shape: { kind: 'path', d: dHorizontal } };
        }
        case 'dots': {
            return {
                size,
                stroke: weight,
                shape: {
                    kind: 'circle',
                    cx: size / 2,
                    cy: size / 2,
                    // A dot has to stay visible in a tile that is barely bigger than it.
                    r: Math.max(1, weight * 1.1),
                },
            };
        }
        default: {
            // Unreachable: the switch covers every pattern name. Kept so a new pattern fails loudly
            // here instead of silently drawing nothing.
            throw new Error('Unhandled pattern');
        }
    }
}

/**
Hold a scale multiplier inside its bounds, rounded to two decimals. A non-finite value falls back to
`fallback`, which is 1 — the style's own density — for every caller that stores the field.
*/
export function clampPatternScale(value: number, fallback = 1): number {
    return Number.isFinite(value)
        ? Math.min(MAX_PATTERN_SCALE, Math.max(MIN_PATTERN_SCALE, Math.round(value * 100) / 100))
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
    Multiplier on the hatch's tile spacing (0.5–3). Absent means the style's own density.
    */
    readonly patternScale?: number;
    /**
    The shape's own gradient stops (2–8 colours). Beats the style's gradient cycle.
    */
    readonly gradientColors?: readonly string[];
    /**
    The shape's own gradient direction in CSS degrees (0 = to top, 90 = to right). Absent means the
    style's, which is absent means the default diagonal.
    */
    readonly gradientAngle?: number;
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
    const gradient = gradients.length === 0 ? undefined : gradients[index % gradients.length];
    // Resolved here as well as in `gradientForShape`, so a caller that reads the cycle directly still
    // gets a direction rather than an optional one.
    return gradient === undefined
        ? undefined
        : { stops: gradient.stops, angle: normalizeGradientAngle(gradient.angle) };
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
    const pattern =
        shape.fillPattern === undefined
            ? stylePatternAt(fills, index, ink, shape.patternColor)
            : { name: shape.fillPattern, color: shape.patternColor ?? ink };
    // The shape's own density rides along with whichever hatch it shows, so scaling the style's
    // hatch does not have to turn it into an explicit one.
    return pattern === undefined || shape.patternScale === undefined
        ? pattern
        : { ...pattern, scale: clampPatternScale(shape.patternScale) };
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
    const styleGradient = styleGradientAt(fills, index);
    const stops =
        shape.gradientColors !== undefined && shape.gradientColors.length >= 2
            ? shape.gradientColors
            : styleGradient?.stops;
    // The shape's own direction beats the style's, which beats the default diagonal — resolved here
    // so every caller (defs, picker, legend) reads one number instead of three fallbacks.
    return stops === undefined
        ? undefined
        : { stops, angle: normalizeGradientAngle(shape.gradientAngle ?? styleGradient?.angle) };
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
