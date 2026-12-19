/**
 * The colour picker's fill tabs, as data: every way a shape can be filled under a style, grouped by
 * kind, each entry carrying what the picker needs to draw it.
 *
 * Split out of `fill-options.ts` so the *menu vocabulary* (what a value means) and the *chip data*
 * (what a value looks like) stay separate concerns. This module builds previews only — it never
 * touches the DOM, which is why a chip and the shape it applies cannot disagree about the tile.
 */

import {
    CUSTOM_GRADIENT,
    FILL_VALUE,
    GRADIENT_PREFIX,
    PATTERN_LABELS,
    PATTERN_PREFIX,
    fillOptionsFor,
    gradientSeedStops,
} from './fill-options';
import type { FillPattern, ShapeFill } from './fills';
import {
    MAX_GRADIENT_STOPS,
    MIN_GRADIENT_STOPS,
    gradientForShape,
    normalizeGradientAngle,
    patternForShape,
    patternTile,
} from './fills';
import type { PatternName, StyleFills } from './types';

/**
One swatch in the picker's fill tabs: the value the editor understands, a label, and a CSS
`background` that previews it. Backgrounds are built here, not in the picker, so a hatch preview and
the hatch itself cannot drift apart by accident.
*/
export interface FillChip {
    readonly value: string;
    readonly label: string;
    readonly background: string;
    /**
    SVG mask for a hatch chip: the tile is drawn as a mask so the chip's ink can be `currentColor`.
    */
    readonly mask?: string;
    readonly maskSize?: string;
}

export interface FillChipGroups {
    /**
    Clears every override — the shape follows the style again.
    */
    readonly styleDefault: FillChip;
    /**
    The kind the **style** paints when the shape carries no override, i.e. the tab a style-default
    shape should open on: a pattern style opens Pattern before the user has picked anything, where a
    solid style opens Colour. The same three words as the picker's own tab ids, on purpose — the app
    never translates between them.
    */
    readonly defaultKind: 'color' | 'pattern' | 'gradient';
    /**
    The hatch the style paints for **this** shape when it carries no override — the style's cycle is
    positional, so layer 1 may hatch differently from layer 0. The picker marks this chip and
    previews this tile, so a style-default shape opens on the pattern it actually has.
    */
    readonly defaultPattern?: PatternName;
    /**
    The custom-colour entry — how a hatched or gradient shape gets back to a solid fill.
    */
    readonly color: FillChip;
    readonly patterns: readonly FillChip[];
    /**
    The shape's hatch scale, resolved (`1` = the style's own density). The Pattern tab's Scale row
    reads it and the chips are drawn at it, so the preview cannot lie about the tile size.
    */
    readonly patternScale: number;
    /**
    `Custom gradient` first, then one chip per gradient the style ships. Never empty: every style
    can author a gradient.
    */
    readonly gradients: readonly FillChip[];
    /**
    One chip per stop of the gradient the Gradient tab edits, in painting order, with the stop's own
    colour as its `background`. The picker lets the user pick a stop and then edits it with the
    shared colour editor, so gradient authoring never leaves the popover.
    */
    readonly gradientStops: readonly FillChip[];
    /**
    The gradient's direction in CSS degrees (`0` = to top, `90` = to right), resolved — never
    undefined, so the picker's Angle row and its preview share one number with the renderer.
    */
    readonly gradientAngle: number;
    /**
    Whether the Gradient tab may add or remove a stop. The bounds live here, not in the picker.
    */
    readonly canAddStop: boolean;
    readonly canRemoveStop: boolean;
    /**
    CSS `background` for the preview swatch: the hatch's ink when the shape hatches, its ramp when it
    is a gradient, else its colour — so the preview never lies about a shape that is not solid. The
    tile itself comes from the chip it matches, because a preview only paints a hatch through a mask.
    */
    readonly preview: string;
}

export interface FillChipContext {
    readonly fills: StyleFills;
    readonly shape: ShapeFill;
    /**
    The colour the shape paints now, used as the `Custom color` swatch.
    */
    readonly color: string;
    /**
    The shape's position in the style's cycle. Hatches and gradients cycle per shape, so what a
    style-default shape paints — and therefore what the picker previews — depends on it.
    */
    readonly index: number;
    /**
    The active theme's ink: the last-resort hatch colour, exactly as the renderer resolves it.
    */
    readonly ink: string;
}

