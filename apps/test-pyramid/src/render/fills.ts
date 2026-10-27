/**
Layer fills: solid colour, hatch patterns and gradients, plus the `<defs>` they need.

A layer's fill resolves through the style, then the layer's own override, then the palette.
*/

import { patternElement, svgElement } from '@repo/svg';
import type { GeneratorLayer, PyramidModel } from '../model';
import type { PatternName, PyramidStyle } from '../styles/types';

export function fillDefs(
    style: PyramidStyle,
    ink: string,
    model: PyramidModel
): SVGDefsElement | undefined {
    const defs = svgElement('defs', {});
    let isAny = false;
    // Pattern AND gradient defs are PER LAYER (ids pyr-pat-{i} / pyr-grad-{i}) so each
    // layer can carry its own pencil tint or custom gradient stops, editable live from
    // the toolbar without touching other layers.
    for (const [index, layer] of model.layers.entries()) {
        const pattern = effectiveLayerPattern(style, layer, index, ink);
        if (pattern !== undefined && pattern.name !== 'none') {
            isAny = true;
            defs.append(
                patternElement(`pyr-pat-${String(index)}`, pattern.name, pattern.color, style.fills)
            );
        }
        const gradient = effectiveLayerGradient(style, layer, index);
        if (gradient === undefined) {
            continue;
        }
        isAny = true;
        const grad = svgElement('linearGradient', {
            id: `pyr-grad-${String(index)}`,
            x1: '0%',
            y1: '0%',
            x2: '100%',
            y2: '100%',
        });
        for (const [stopIndex, color] of gradient.stops.entries()) {
            const stopPercent = Math.round(
                gradient.stops.length === 1 ? 0 : (stopIndex / (gradient.stops.length - 1)) * 100
            );
            grad.append(
                svgElement('stop', {
                    offset: `${String(stopPercent)}%`,
                    'stop-color': color,
                })
            );
        }
        defs.append(grad);
    }
    return isAny ? defs : undefined;
}

export interface LayerPattern {
    name: PatternName;
    color: string;
}

export interface LayerGradient {
    stops: string[];
}

/**
 * The gradient this layer shows, or null when the layer is not a gradient fill. Priority:
 * the layer's own picked `gradientColors` (custom gradient) > the style's gradient cycle
 * (by layer position). Exported so the editor can seed a custom gradient from the stops
 * the layer currently shows, and know when to show per-stop pickers.
 */
export function effectiveLayerGradient(
    style: PyramidStyle,
    layer: GeneratorLayer,
    index: number
): LayerGradient | undefined {
    if (layer.colorCustom === true || layer.fillPattern !== undefined) {
        return undefined;
    }
    if (layer.gradientColors !== undefined && layer.gradientColors.length >= 2) {
        return { stops: layer.gradientColors };
    }
    const gradients = style.fills.gradients ?? [];
    if (gradients.length === 0) {
        return undefined;
    }
    return style.fills.mode === 'gradient'
        ? { stops: gradients[index % gradients.length].stops }
        : undefined;
}

/**
 * The hatch this layer shows (name + effective color), or null when the layer is a solid
 * fill. Color priority: the layer's picked `patternColor` > the style pattern's pencil
 * color > ink. Exported so the editor knows whether the color picker tints a pattern or
 * sets a solid color.
 */
export function effectiveLayerPattern(
    style: PyramidStyle,
    layer: GeneratorLayer,
    index: number,
    ink: string
): LayerPattern | undefined {
    if (layer.colorCustom === true) {
        return undefined;
    }
    if (layer.fillPattern !== undefined) {
        return { name: layer.fillPattern, color: layer.patternColor ?? ink };
    }
    if (style.fills.mode === 'pattern') {
        const entry = style.fills.patterns[index % style.fills.patterns.length];
        return { name: entry.name, color: layer.patternColor ?? entry.color ?? ink };
    }
    return undefined;
}

/**
 * Effective fill for a layer. Priority: custom solid color > hatch (per-layer def, own
 * pencil color) > gradient (per-layer def: custom stops or style cycle) > style palette >
 * stored data color. Exported so the editor can update fills surgically without a re-render.
 */
export function effectiveLayerFill(
    style: PyramidStyle,
    layer: GeneratorLayer,
    index: number,
    isDark: boolean
): string {
    if (layer.colorCustom === true) {
        return layer.color;
    }
    const { ink } = isDark ? style.canvas.dark : style.canvas.light;
    const pattern = effectiveLayerPattern(style, layer, index, ink);
    if (pattern !== undefined) {
        return pattern.name === 'none' ? 'none' : `url(#pyr-pat-${String(index)})`;
    }
    if (effectiveLayerGradient(style, layer, index) !== undefined) {
        return `url(#pyr-grad-${String(index)})`;
    }
    if (style.layers.colorSource === 'palette') {
        const palette = isDark ? style.layers.palette.dark : style.layers.palette.light;
        return palette[index % palette.length] ?? layer.color;
    }
    return layer.color;
}
