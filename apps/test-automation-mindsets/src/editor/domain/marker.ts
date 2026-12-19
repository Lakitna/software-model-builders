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
    return {
        mode: MARKER_FILLS.mode,
        patterns: MARKER_FILLS.patterns,
        gradients: source.gradients,
        patternSpacing: MARKER_FILLS.patternSpacing,
        patternStroke: MARKER_FILLS.patternStroke,
        patternOpacity: MARKER_FILLS.patternOpacity,
    };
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
    const chips: ColorPickerFills['chips'] = {
        styleDefault: fills.chips.styleDefault,
        defaultKind: 'color',
        defaultPattern: undefined,
        color: fills.chips.color,
        patterns: [],
        patternScale: fills.chips.patternScale,
        gradients: fills.chips.gradients,
        gradientStops: fills.chips.gradientStops,
        gradientAngle: fills.chips.gradientAngle,
        canAddStop: fills.chips.canAddStop,
        canRemoveStop: fills.chips.canRemoveStop,
        preview: fills.chips.preview,
    };
    return {
        value,
        chips,
        select: (nextValue, colour) => fills.select(nextValue, colour),
        pattern: undefined,
        gradient: fills.gradient,
        selectStop: (index) => {
            fills.selectStop(index);
        },
    };
}

/**
The picker edits a mutable object, so a stored fill is copied before it is handed over. A region
keeps its hatch fields here; the marker's own branch uses `markerDraft()` instead.
*/
export function toMutable(fill: ShapeFill): MutableShapeFill {
    const mutable: MutableShapeFill = { color: fill.color };
    if (fill.colorCustom !== undefined) {
        mutable.colorCustom = fill.colorCustom;
    }
    if (fill.fillPattern !== undefined) {
        mutable.fillPattern = fill.fillPattern;
    }
    if (fill.patternColor !== undefined) {
        mutable.patternColor = fill.patternColor;
    }
    if (fill.patternScale !== undefined) {
        mutable.patternScale = fill.patternScale;
    }
    if (fill.gradientColors !== undefined) {
        mutable.gradientColors = [...fill.gradientColors];
    }
    if (fill.gradientAngle !== undefined) {
        mutable.gradientAngle = fill.gradientAngle;
    }
    if (fill.opacity !== undefined) {
        mutable.opacity = fill.opacity;
    }
    return mutable;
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
