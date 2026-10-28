/**
Curve fills: what each curve is painted with, and the `<defs>` those paints need.
 *
 * The rule itself is shared with the pyramid (`@repo/styles`' `fillForShape`), so a curve and a layer
 * resolve in exactly the same way — including a curve's own hatch, hatch tint and gradient stops.
 * What stays here is this builder's naming: the id prefix and the style's palette location.
 */

import {
    type FillGradient,
    type FillPattern,
    fillForShape,
    gradientForShape,
    paletteForSource,
    patternForShape,
    swatchColorFor,
} from '@repo/styles';
import { fillDefsElement } from '@repo/svg';

import type { Curve, GraphModel } from '../model';
import type { GraphStyle } from '../styles/types';

/**
Id prefix for this builder's defs. Every fill string must use the same one.
*/
const FILL_PREFIX = 'graph';

function paletteFor(style: GraphStyle, isDark: boolean): readonly string[] | undefined {
    return paletteForSource(style.curves.colorSource, style.curves.palette, isDark);
}

/**
Pattern AND gradient defs are PER CURVE (ids `graph-pat-{i}` / `graph-grad-{i}`), so each curve can
carry its own pencil colour or stops.
*/
export function fillDefs(
    style: GraphStyle,
    ink: string,
    model: GraphModel
): SVGDefsElement | undefined {
    return fillDefsElement({
        count: model.curves.length,
        prefix: FILL_PREFIX,
        fills: style.fills,
        patternAt: (index) => patternForShape(style.fills, model.curves[index], index, ink),
        gradientAt: (index) => gradientForShape(style.fills, model.curves[index], index),
    });
}

/**
The hatch this curve shows (name + effective colour). Exported so the editor knows whether the colour
picker tints a pattern or sets a solid colour.
*/
export function effectiveCurvePattern(
    style: GraphStyle,
    curve: Curve,
    index: number,
    ink: string
): FillPattern | undefined {
    return patternForShape(style.fills, curve, index, ink);
}

/**
The gradient this curve shows. Exported so the editor can seed a custom gradient from the stops the
curve currently shows.
*/
export function effectiveCurveGradient(
    style: GraphStyle,
    curve: Curve,
    index: number
): FillGradient | undefined {
    return gradientForShape(style.fills, curve, index);
}

/**
Effective area fill for a curve — a hex colour, a `url(#…)` reference, or `'none'`. Exported so the
editor can update fills surgically without a re-render.
*/
export function effectiveCurveFill(
    style: GraphStyle,
    curve: Curve,
    index: number,
    isDark: boolean
): string {
    const ink = isDark ? style.canvas.dark.ink : style.canvas.light.ink;
    return fillForShape({
        fills: style.fills,
        shape: curve,
        index,
        ink,
        palette: paletteFor(style, isDark),
        prefix: FILL_PREFIX,
    });
}

/**
A plain hex standing in for the curve's fill — what a legend swatch (and the colour picker seed)
shows, since a hatch or gradient cannot tint a 16px box meaningfully.
*/
export function effectiveCurveSwatchColor(
    style: GraphStyle,
    curve: Curve,
    index: number,
    isDark: boolean
): string {
    return swatchColorFor(curve, paletteFor(style, isDark), index);
}
