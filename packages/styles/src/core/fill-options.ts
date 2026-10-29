/**
 * The per-shape fill menu, as data.
 *
 * Every builder offers the same choices in the same order, so the menu is defined once here and both
 * editors map it onto their own controls. Keeping it out of a DOM module means the rules can be
 * unit-tested without a browser: which options a style offers, which one a shape currently shows, and
 * the override-visibility rule that keeps a hatched shape hatchable after the viewer switches to a
 * style with no hatches.
 */

import { normalizeHex, parseHex, toHex } from './color';
import type { FillPattern, ShapeFill } from './fills';
import {
    MAX_GRADIENT_STOPS,
    MIN_GRADIENT_STOPS,
    gradientForShape,
    normalizeGradientAngle,
    patternForShape,
} from './fills';
import type { PatternName, StyleFills } from './types';

/**
Visible labels for the hatch patterns. Pattern names are data (they travel in the URL), so these
labels are the only human wording the menu adds. `none` stays in the register because a style uses it
to say "no hatch at this position" and because stored models may still carry it — it is never offered
as a fill: transparency is a first-class control (the alpha row), so "no fill" is not a pattern.
*/
export const PATTERN_LABELS: Record<PatternName, string> = {
    none: 'Plain (no fill)',
    diag45: 'Diagonal hatch',
    'diag-45': 'Reverse diagonal hatch',
    cross: 'Cross hatch',
    dots: 'Dots',
    horizontal: 'Horizontal lines',
};

/**
The `<select>` values. Empty string means "no override — follow the style", which is why it is the
default that clears every shape field.
*/
const FILL_VALUE = {
    styleDefault: '',
    color: 'color',
    customGradient: 'grad:custom',
} as const;

const PATTERN_PREFIX = 'pat:';
const GRADIENT_PREFIX = 'grad:';
const CUSTOM_GRADIENT = `${GRADIENT_PREFIX}custom`;

/**
Narrow `unknown` to a hatch name. The labels are the register of what exists, so a name that is not
in there cannot be offered or parsed.
*/
export function isPatternName(value: unknown): value is PatternName {
    return typeof value === 'string' && Object.hasOwn(PATTERN_LABELS, value);
}

export interface FillOption {
    readonly value: string;
    readonly label: string;
}

/**
 * Every fill a shape can be switched to in this style.
 *
 * `Style default` and `Custom color` are always offered. A pattern style adds one entry per hatch it
 * ships, de-duplicated because styles list patterns per palette token. `Custom gradient` is always
 * offered too — a style that ships no gradients must not lock the user out of authoring one, and a
 * shape that already carries stops can always get back to them. The style's own gradients are not
 * menu entries: they are chips in the picker's Gradient tab. A shape that already carries an
 * override keeps it visible even when the current style does not offer it, so the override can
 * always be reset: a hatched shape stays hatchable after switching to a style with no hatches.
 */
export function fillOptionsFor(fills: StyleFills, shape: ShapeFill): FillOption[] {
    const options: FillOption[] = [
        { value: FILL_VALUE.styleDefault, label: 'Style default' },
        { value: FILL_VALUE.color, label: 'Custom color' },
    ];

    if (fills.mode === 'pattern') {
        const patternNames = new Set(fills.patterns.map((pattern) => pattern.name));
        for (const name of patternNames) {
            // `none` is the style saying "no hatch here", not a look the user can pick.
            if (name !== 'none') {
                options.push({ value: `${PATTERN_PREFIX}${name}`, label: PATTERN_LABELS[name] });
            }
        }
    }

    // Never limit what can be authored: `Custom gradient` is offered whatever the style ships, so a
    // gradient-free style still has a way into the Gradient tab.
    options.push({ value: FILL_VALUE.customGradient, label: 'Custom gradient' });

    const existingPattern = shape.fillPattern;
    if (
        existingPattern !== undefined &&
        existingPattern !== 'none' &&
        options.every((option) => option.value !== `${PATTERN_PREFIX}${existingPattern}`)
    ) {
        options.push({
            value: `${PATTERN_PREFIX}${existingPattern}`,
            label: PATTERN_LABELS[existingPattern],
        });
    }

    return options;
}

/**
 * The `<select>` value that shows what the shape actually paints. A hand-picked colour beats an
 * inherited pattern, and a hatch beats gradient stops — the same precedence the renderer resolves
 * fills with.
 */
export function fillSelectionFor(shape: ShapeFill): string {
    if (shape.colorCustom === true) {
        return FILL_VALUE.color;
    }
    if (shape.fillPattern !== undefined) {
        return `${PATTERN_PREFIX}${shape.fillPattern}`;
    }
    return shape.gradientColors === undefined ? FILL_VALUE.styleDefault : FILL_VALUE.customGradient;
}

/**
 * The fill a menu value stands for, as a patch to apply to the shape. Central so an editor never
 * re-implements the value vocabulary — and so the two editors cannot drift apart.
 */
