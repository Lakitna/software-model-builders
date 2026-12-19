/**
What every shape on the sheet is painted with. The `<defs>` those paints reference are emitted by
`./paint-defs`.

The rule is shared (`@repo/styles`' `fillForShape`): hand-picked colour wins outright, then the
shape's own hatch or the style's hatch cycle, then its gradient or the style's cycle, then the
style's positional palette. So a region is "a shape" with the region ramp as its palette, and the
author's override is exactly what the picker stores.

Markers are the one place the rule is bent on purpose: a marker never takes the style's hatch cycle,
only a solid plate — the region's colour unless the author picks a fill — because a hatched disc at
26 px reads as noise.
*/
import {
    contrastRatio,
    fillForShape,
    gradientForShape,
    gradientReference,
    shapeOpacity,
    type ShapeFill,
} from '@repo/styles';

import { mindsetAt, type Marker, type MindsetsModel, type RegionSpec } from '../model';
import { regionColor, type MindsetsStyle } from '../styles';

/**
Id prefix for this builder's defs. Every paint string must use the same one.
*/
export const PREFIX = 'tam';

/**
Markers get their own index space so their defs cannot collide with a region's.
*/
export const MARKER_INDEX_BASE = 1000;

export const HATCH_ID = `${PREFIX}-hatch`;

export const paletteOf = (style: MindsetsStyle, isDark: boolean) =>
    style.canvas[isDark ? 'dark' : 'light'];

const rampOf = (style: MindsetsStyle, isDark: boolean): readonly string[] =>
    isDark ? style.regions.dark : style.regions.light;

/**
The fill a region paints: the author's override, or the style's ramp at the region's index.
*/
export function regionShape(
    model: MindsetsModel,
    style: MindsetsStyle,
    region: RegionSpec,
    index: number,
    isDark: boolean
): ShapeFill {
    const { fills } = model;
    const fill = fills === undefined ? undefined : fills[region.id];
    return fill ?? { color: regionColor(style, index, isDark) };
}

/**
Which region a marker sits in — its centre decides, through the same hit test the editor uses, so
the ring can never disagree with the pointer.
*/
function markerRegionId(model: MindsetsModel, marker: Marker): string | undefined {
    const region = mindsetAt(model.regions, marker.at);
    return region === undefined ? undefined : region.id;
}

export function regionPaint(
    model: MindsetsModel,
    style: MindsetsStyle,
    region: RegionSpec,
    index: number,
    isDark: boolean
): string {
    return fillForShape({
        fills: style.fills,
        shape: regionShape(model, style, region, index, isDark),
        index,
        ink: paletteOf(style, isDark).ink,
        palette: rampOf(style, isDark),
        prefix: PREFIX,
    });
}

/**
The alpha a region paints at: the picker's `opacity` on its stored fill, or fully opaque when it has
none. Kept beside `regionPaint` because it reads the same resolved shape, so the fill and its
`fill-opacity` can never disagree about which override they belong to.
*/
export function regionOpacity(
    model: MindsetsModel,
    style: MindsetsStyle,
    region: RegionSpec,
    index: number,
    isDark: boolean
): number {
    return shapeOpacity(regionShape(model, style, region, index, isDark), 1);
}

/**
Whether a marker paints a gradient. Pattern is never offered for a marker, so a legacy
`fillPattern` is ignored rather than suppressing the ramp; a hand-picked colour still wins.
*/
export function isGradientMarker(marker: Marker): boolean {
    const { fill } = marker;
    return (
        fill !== undefined &&
        fill.colorCustom !== true &&
        fill.gradientColors !== undefined &&
        fill.gradientColors.length >= 2
    );
}

/**
The alpha a marker's plate paints at: the picker's `opacity` on its stored fill, or fully opaque
when it has none. The stored value goes through the shared clamp, so a stored or foreign payload
cannot paint outside `0.05`–`1` and erase the body.
*/
export function markerOpacity(marker: Marker): number {
    return marker.fill === undefined ? 1 : shapeOpacity(marker.fill, 1);
}

const HEX = /^#?(?<hex>[0-9a-f]{6})$/iu;

const byteHex = (value: number): string => value.toString(16).padStart(2, '0');

const channels = (hex: string): { r: number; g: number; b: number } | undefined => {
    const match = HEX.exec(hex);
    if (match === null) {
        return undefined;
    }
    const [, hexValue] = match;
    const value = Number.parseInt(hexValue, 16);
    return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
};

/**
`top` at `alpha` over `base`, as one opaque `#rrggbb` — the plate is drawn over the sheet, so the
composite is the surface the text really sits on.
*/
export function blendHex(top: string, base: string, alpha: number): string {
    const amount = Number.isFinite(alpha) ? Math.min(1, Math.max(0, alpha)) : 1;
    const upper = channels(top);
    const lower = channels(base);
    if (upper === undefined || lower === undefined || amount >= 1) {
        return top;
    }
    const mix = (a: number, b: number): number => Math.round(a * amount + b * (1 - amount));
    return `#${byteHex(mix(upper.r, lower.r))}${byteHex(mix(upper.g, lower.g))}${byteHex(mix(upper.b, lower.b))}`;
}

