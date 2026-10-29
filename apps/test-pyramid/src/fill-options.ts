/**
 * The pyramid's view of the shared fill menu.
 *
 * The menu itself — which options a style offers, which one a layer currently shows, and the
 * override-visibility rule — lives in `@repo/styles` so both builders offer exactly the same
 * choices in the same order. This module only binds it to the pyramid's types.
 */

import {
    type FillChipGroups,
    type FillOption,
    fillChipsFor as fillChipsForShape,
    fillOptionsFor as fillOptionsForShape,
    fillSelectionFor as fillSelectionForShape,
} from '@repo/styles';

import type { GeneratorLayer } from './model';
import type { PyramidStyle } from './styles/types';

export { PATTERN_LABELS, fillChoiceOf } from '@repo/styles';
export type { FillChipGroups, FillOption } from '@repo/styles';

/**
Every fill a layer can be switched to in this style.
*/
export function fillOptionsFor(style: PyramidStyle, layer: GeneratorLayer): FillOption[] {
    return fillOptionsForShape(style.fills, layer);
}

/**
The `<select>` value that shows what the layer actually paints.
*/
export function fillSelectionFor(layer: GeneratorLayer): string {
    return fillSelectionForShape(layer);
}

/**
The picker's fill tabs: every way this layer can be filled under this style, grouped by kind. `index`
and `ink` are what the style's positional cycle needs to resolve the hatch (or gradient) a
style-default layer paints, so the preview matches the model.
*/
export function fillChipsFor(
    style: PyramidStyle,
    layer: GeneratorLayer,
    color: string,
    index: number,
    ink: string
): FillChipGroups {
    return fillChipsForShape({ fills: style.fills, shape: layer, color, index, ink });
}