export type FillChoice =
    | { readonly kind: 'styleDefault' }
    | { readonly kind: 'customColor' }
    | { readonly kind: 'pattern'; readonly name: PatternName }
    | { readonly kind: 'customGradient' }
    | { readonly kind: 'styleGradient'; readonly index: number };

export function fillChoiceOf(value: string): FillChoice | undefined {
    if (value === FILL_VALUE.styleDefault) {
        return { kind: 'styleDefault' };
    }
    if (value === FILL_VALUE.color) {
        return { kind: 'customColor' };
    }
    if (value === CUSTOM_GRADIENT) {
        return { kind: 'customGradient' };
    }
    if (value.startsWith(PATTERN_PREFIX)) {
        const name: unknown = value.slice(PATTERN_PREFIX.length);
        return isPatternName(name) ? { kind: 'pattern', name } : undefined;
    }
    if (value.startsWith(GRADIENT_PREFIX)) {
        // `grad:<index>` picks one of the style's own gradients; anything else is not a fill.
        const index = Number(value.slice(GRADIENT_PREFIX.length));
        return Number.isSafeInteger(index) && index >= 0
            ? { kind: 'styleGradient', index }
            : undefined;
    }
    return undefined;
}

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
    CSS `background` for the preview swatch: the fill as it will actually paint (hatch, gradient or
    solid), so the preview never lies about a shape that is not solid.
    */
    readonly preview: string;
    /**
    When the shape is hatched, the preview paints `preview` through this mask instead of showing a
    solid block.
    */
    readonly previewMask?: string;
    readonly previewMaskSize?: string;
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
 * A hatch as an *SVG mask*, built from the very path data the renderer uses (`@repo/svg`'s
 * `patternElement`), so a 30px chip and a 400px shape tile identically and cannot drift apart.
 *
 * A mask rather than a background image because the pattern's ink must follow a CSS colour: the chip
 * paints `currentColor` through the mask, which a `background-image` data URI cannot do.
 */