/**
The plate's ground when the author has no fill of their own — and the colour the editor seeds the
picker with. One owner for the two, so dismissing the picker can never repaint a default marker.
*/
export function markerGroundColor(
    model: MindsetsModel,
    style: MindsetsStyle,
    marker: Marker,
    isDark: boolean
): string {
    const index = model.regions.findIndex((region) => region.id === markerRegionId(model, marker));
    return index === -1 ? paletteOf(style, isDark).markerInk : regionColor(style, index, isDark);
}

/**
The solid ground a marker's plate is painted with: its own colour, composited over the paper at its
alpha, or `fallback` when it has no fill of its own.
*/
function solidGroundOf(
    style: MindsetsStyle,
    marker: Marker,
    isDark: boolean,
    fallback: string
): string {
    const paper = paletteOf(style, isDark).markerGround;
    const color = marker.fill === undefined ? undefined : marker.fill.color;
    return blendHex(color ?? fallback, paper, markerOpacity(marker));
}

export interface MarkerColors {
    /**
    Solid plate colour (`#rrggbb`); for a gradient marker this is the shape's base colour and the
    plate itself is painted from `markerPaint`.
    */
    readonly ground: string;
    /**
    The surface the text sits on: the plate itself, or the inset paper pad over a gradient.
    */
    readonly textGround: string;
    readonly ink: string;
    /**
    The plate's border: the region's colour when it clears 3:1, else the style's ink.
    */
    readonly accent: string;
    readonly isGradient: boolean;
}

const pickInk = (candidates: readonly string[], ground: string): string => {
    for (const candidate of candidates) {
        if (contrastRatio(candidate, ground) >= 4.5) {
            return candidate;
        }
    }
    return contrastRatio('#000000', ground) >= contrastRatio('#ffffff', ground)
        ? '#000000'
        : '#ffffff';
};

/**
A marker's colours, chosen so its text stays legible whatever the author painted: a gradient gets
an inset paper pad, a default plate keeps the style's own pairing when it reaches 4.5:1 and otherwise
falls back to the better of black and white, and an author's colour takes black or white.
*/
export function markerColors(
    model: MindsetsModel,
    style: MindsetsStyle,
    marker: Marker,
    isDark: boolean
): MarkerColors {
    const palette = paletteOf(style, isDark);
    const isGradient = isGradientMarker(marker);
    const region = markerGroundColor(model, style, marker, isDark);
    const ground = solidGroundOf(style, marker, isDark, region);
    const textGround = isGradient ? palette.markerGround : ground;
    // An author's colour may be low contrast on purpose; a default plate never may. Defaults keep
    // the design's own pairing first and the black/white floor second, customs take the closer pair.
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain; removed with the ESLint stack
    const isCustomFill = marker.fill?.colorCustom === true;
    const ink = pickInk(
        isCustomFill
            ? ['#000000', '#ffffff']
            : [palette.markerText, palette.markerGround, '#000000', '#ffffff'],
        textGround
    );
    const accent = contrastRatio(region, textGround) >= 3 ? region : palette.markerInk;
    return { ground, textGround, ink, accent, isGradient };
}

/**
The gradient def a marker needs, or `undefined` when it is solid. Only the author's own stops are
used — the style's gradient cycle is the regions' business, not a marker's.
*/
export function markerGradient(
    style: MindsetsStyle,
    marker: Marker
): { stops: readonly string[]; angle: number } | undefined {
    if (!isGradientMarker(marker) || marker.fill === undefined) {
        return undefined;
    }
    const { fill } = marker;
    return gradientForShape(
        style.fills,
        {
            color: fill.color,
            colorCustom: fill.colorCustom,
            fillPattern: undefined,
            patternColor: fill.patternColor,
            patternScale: fill.patternScale,
            gradientColors: fill.gradientColors,
            gradientAngle: fill.gradientAngle,
            opacity: fill.opacity,
        },
        MARKER_INDEX_BASE
    );
}

/**
What a marker's plate is painted with: its solid ground, or the gradient def `appendPaintDefs`
emits under the same index space.
*/
export function markerPaint(
    model: MindsetsModel,
    style: MindsetsStyle,
    marker: Marker,
    markerIndex: number,
    isDark: boolean
): string {
    return isGradientMarker(marker)
        ? gradientReference(PREFIX, MARKER_INDEX_BASE + markerIndex)
        : solidGroundOf(style, marker, isDark, markerGroundColor(model, style, marker, isDark));
}
