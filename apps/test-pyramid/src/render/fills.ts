/**
Layer fills: what each layer is painted with, and the `<defs>` those paints need.
 *
 * The rule itself is shared with the graph (`@repo/styles`' `fillForShape`), so a layer and a curve
 * resolve in exactly the same way. What stays here is this builder's naming: the id prefix, the
 * style's palette location, and the wrappers the renderer and editor already speak in.
 */

import {
    type FillGradient,
    type FillPattern,
    fillForShape,
    gradientForShape,
    paletteForSource,
    patternForShape,
} from '@repo/styles';
import { fillDefsElement } from '@repo/svg';

import type { GeneratorLayer, PyramidModel } from '../model';
import type { PyramidStyle } from '../styles/types';

/**
Id prefix for this builder's defs. Every fill string must use the same one.
*/
const FILL_PREFIX = 'pyr';

function paletteFor(style: PyramidStyle, isDark: boolean): readonly string[] | undefined {
    return paletteForSource(style.layers.colorSource, style.layers.palette, isDark);
}

function inkFor(style: PyramidStyle, isDark: boolean): string {
    return isDark ? style.canvas.dark.ink : style.canvas.light.ink;
}

export function fillDefs(
    style: PyramidStyle,
    ink: string,
    model: PyramidModel
): SVGDefsElement | undefined {
    return fillDefsElement({
        count: model.layers.length,
        prefix: FILL_PREFIX,
        fills: style.fills,
        patternAt: (index) => patternForShape(style.fills, model.layers[index], index, ink),
        gradientAt: (index) => gradientForShape(style.fills, model.layers[index], index),
    });
}

/**
The gradient this layer shows. Exported so the editor can seed a custom gradient from the stops the
layer currently shows, and know when to show per-stop pickers.
*/
export function effectiveLayerGradient(
    style: PyramidStyle,
    layer: GeneratorLayer,
    index: number
): FillGradient | undefined {
    return gradientForShape(style.fills, layer, index);
}

/**
The hatch this layer shows (name + effective colour). Exported so the editor knows whether the colour
picker tints a pattern or sets a solid colour.
*/
export function effectiveLayerPattern(
    style: PyramidStyle,
    layer: GeneratorLayer,
    index: number,
    ink: string
): FillPattern | undefined {
    return patternForShape(style.fills, layer, index, ink);
}

/**
Effective fill for a layer — a hex colour, a `url(#…)` reference, or `'none'`. Exported so the editor
can update fills surgically without a re-render.
*/
export function effectiveLayerFill(
    style: PyramidStyle,
    layer: GeneratorLayer,
    index: number,
    isDark: boolean
): string {
    return fillForShape({
        fills: style.fills,
        shape: layer,
        index,
        ink: inkFor(style, isDark),
        palette: paletteFor(style, isDark),
        prefix: FILL_PREFIX,
    });
}
