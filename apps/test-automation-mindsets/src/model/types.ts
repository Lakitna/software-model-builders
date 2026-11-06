/**
The model: everything the author owns, and everything a share link carries.

Two things live here and nothing else: the *mindset parameters* (which regions exist, what shape
each one has) and the author's own work on top of them (title, description, colour overrides and the
markers). The axes are not here — they are the same for every model (`./geometry`), and the style
paints whatever the model does not override.

Coordinates are model units: `x` is test scope in percent (`0`–`100`), `y` is organisation scope in
people (`1`–`1000`, logarithmic). Every polygon and every marker is expressed that way, so the
renderer maps once and nothing downstream needs to know about pixels.
*/
import type { PatternName, ShapeFill } from '@repo/styles';

/**
Region ids are data, not a union: a model may carry more mindsets than the two presets ship.
*/
type RegionId = string;

/**
A point in model units.
*/
export interface ModelPoint {
    x: number;
    y: number;
}

/**
One mindset: what it is called, how it is decorated and the closed polygon it occupies.
*/
export interface RegionSpec {
    readonly id: RegionId;
    /**
    The mindset's name. Editable in place, like the title.
    */
    label: string;
    /**
    Key into `render/icons`; an unknown name draws a plain dot rather than throwing.
    */
    readonly icon: string;
    /**
    Where the label sits, in model units.
    */
    readonly anchor: ModelPoint;
    /**
    Closed polygon; the last point is joined back to the first.
    */
    readonly boundary: readonly ModelPoint[];
}

/**
An area the model warns against. Not a mindset: `mindsetAt` answers `undefined` inside one.
*/
export interface AvoidSpec {
    readonly id: string;
    /**
    Where its `Avoid` label sits, in model units.
    */
    readonly anchor: ModelPoint;
    readonly boundary: readonly ModelPoint[];
}

/**
A test suite the author has placed on the plane.
*/
export interface Marker {
    /**
    Stable across edits: the editor's selection and history key.
    */
    id: string;
    /**
    What the author typed. The renderer decides how many lines that becomes.
    */
    text: string;
    /**
    The label's centre, in model units.
    */
    at: ModelPoint;
    /**
    The end of the leader arrow, or `undefined` for no leader.
    */
    target: ModelPoint | undefined;
    /**
    Body fill. Absent means the colour of the region the marker sits in.
    */
    fill?: ShapeFill;
    /**
    Leader stroke colour. Absent means the style's ink.
    */
    arrow?: string;
}

/**
What the sheet shows beyond the model itself. Stored in the payload, because a shared link should
reproduce the view the author was looking at — a reader is rarely in the room to be told otherwise.
*/
export interface ModelView {
    /**
    Draw the avoid zones and their hatch.
    */
    avoidZones: boolean;
    /**
    Draw the region names and icons.
    */
    regionLabels: boolean;
}

/**
What a fresh model shows: the mindsets on their own, with no avoid hatch over them.
*/
export const DEFAULT_VIEW: ModelView = { avoidZones: false, regionLabels: true };

export interface MindsetsModel {
    version: 1;
    /**
    Optional heading drawn above the chart.
    */
    title?: string;
    /**
    Optional free text drawn below the chart; newlines are explicit breaks.
    */
    descriptor?: string;
    /**
    The mindset parameters — the only thing the presets differ by.
    */
    regions: RegionSpec[];
    avoid: AvoidSpec[];
    /**
    Per-region fill overrides, keyed by region id. Absent means the style's ramp.
    */
    fills?: Record<RegionId, ShapeFill>;
    /**
    View toggles. Absent means `DEFAULT_VIEW`, so an older link keeps parsing.
    */
    view?: ModelView;
    markers: Marker[];
}

export const MODEL_VERSION = 1;

/**
A polygon needs three points to enclose anything.
*/
export const MIN_POLYGON_POINTS = 3;

/**
Markers are the only thing the author adds one at a time; the cap keeps a link short and the
editor's hit-testing sane.
*/
export const MAX_MARKERS = 40;

/**
Fill patterns a stored override may name. Kept as a list so a tampered payload cannot introduce a
pattern the renderer does not know.
*/
export const STORED_PATTERNS: readonly PatternName[] = [
    'none',
    'diag45',
    'diag-45',
    'cross',
    'dots',
    'horizontal',
];