function patternMask(name: PatternName, fills: StyleFills, scale = 1): string {
    const s = Math.max(2, fills.patternSpacing * scale);
    const w = Math.max(1, fills.patternStroke);
    const halfNeg = String(-s / 2);
    const halfPos = String(s / 2);
    const oneAndHalf = String(s * 1.5);
    const spacing = String(s);
    // Same three paths as the renderer's defs: `diag45` climbs left-to-right (y grows downward).
    const d45 = `M0 ${spacing}L${spacing} 0M${halfNeg} ${halfPos}L${halfPos} ${halfNeg}M${halfPos} ${oneAndHalf}L${oneAndHalf} ${halfPos}`;
    const d135 = `M0 0L${spacing} ${spacing}M${halfNeg} ${halfPos}L${halfPos} ${oneAndHalf}M${halfPos} ${halfNeg}L${oneAndHalf} ${halfPos}`;
    const dH = `M0 ${halfPos}L${spacing} ${halfPos}`;
    const ink = `fill="none" stroke="#fff" stroke-width="${String(w)}"`;
    let body: string;
    switch (name) {
        case 'none': {
            return '';
        }
        case 'dots': {
            body = `<circle cx="${String(s / 2)}" cy="${String(s / 2)}" r="${String(Math.max(1, w * 1.1))}" fill="#fff"/>`;
            break;
        }
        case 'horizontal': {
            body = `<path d="${dH}" ${ink}/>`;
            break;
        }
        case 'cross': {
            body = `<path d="${d45} ${d135}" ${ink}/>`;
            break;
        }
        case 'diag45': {
            body = `<path d="${d45}" ${ink}/>`;
            break;
        }
        case 'diag-45': {
            body = `<path d="${d135}" ${ink}/>`;
            break;
        }
        default: {
            body = '';
            break;
        }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${spacing}" height="${spacing}">${body}</svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
The mask's tile size in CSS pixels — the mask repeats at the defs' spacing, exactly like the shape.
*/
function patternMaskSize(fills: StyleFills, scale = 1): string {
    const s = Math.max(2, fills.patternSpacing * scale);
    return `${String(s)}px ${String(s)}px`;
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
A gradient needs two different stops to read as one, and a style may ship none. The seed is then the
shape's own colour plus a shade of it, so `Custom gradient` visibly changes the shape on the first
click instead of waiting for the user to hunt for a second stop.
*/
function gradientSeedStops(color: string): readonly string[] {
    const parsed = parseHex(color);
    if (parsed === undefined) {
        return [color, color];
    }
    // Halfway to the far end of the scale: dark colours lighten, light colours darken.
    const isDark = (parsed.r * 299 + parsed.g * 587 + parsed.b * 114) / 1000 < 128;
    const target = isDark ? 255 : 0;
    const mix = (channel: number): number => Math.round((channel + target) / 2);
    return [color, toHex({ r: mix(parsed.r), g: mix(parsed.g), b: mix(parsed.b), a: 1 })];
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
    const patterns = PATTERN_ORDER.map((name) => ({
        value: `${PATTERN_PREFIX}${name}`,
        label: PATTERN_LABELS[name],
        background: name === 'none' ? NO_PATTERN_BACKGROUND : 'currentColor',
        mask: patternMask(name, context.fills, scale) || undefined,
        maskSize: patternMaskSize(context.fills, scale),
    }));

    const styleGradients = (context.fills.gradients ?? []).map((gradient, index) => ({
        value: `${GRADIENT_PREFIX}${String(index)}`,
        label: `Gradient ${String(index + 1)}`,
        background: gradientBackground(
            gradient.stops,
            normalizeGradientAngle(gradient.angle ?? context.shape.gradientAngle)
        ),
    }));
    const customStops =
        context.shape.gradientColors ??
        context.fills.gradients?.[0]?.stops ??
        gradientSeedStops(context.color);
    // One direction for the whole tab: the shape's own, else the style's first gradient, else the
    // default diagonal. Everything below (chips, preview, the picker's Angle row) uses this number.
    const gradientAngle = normalizeGradientAngle(
        context.shape.gradientAngle ?? context.fills.gradients?.[0]?.angle
    );
    /**
    `Custom gradient` leads: it is the one entry every style offers, and the stops it seeds are the
    first thing the Gradient tab shows.
    */
    const customLabel = options.find((option) => option.value === CUSTOM_GRADIENT)?.label ?? '';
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

    return {
        styleDefault: {
            value: FILL_VALUE.styleDefault,
            label: 'Style default',
            background: 'transparent',
        },
        defaultKind: styleFillKind(context.fills),
        ...(shown !== undefined && { defaultPattern: shown.name }),
        color: { value: FILL_VALUE.color, label: 'Custom color', background: context.color },
        patterns,
        patternScale: scale,
        gradients,
        gradientStops: gradientStopChips(customStops),
        gradientAngle,
        canAddStop: customStops.length < MAX_GRADIENT_STOPS,
        canRemoveStop: customStops.length > MIN_GRADIENT_STOPS,
        preview: previewBackground(context, shown),
        previewMask:
            shown === undefined || shown.name === 'none'
                ? undefined
                : patternMask(shown.name, context.fills, scale) || undefined,
        previewMaskSize: patternMaskSize(context.fills, scale),
    };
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
What the shape paints, as one CSS background — the preview swatch's content. A hatch is supplied
separately as `previewMask`, so this is the ink it is painted in.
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

/**
One clickable preset in the colour picker: a colour the active style would itself have painted.
*/
export interface PresetSwatch {
    readonly color: string;
    readonly label: string;
}

/**
How many presets the picker shows. Resolved by the owner at 24 (2026-10-29) — "may change later
depending on how it looks" — so this is the one place to change it; nothing else assumes a count.
*/
export const PRESET_SWATCH_LIMIT = 24;

export interface PresetSwatchContext {
    readonly fills: StyleFills;
    /**
    The style's positional palette for the current theme, or `undefined` when it is not palette-driven.
    */
    readonly palette: readonly string[] | undefined;
}

/**
 * The colours the active style paints with, flattened into one pickable row.
 *
 * Palette first, then the hatch colours, then the gradient stops — the order in which a shape under
 * this style would actually be painted, so "the style's colour" is always near the top. A picked
 * preset is a *route into* `Custom color`: it locks in what the style was already doing, which is
 * why the picker offers presets at all and why the fill menu itself is unchanged.
 *
 * De-duplicated case-insensitively, validated with `normalizeHex` (so a malformed style colour can
 * never reach a model), and capped at `PRESET_SWATCH_LIMIT` so the row stays one wrap on a laptop. A
 * style that paints no colour of its own — classic is data-driven, with no palette, hatches or
 * gradients — yields an empty list, and the picker hides the row rather than inventing an entry.
 */
export function presetSwatchesFor(context: PresetSwatchContext): PresetSwatch[] {
    const swatches: PresetSwatch[] = [];
    const seen = new Set<string>();

    const push = (color: string, label: string): void => {
        const normalized = normalizeHex(color);
        if (normalized === undefined || seen.has(normalized)) {
            return;
        }
        seen.add(normalized);
        swatches.push({ color: normalized, label });
    };

    const palette = context.palette ?? [];
    const gradients = context.fills.gradients ?? [];

    for (const [index, color] of palette.entries()) {
        push(color, `Palette ${String(index + 1)}`);
    }
    for (const pattern of context.fills.patterns) {
        // `none` draws nothing, so its colour (when a style supplies one) is not a paint.
        if (pattern.color !== undefined && pattern.name !== 'none') {
            push(pattern.color, PATTERN_LABELS[pattern.name]);
        }
    }
    for (const gradient of gradients) {
        for (const [index, stop] of gradient.stops.entries()) {
            push(stop, `Gradient stop ${String(index + 1)}`);
        }
    }

    return swatches.slice(0, PRESET_SWATCH_LIMIT);
}
