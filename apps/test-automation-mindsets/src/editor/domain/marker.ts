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
    type StyleFills,
    PATTERN_STROKE,
    PATTERN_TILE,
    presetSwatchesFor,
} from '@repo/styles';
import { isDarkMode } from '@repo/theme';
import type { ColorPickerFills } from '@repo/ui';

import { style } from '../state';

/**
The marker's own fill policy, fed to the shared picker for a selected marker. A marker paints
`fill.color` or the author's own gradient stops and nothing else, so the style's hatch cycle must
not be reachable: under a pattern-mode style (`fills.mode === 'pattern'`) `hatchOf()` sees the cycle,
`onInput()` writes `patternColor`, and the pick changes nothing on the plate. One `none` pattern keeps
`hatchOf()` answering `undefined`, so a pick lands on `fill.color` in every style.
*/
const MARKER_FILLS: StyleFills = {
    mode: 'solid',
    patterns: [{ name: 'none' }],
    patternSpacing: PATTERN_TILE,
    patternStroke: PATTERN_STROKE,
    patternOpacity: 1,
};

/**
The policy a marker's picker actually reads: the hatch cycle is replaced as above, but the style's
gradients are carried through, so a gradient-mode style (`unicorn`) still offers its six ramps as
chips on the Gradient tab. The `Custom gradient` chip still seeds from the plate colour — carrying
`gradients` restores the style's chips, not that seed.
*/
export function markerFills(source: StyleFills = style().fills): StyleFills {
    return { ...MARKER_FILLS, gradients: source.gradients };
}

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
The picker edits a mutable object, so a stored fill is copied before it is handed over. A region
keeps its hatch fields here; the marker's own branch uses `markerDraft()` instead.
*/
export function toMutable(fill: ShapeFill): MutableShapeFill {
    return {
        ...fill,
        gradientColors: fill.gradientColors === undefined ? undefined : [...fill.gradientColors],
    };
}

/**
The marker's copy of a stored fill: a solid draft, because the renderer never reads a marker's
hatch. A legacy `fillPattern`, `patternColor` or `patternScale` is dropped rather than kept —
otherwise the trigger reads "Pattern colour" and its writes land on a field the plate never paints.
Regions must not use this: their hatch is what they paint.
*/
export function markerDraft(fill: ShapeFill): MutableShapeFill {
    const draft = toMutable(fill);
    delete draft.fillPattern;
    delete draft.patternColor;
    delete draft.patternScale;
    return draft;
}
