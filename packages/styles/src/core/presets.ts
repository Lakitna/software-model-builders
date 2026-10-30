/**
 * The colour picker's preset row, as data: the colours the active style paints with, flattened into
 * one pickable list. Split out of `fill-options.ts` — a preset is not a fill choice, it is a route
 * into `Custom color`, which is why it lives on its own.
 */

import { normalizeHex } from './color';
import { PATTERN_LABELS } from './fill-options';
import type { StyleFills } from './types';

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