/**
The order the picker lists hatches in. There is no `none` entry: a shape with no hatch is expressed
with alpha, and a style's own `none` is not something to choose.
*/
const PATTERN_ORDER: readonly PatternName[] = ['diag45', 'diag-45', 'cross', 'horizontal', 'dots'];

/**
 * A hatch as an *SVG mask*, drawn from the very tile the renderer paints (`patternTile`), so a 30px
 * chip and a 400px shape tile identically by construction.
 *
 * A mask rather than a background image because the pattern's ink must follow a CSS colour: the chip
 * paints `currentColor` through the mask, which a `background-image` data URI cannot do.
 */
function patternMaskFor(
    name: PatternName,
    fills: StyleFills,
    scale = 1
): { readonly mask: string; readonly maskSize: string } | undefined {
    if (name === 'none') {
        // Nothing to mask: the chip shows its own background instead of a tile.
        return undefined;
    }
    const tile = patternTile(name, fills.patternSpacing * scale, fills.patternStroke);
    const body =
        tile.shape.kind === 'circle'
            ? `<circle cx="${String(tile.shape.cx)}" cy="${String(tile.shape.cy)}" r="${String(tile.shape.r)}" fill="#fff"/>`
            : `<path d="${tile.shape.d}" fill="none" stroke="#fff" stroke-width="${String(tile.stroke)}"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(tile.size)}" height="${String(tile.size)}">${body}</svg>`;
    return {
        mask: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
        // The tile repeats at the defs' spacing, exactly like the shape does.
        maskSize: `${String(tile.size)}px ${String(tile.size)}px`,
    };
}

/**
"No fill" has to be visible: a checkerboard reads as "nothing" without a colour.
*/
const NO_PATTERN_BACKGROUND =
    'repeating-conic-gradient(rgb(127 127 127 / 22%) 0 25%, transparent 0 50%) 0 0 / 8px 8px';

function gradientBackground(stops: readonly string[], angle: number): string {
    return stops.length === 0
        ? 'transparent'
        : `linear-gradient(${String(angle)}deg, ${stops.join(', ')})`;
}

/**
Visible name for one stop: words for the two- and three-stop cases every style uses, a number past
that. The same wording the toolbar used when it had one picker per stop.
*/
function stopLabel(index: number, count: number): string {
    const numbered = `Gradient stop ${String(index + 1)}`;
    if (count === 2) {
        return index === 0 ? 'Gradient start' : 'Gradient end';
    }
    const named = ['Gradient start', 'Gradient middle', 'Gradient end'].at(index);
    return count === 3 ? (named ?? numbered) : numbered;
}

/**
The kind a style paints by itself. Which hatch a given shape lands on depends on its index, and a
`none` hatch paints nothing, but neither changes the answer: a style that has hatches at all is a
pattern style, and the tab is only a view until the user picks something.
*/
function styleFillKind(fills: StyleFills): 'color' | 'pattern' | 'gradient' {
    if (fills.mode === 'pattern' && fills.patterns.some((pattern) => pattern.name !== 'none')) {
        return 'pattern';
    }
    const hasGradients = fills.mode === 'gradient' && (fills.gradients ?? []).length > 0;
    return hasGradients ? 'gradient' : 'color';
}

/**
The stops of the gradient the Gradient tab edits, one selectable chip per stop, carrying the stop's
own colour so the picker can load it into the shared editor.
*/
function gradientStopChips(stops: readonly string[]): FillChip[] {
    return stops.map((stop, index) => ({
        value: `stop:${String(index)}`,
        label: stopLabel(index, stops.length),
        background: stop,
    }));
}

/**
 * The fill tabs' contents: every way this shape can be filled under this style, grouped by kind.
 *
 * Pattern chips come from `fillOptionsFor`, so a shape that carries a hatch the current style does not
 * ship still shows it (and can be reset). Gradient chips are `Custom gradient` plus the style's own
 * gradients, which is the one thing the old `<select>` could not offer.
 */
