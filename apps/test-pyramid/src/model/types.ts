/**
The pyramid model's shapes and bounds.

The in-memory model is explicit; the URL codec in `url-state.ts` serialises it verbatim, so there is no
separate wire form here.
*/

import { clampOpacity as clampOpacityShared } from '@repo/styles';

import type { PatternName } from '../styles/types';

/**
Narrow an untrusted value to a hatch-pattern name. Defined once in `@repo/styles` alongside the
labels, so the pyramid, the graph and the fill menu agree on what exists.
*/
export { isPatternName } from '@repo/styles';

/**
This builder's default fill opacity: layers are opaque until the user says otherwise.
*/
export const DEFAULT_LAYER_OPACITY = 1;

/**
Clamp to the shared opacity bounds, falling back to this builder's default.
*/
export function clampOpacity(value: number): number {
    return clampOpacityShared(value, DEFAULT_LAYER_OPACITY);
}

export interface GeneratorLayer {
    label: string;
    notes: string;
    /**
    Fill color as #rrggbb
    */
    color: string;
    /**
     * True once the user hand-picked `color` in the editor. Styles may override layer fills
     * with their own palette, but never override a custom color. Optional so old links
     * (without the field) keep parsing — absent means false.
     */
    colorCustom?: boolean;
    /**
     * Per-layer fill overrides chosen in the editor for styles whose layers are not plain
     * colors. They win over the style's default cycle but lose to `colorCustom`.
     */
    fillPattern?: PatternName;
    /**
     * The layer's own gradient stops (2–6 #rrggbb colors) picked in the editor — renders a
     * custom linearGradient instead of the style's predefined cycle. Like patternColor it
     * recolors the gradient WITHOUT flattening; only meaningful while the layer renders
     * a gradient.
     */
    gradientColors?: string[];
    /**
     * Direction of this layer's own gradient, in CSS degrees (0 = to top, 90 = to right). Absent
     * means the style's direction, which is absent the default diagonal. Only meaningful with
     * `gradientColors`.
     */
    gradientAngle?: number;
    /**
     * Tint picked for this layer's hatch pattern (draftsman et al.) — recolors the pattern
     * WITHOUT flattening it to a solid fill. Only meaningful while the layer renders a
     * pattern; ignored for solid fills.
     */
    patternColor?: string;
    /**
     * Density of this layer's hatch: a multiplier on the style's tile spacing, 0.5–3. Absent
     * means the style's own density, so old links keep parsing unchanged. Only meaningful while
     * the layer renders a pattern.
     */
    patternScale?: number;
    /**
    Fill opacity, 0.05–1. Absent means fully opaque, so old links keep parsing unchanged.
    */
    opacity?: number;
}

export interface PyramidModel {
    version: number;
    /**
    Optional heading drawn above the pyramid.
    */
    title?: string;
    /**
    Optional free-text line drawn below the pyramid — e.g. crediting the preset's creator.
    */
    descriptor?: string;
    /**
    Index 0 is the TOP layer of the pyramid.
    */
    layers: GeneratorLayer[];
    /**
    Length is always `layers.length + 1`. widths[i] is the top edge of layer i; the last entry is the bottom edge. Values 0..100.
    */
    widths: number[];
}

export const MODEL_VERSION = 1;
export const MIN_LAYERS = 1;
export const MAX_LAYERS = 20;
export const MIN_WIDTH = 0;
export const MAX_WIDTH = 100;

/**
Colors assigned to newly added layers, cycled by layer index.
*/
export const PALETTE = [
    '#e63946',
    '#f4a261',
    '#e9c46a',
    '#2a9d8f',
    '#457b9d',
    '#1d3557',
    '#b56576',
    '#6d597a',
    '#355c7d',
    '#99b898',
    '#f28482',
    '#84a98c',
];

/**
 * A named, complete pyramid model that can be applied to the editor in one step.
 * `data` is static — callers MUST apply it via `cloneModel()`, since the editor mutates models.
 */
export interface PyramidPreset {
    name: string;
    data: PyramidModel;
}

/**
Clamp a width into the 0..100 range the silhouette uses.
*/
export function clampWidth(value: number): number {
    return Number.isFinite(value)
        ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)))
        : MIN_WIDTH;
}
