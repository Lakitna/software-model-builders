/**
 * The per-shape fill menu, as data.
 *
 * Every builder offers the same choices in the same order, so the menu is defined once here and both
 * editors map it onto their own controls. Keeping it out of a DOM module means the rules can be
 * unit-tested without a browser: which options a style offers, which one a shape currently shows, and
 * the override-visibility rule that keeps a hatched shape hatchable after the viewer switches to a
 * style with no hatches.
 */

import { normalizeHex } from './color';
import type { ShapeFill } from './fills';
import type { PatternName, StyleFills } from './types';

/**
Visible labels for the hatch patterns. Pattern names are data (they travel in the URL), so these
labels are the only human wording the menu adds.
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
 * ships, de-duplicated because styles list patterns per palette token. A gradient adds
 * `Custom gradient` — the style's own gradients stay the default cycle per position, so the menu
 * offers authoring your own stops rather than picking another preset. A shape that already carries
 * an override keeps it visible even when the current style does not offer it, so the override can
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
            options.push({ value: `${PATTERN_PREFIX}${name}`, label: PATTERN_LABELS[name] });
        }
    }

    if ((fills.gradients ?? []).length > 0 || shape.gradientColors !== undefined) {
        options.push({ value: FILL_VALUE.customGradient, label: 'Custom gradient' });
    }

    const existingPattern = shape.fillPattern;
    if (
        existingPattern !== undefined &&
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
    | { readonly kind: 'customGradient' };

export function fillChoiceOf(value: string): FillChoice | undefined {
    if (value === FILL_VALUE.styleDefault) {
        return { kind: 'styleDefault' };
    }
    if (value === FILL_VALUE.color) {
        return { kind: 'customColor' };
    }
    if (value === FILL_VALUE.customGradient) {
        return { kind: 'customGradient' };
    }
    if (!value.startsWith(PATTERN_PREFIX)) {
        return undefined;
    }
    const name: unknown = value.slice(PATTERN_PREFIX.length);
    return isPatternName(name) ? { kind: 'pattern', name } : undefined;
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
    /**
    Ink for the current theme. Never mixed in with the palette — it is the fallback a hatch reaches
    — but it *is* the last resort when a style offers no colour of its own, so the row is never empty.
    */
    readonly ink: string;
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
 * style that offers no colour at all still yields the theme's ink, so the row is never empty.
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
    if (swatches.length === 0) {
        push(context.ink, 'Ink');
    }

    return swatches.slice(0, PRESET_SWATCH_LIMIT);
}
