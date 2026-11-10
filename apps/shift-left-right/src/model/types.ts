/**
The graph model's shapes, and the bounds that keep them sane.

The in-memory model is explicit (`{x, y}` points, `{label}` phases). The compact wire form used by
the URL codec lives in `model/wire.ts` — only that encoding is condensed.
*/

import { clampOpacity as clampOpacityShared } from '@repo/styles';

import type { PatternName } from '@repo/styles';

export interface CurvePoint {
    /**
    Horizontal position, 0..100 (% of the plot width).
    */
    x: number;
    /**
    Vertical position, 0..100 (effort; 0 = baseline).
    */
    y: number;
}

export interface Curve {
    /**
    Shown inside the plot near the curve's peak and in the legend.
    */
    label: string;
    /**
    Fill/stroke color as #rrggbb.
    */
    color: string;
    /**
     * True once the user picks a color for this curve. Palette styles paint their own
     * positional colors over `color`; a custom curve always renders solid in it (mirrors
     * the reference app's layer `colorCustom`). Omitted (false) in the URL wire format.
     */
    colorCustom?: boolean;
    /**
    Free text shown in the legend below the graph.
    */
    notes: string;
    /**
     * Hatch this curve shows regardless of the style's cycle. Mirrors a pyramid layer, so both
     * builders offer the same fill vocabulary.
     */
    fillPattern?: PatternName;
    /**
    Colour the curve's hatch is stroked in; falls back to the style's pattern colour, then ink.
    */
    patternColor?: string;
    /**
    The curve's hatch density: a multiplier on the style's tile spacing, 0.5–3. Absent means the
    style's own density, so old links keep parsing unchanged.
    */
    patternScale?: number;
    /**
    The curve's own gradient stops (2–8 colours). Beats the style's gradient cycle.
    */
    gradientColors?: string[];
    /**
    Direction of the curve's own gradient, in CSS degrees (0 = to top, 90 = to right). Absent means
    the style's direction, which absent means the default diagonal.
    */
    gradientAngle?: number;
    /**
    Control points, kept sorted by ascending x. Between MIN_POINTS and MAX_POINTS entries.
    */
    points: CurvePoint[];
    /**
    Smooth Catmull-Rom spline through the points when true; straight polyline when false.
    */
    smooth: boolean;
    /**
    Fill opacity for translucent overlap, 0.05–1. Absent means this builder's default.
    */
    opacity?: number;
}

export interface Phase {
    /**
    X-axis label; the phase's position is its evenly-spaced index.
    */
    label: string;
}

/**
 * A moment in time on the timeline — a gate, decision, or release rather than a span. Unlike a
 * phase (a band with an evenly-spaced position), an event carries its own free `x` (0..100, % of
 * the plot width) so it keeps its position when phases are added or removed, exactly like a curve
 * point. It is drawn as a vertical line through the plot with a label + note callout above it.
 */
export interface GraphEvent {
    /**
    Short label shown in the callout above the plot.
    */
    label: string;
    /**
    Free-text description shown as a wrapped second line under the label.
    */
    note: string;
    /**
    Horizontal position, 0..100 (% of the plot width).
    */
    x: number;
}

export interface GraphModel {
    version: number;
    /**
    Optional heading drawn above the graph.
    */
    title?: string;
    /**
    Y-axis caption, e.g. "Test volume".
    */
    yAxisTitle?: string;
    /**
    Numeric scale + gridlines when true; qualitative axis when false.
    */
    numericAxis: boolean;
    /**
    X-axis phases, left to right. At least MIN_PHASES.
    */
    phases: Phase[];
    /**
    Moments in time, kept sorted by ascending x. May be empty.
    */
    events: GraphEvent[];
    /**
    The curves, drawn in order (later curves paint on top).
    */
    curves: Curve[];
}

export const MODEL_VERSION = 1;

export const MIN_CURVES = 1;
export const MAX_CURVES = 12;
export const MIN_POINTS = 2;
export const MAX_POINTS = 40;
export const MIN_PHASES = 1;
export const MAX_PHASES = 12;
export const MIN_EVENTS = 0;
export const MAX_EVENTS = 12;

const MIN_COORD = 0;
const MAX_COORD = 100;

export { MAX_OPACITY, MIN_OPACITY } from '@repo/styles';
export const DEFAULT_OPACITY = 0.5;

/**
Colors assigned to newly added curves, cycled by curve index.
*/
export const PALETTE = [
    '#22c1d9', // cyan (shift-left)
    '#f24d8d', // pink (traditional)
    '#8a7de0', // violet (shift-right)
    '#e63946',
    '#f4a261',
    '#2a9d8f',
    '#457b9d',
    '#b56576',
    '#6d597a',
    '#99b898',
    '#1d3557',
    '#84a98c',
];

/**
Clamp an arbitrary number into the 0..100 coordinate space (NaN/Infinity -> 0).
*/
export function clampCoord(value: number): number {
    return Number.isFinite(value)
        ? Math.min(MAX_COORD, Math.max(MIN_COORD, Math.round(value)))
        : MIN_COORD;
}

/**
Clamp an arbitrary number into the valid fill-opacity range.
*/
export function clampOpacity(value: number): number {
    return clampOpacityShared(value, DEFAULT_OPACITY);
}
