/**
What every shape on the sheet is painted with, and the `<defs>` those paints need.

The rule is shared (`@repo/styles`' `fillForShape`): hand-picked colour wins outright, then the
shape's own hatch or the style's hatch cycle, then its gradient or the style's cycle, then the
style's positional palette. So a region is "a shape" with the region ramp as its palette, and the
author's override is exactly what the picker stores.

Markers are the one place the rule is bent on purpose: their ground stays solid unless the author
picks a fill, because a hatched disc at 26 px reads as noise.
*/
import { fillForShape, gradientForShape, patternForShape, type ShapeFill } from '@repo/styles';
import { gradientVector, patternElement, svgElement } from '@repo/svg';

import { mindsetAt, type Marker, type MindsetsModel, type RegionSpec } from '../model';
import { regionColor, type MindsetsStyle } from '../styles';

/**
Id prefix for this builder's defs. Every paint string must use the same one.
*/
const PREFIX = 'tam';

/**
Markers get their own index space so their defs cannot collide with a region's.
*/
const MARKER_INDEX_BASE = 1000;

export const HATCH_ID = `${PREFIX}-hatch`;

const paletteOf = (style: MindsetsStyle, isDark: boolean) =>
    style.canvas[isDark ? 'dark' : 'light'];

const rampOf = (style: MindsetsStyle, isDark: boolean): readonly string[] =>
    isDark ? style.regions.dark : style.regions.light;

/**
The fill a region paints: the author's override, or the style's ramp at the region's index.
*/
function regionShape(
    model: MindsetsModel,
    style: MindsetsStyle,
    region: RegionSpec,
    index: number,
    isDark: boolean
): ShapeFill {
    return model.fills?.[region.id] ?? { color: regionColor(style, index, isDark) };
}

/**
Which region a marker sits in — its centre decides, through the same hit test the editor uses, so
the ring can never disagree with the pointer.
*/
function markerRegionId(model: MindsetsModel, marker: Marker): string | undefined {
    return mindsetAt(model.regions, marker.at)?.id;
}

/**
The colour a marker falls back to: the region it sits in, as the author has painted that region.
*/
function defaultMarkerColor(
    model: MindsetsModel,
    style: MindsetsStyle,
    marker: Marker,
    isDark: boolean
): string {
    const index = model.regions.findIndex((region) => region.id === markerRegionId(model, marker));
    const region = index === -1 ? undefined : model.regions[index];
    if (index === -1 || region === undefined) {
        return paletteOf(style, isDark).markerInk;
    }
    const override = model.fills?.[region.id];
    return override?.color ?? regionColor(style, index, isDark);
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

export function markerPaint(
    model: MindsetsModel,
    style: MindsetsStyle,
    marker: Marker,
    markerIndex: number,
    isDark: boolean
): string {
    const ground = defaultMarkerColor(model, style, marker, isDark);
    return fillForShape({
        // Solid cycle: a marker is a small disc, so the style's hatch is not applied to it.
        fills: { ...style.fills, mode: 'solid' },
        shape: marker.fill ?? { color: ground },
        index: MARKER_INDEX_BASE + markerIndex,
        ink: paletteOf(style, isDark).ink,
        palette: [ground],
        prefix: PREFIX,
    });
}

/**
The ring a marker wears: the region's colour, or the ink when it sits in an avoid zone.
*/
export function markerRing(
    model: MindsetsModel,
    style: MindsetsStyle,
    marker: Marker,
    isDark: boolean
): string {
    const index = model.regions.findIndex((region) => region.id === markerRegionId(model, marker));
    return index === -1 ? paletteOf(style, isDark).markerInk : regionColor(style, index, isDark);
}

function appendGradient(
    defs: SVGDefsElement,
    id: string,
    stops: readonly string[],
    angle: number
): void {
    const vector = gradientVector(angle);
    const gradient = svgElement('linearGradient', {
        id,
        x1: vector.x1,
        y1: vector.y1,
        x2: vector.x2,
        y2: vector.y2,
    });
    const last = Math.max(1, stops.length - 1);
    for (const [index, stop] of stops.entries()) {
        gradient.append(
            svgElement('stop', {
                offset: `${String((index / last) * 100)}%`,
                'stop-color': stop,
            })
        );
    }
    defs.append(gradient);
}

/**
Emit the pattern or gradient a shape needs, under the id its paint string already references.
*/
function appendShapeDefs(
    defs: SVGDefsElement,
    style: MindsetsStyle,
    shape: ShapeFill,
    index: number,
    isDark: boolean
): void {
    const { ink } = paletteOf(style, isDark);
    const pattern = patternForShape(style.fills, shape, index, ink);
    if (pattern !== undefined && pattern.name !== 'none') {
        defs.append(
            patternElement(
                `${PREFIX}-pat-${String(index)}`,
                pattern.name,
                pattern.color,
                style.fills,
                pattern.scale
            )
        );
        // One paint, one def: a shape either hatches or ramps, never both.
        return;
    }
    const gradient = gradientForShape(style.fills, shape, index);
    if (gradient !== undefined) {
        appendGradient(defs, `${PREFIX}-grad-${String(index)}`, gradient.stops, gradient.angle);
    }
}

/**
Every def the sheet needs: one per region, one per marker that carries a fill of its own, and the
avoid hatch.
*/
export function appendPaintDefs(
    defs: SVGDefsElement,
    model: MindsetsModel,
    style: MindsetsStyle,
    isDark: boolean
): void {
    for (const [index, region] of model.regions.entries()) {
        appendShapeDefs(
            defs,
            style,
            regionShape(model, style, region, index, isDark),
            index,
            isDark
        );
    }
    for (const [index, marker] of model.markers.entries()) {
        if (marker.fill !== undefined) {
            appendShapeDefs(defs, style, marker.fill, MARKER_INDEX_BASE + index, isDark);
        }
    }
    defs.append(
        patternElement(HATCH_ID, 'cross', paletteOf(style, isDark).avoid, {
            ...style.fills,
            // The avoid hatch is a hint, not a fill: wider tiles, a hairline stroke and low opacity
            // keep the region colours readable underneath it.
            patternSpacing: 14,
            patternStroke: 1,
            patternOpacity: Math.min(style.fills.patternOpacity, 0.4),
        })
    );
}
