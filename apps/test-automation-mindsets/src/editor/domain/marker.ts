/**
 * Marker helpers: the picker's preset row, the marker's reduced fill menu, and the copy that hands a
 * stored fill to the mutable picker.
 *
 * Split out of the editor monolith so `editor.ts` stays a thin entry (the editor skeleton).
 */

import {
    type MutableShapeFill,
    type PresetSwatch,
    type ShapeFill,
    presetSwatchesFor,
} from '@repo/styles';
import { isDarkMode } from '@repo/theme';
import type { ColorPickerFills } from '@repo/ui';

import { style } from '../state';

/**
The picker's preset row: the colours the active style would itself have painted.
*/
export function presetsForStyle(): PresetSwatch[] {
    return presetSwatchesFor({
        fills: style().fills,
        palette: isDarkMode() ? style().regions.dark : style().regions.light,
    });
}

/**
The marker picker offers Colour and Gradient, never Pattern: a 13 px label over a hatch is noise,
while a gradient keeps its ramp as a frame around the solid text pad.
*/
export function markerPickerFills(
    fills: ColorPickerFills | undefined
): ColorPickerFills | undefined {
    if (fills === undefined) {
        return undefined;
    }
    const value = fills.value.startsWith('pat:') ? fills.chips.color.value : fills.value;
    return {
        ...fills,
        value,
        chips: {
            ...fills.chips,
            patterns: [],
            defaultKind: 'color',
            defaultPattern: undefined,
        },
        pattern: undefined,
    };
}

/**
The picker edits a mutable object, so a stored fill is copied before it is handed over.
*/
export function toMutable(fill: ShapeFill): MutableShapeFill {
    return {
        ...fill,
        gradientColors: fill.gradientColors === undefined ? undefined : [...fill.gradientColors],
    };
}
