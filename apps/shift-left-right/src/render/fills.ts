/**
Curve fills: solid colour, hatch patterns and gradients, plus the `<defs>` they need.

A curve's fill resolves through the style, then the curve's own override, then the palette. The
effective value is shared with the legend swatch, so a swatch never disagrees with its band.
*/

import { patternElement, svgElement } from '@repo/svg';
import type { Curve, GraphModel } from '../model';
import type { GraphStyle, PatternName, StyleGradient } from '../styles/types';

interface CurvePattern {
    name: PatternName;
    color: string;
}

/**
 * The hatch this curve shows (name + effective color), or undefined when the curve is not
 * pattern-filled. Color: the style pattern's pencil color, falling back to ink. A curve
 * with a custom picked color is always solid — the hatch cycle skips it.
 */
function effectiveCurvePattern(
    style: GraphStyle,
    curve: Curve,
    index: number,
    ink: string
): CurvePattern | undefined {
    if (curve.colorCustom === true) {
        return undefined;
    }
    if (style.fills.mode === 'pattern') {
        const entry = style.fills.patterns[index % style.fills.patterns.length];
        return { name: entry.name, color: entry.color ?? ink };
    }
    return undefined;
}

/**
The gradient this curve shows, or undefined when it is not a gradient fill.
*/
function effectiveCurveGradient(
    style: GraphStyle,
    curve: Curve,
    index: number
): StyleGradient | undefined {
    if (curve.colorCustom === true) {
        return undefined;
    }
    if (style.fills.mode === 'gradient') {
        const gradients = style.fills.gradients ?? [];
        return gradients.length === 0 ? undefined : gradients[index % gradients.length];
    }
    return undefined;
}

/**
 * Effective area fill for a curve. Priority: custom solid color > style hatch cycle >
 * style gradient cycle > style palette positional > stored data color. Returns a hex,
 * `url(#graph-pat-{i})`, `url(#graph-grad-{i})`, or 'none' (a colorless paper curve).
 * Exported so the editor can update fills surgically without a re-render.
 */
export function effectiveCurveFill(
    style: GraphStyle,
    curve: Curve,
    index: number,
    isDark: boolean
): string {
    if (curve.colorCustom === true || style.curves.colorSource === 'data') {
        return curve.color;
    }
    const { ink } = isDark ? style.canvas.dark : style.canvas.light;
    const pattern = effectiveCurvePattern(style, curve, index, ink);
    if (pattern !== undefined) {
        return pattern.name === 'none' ? 'none' : `url(#graph-pat-${String(index)})`;
    }
    if (effectiveCurveGradient(style, curve, index) !== undefined) {
        return `url(#graph-grad-${String(index)})`;
    }
    const palette = isDark ? style.curves.palette.dark : style.curves.palette.light;
    return palette[index % palette.length] ?? curve.color;
}

/**
 * A plain hex standing in for the curve's fill — what a legend swatch (and the color
 * picker seed) should show, since patterns/gradients cannot tint a 16px box meaningfully.
 */
export function effectiveCurveSwatchColor(
    style: GraphStyle,
    curve: Curve,
    index: number,
    isDark: boolean
): string {
    if (curve.colorCustom === true || style.curves.colorSource === 'data') {
        return curve.color;
    }
    const palette = isDark ? style.curves.palette.dark : style.curves.palette.light;
    return palette[index % palette.length] ?? curve.color;
}

/**
One hatch tile, addressed by a per-curve id so each curve can carry its own pencil color.
*/
/**
Pattern AND gradient defs are PER CURVE (ids graph-pat-{i} / graph-grad-{i}).
*/
export function fillDefs(
    style: GraphStyle,
    ink: string,
    model: GraphModel
): SVGDefsElement | undefined {
    const defs = svgElement('defs', {});
    let isAny = false;
    for (const [index, curve] of model.curves.entries()) {
        const pattern = effectiveCurvePattern(style, curve, index, ink);
        if (pattern !== undefined && pattern.name !== 'none') {
            isAny = true;
            defs.append(
                patternElement(
                    `graph-pat-${String(index)}`,
                    pattern.name,
                    pattern.color,
                    style.fills
                )
            );
        }
        const gradient = effectiveCurveGradient(style, curve, index);
        if (gradient === undefined) {
            continue;
        }
        isAny = true;
        const grad = svgElement('linearGradient', {
            id: `graph-grad-${String(index)}`,
            x1: '0%',
            y1: '0%',
            x2: '100%',
            y2: '100%',
        });
        for (const [stopIndex, color] of gradient.stops.entries()) {
            const offset =
                gradient.stops.length === 1 ? 0 : (stopIndex / (gradient.stops.length - 1)) * 100;
            const offsetPercent = `${String(Math.round(offset))}%`;
            grad.append(svgElement('stop', { offset: offsetPercent, 'stop-color': color }));
        }
        defs.append(grad);
    }
    return isAny ? defs : undefined;
}
