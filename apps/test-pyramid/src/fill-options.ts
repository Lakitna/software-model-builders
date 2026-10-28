/**
 * The pyramid's view of the shared fill menu.
 *
 * The menu itself — which options a style offers, which one a layer currently shows, and the
 * override-visibility rule — lives in `@repo/styles` so both builders offer exactly the same
 * choices in the same order. This module only binds it to the pyramid's types.
 */

import {
    type FillOption,
    fillOptionsFor as fillOptionsForShape,
    fillSelectionFor as fillSelectionForShape,
} from '@repo/styles';

import type { GeneratorLayer } from './model';
import type { PyramidStyle } from './styles/types';

export { PATTERN_LABELS } from '@repo/styles';
export type { FillOption } from '@repo/styles';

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