export function fillChipsFor(context: FillChipContext): FillChipGroups {
    const options = fillOptionsFor(context.fills, context.shape);
    // Every hatch, in every style: the tab is a palette of looks, not a list of what this style
    // happens to ship. `currentColor` lets each chip follow the tint the user has chosen, and the
    // tile is drawn at the shape's own scale so the chip previews the density it will paint.
    const scale = context.shape.patternScale ?? 1;
    const patterns = PATTERN_ORDER.map((name) => {
        const tile = patternMaskFor(name, context.fills, scale);
        const value = `${PATTERN_PREFIX}${name}`;
        const label = PATTERN_LABELS[name];
        const background = name === 'none' ? NO_PATTERN_BACKGROUND : 'currentColor';
        return tile === undefined
            ? { value, label, background }
            : { value, label, background, mask: tile.mask, maskSize: tile.maskSize };
    });

    const styleGradients = (context.fills.gradients ?? []).map((gradient, index) => ({
        value: `${GRADIENT_PREFIX}${String(index)}`,
        label: `Gradient ${String(index + 1)}`,
        background: gradientBackground(
            gradient.stops,
            normalizeGradientAngle(gradient.angle ?? context.shape.gradientAngle)
        ),
    }));
    // Resolve once, through the same helper the renderer and `applyFillChoiceToShape` use, on the
    // shape the apply will read: a press on `Custom gradient` clears an explicit hatch first, so a
    // hatched shape seeds the style's ramp (or the colour seed), never a preview the click discards.
    const appliedShape = Object.assign(structuredClone(context.shape), {
        fillPattern: undefined,
    });
    const shownGradient = gradientForShape(context.fills, appliedShape, context.index);
    const customStops =
        shownGradient === undefined ? gradientSeedStops(context.color) : shownGradient.stops;
    // The press clears `colorCustom` but keeps the shape's `gradientAngle`, so the direction it
    // paints is the same resolver with the suppression lifted. The stops above deliberately do not
    // come from this call: for a hand-picked colour the press seeds them from the colour.
    const appliedGradient = gradientForShape(
        context.fills,
        Object.assign(structuredClone(appliedShape), { colorCustom: undefined }),
        context.index
    );
    const appliedAngle = appliedGradient === undefined ? undefined : appliedGradient.angle;
    // One direction for the whole tab: the ramp resolved above (shape's own angle, else the style's
    // gradient at this shape's index), else the direction the press would paint, else the default
    // diagonal. Everything below (chips, preview, the picker's Angle row) uses this number.
    const shownAngle = shownGradient === undefined ? undefined : shownGradient.angle;
    const gradientAngle =
        shownAngle ?? appliedAngle ?? normalizeGradientAngle(context.shape.gradientAngle);
    /**
    `Custom gradient` leads: it is the one entry every style offers, and the stops it seeds are the
    first thing the Gradient tab shows.
    */
    const customOption = options.find((option) => option.value === CUSTOM_GRADIENT);
    const customLabel = customOption === undefined ? '' : customOption.label;
    const gradients: FillChip[] = [
        {
            value: CUSTOM_GRADIENT,
            label: customLabel,
            background: gradientBackground(customStops, gradientAngle),
        },
        ...styleGradients,
    ];
    // Resolved exactly as the renderer resolves it, position included: a style-default shape in a
    // pattern style hatches with *its* entry of the cycle, not the style's first one.
    const shown = effectivePattern(context);

    const groups: FillChipGroups = {
        styleDefault: {
            value: FILL_VALUE.styleDefault,
            label: 'Style default',
            background: 'transparent',
        },
        defaultKind: styleFillKind(context.fills),
        color: { value: FILL_VALUE.color, label: 'Custom color', background: context.color },
        patterns,
        patternScale: scale,
        gradients,
        gradientStops: gradientStopChips(customStops),
        gradientAngle,
        canAddStop: customStops.length < MAX_GRADIENT_STOPS,
        canRemoveStop: customStops.length > MIN_GRADIENT_STOPS,
        preview: previewBackground(context, shown),
    };
    return shown === undefined
        ? groups
        : Object.assign(structuredClone(groups), { defaultPattern: shown.name });
}

/**
The hatch the shape paints, style cycle and position included — `undefined` when it paints none, so
callers never have to special-case the `none` pattern.
*/
function effectivePattern(context: FillChipContext): FillPattern | undefined {
    const pattern = patternForShape(context.fills, context.shape, context.index, context.ink);
    return pattern === undefined || pattern.name === 'none' ? undefined : pattern;
}

/**
What the shape paints, as one CSS background — the preview swatch's colour. A hatch is painted
through the matching chip's mask, so this is the ink it is stroked in.
*/
function previewBackground(context: FillChipContext, pattern: FillPattern | undefined): string {
    if (pattern !== undefined) {
        return pattern.color;
    }
    if (context.shape.colorCustom === true) {
        return context.color;
    }
    const gradient = gradientForShape(context.fills, context.shape, context.index);
    return gradient === undefined
        ? context.color
        : gradientBackground(gradient.stops, gradient.angle);
}
