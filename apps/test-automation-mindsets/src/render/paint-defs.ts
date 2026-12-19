/**
The `<defs>` the sheet's paints need: one per region, one per gradient marker, and the avoid hatch.
Each def sits under the id its paint string in `./paint` already references.
*/
import { gradientForShape, patternForShape, type ShapeFill } from '@repo/styles';
import { gradientVector, patternElement, svgElement } from '@repo/svg';

import type { MindsetsModel } from '../model';
import type { MindsetsStyle } from '../styles';
import {
    HATCH_ID,
    MARKER_INDEX_BASE,
    PREFIX,
    markerGradient,
    paletteOf,
    regionShape,
} from './paint';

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
        const gradient = markerGradient(style, marker);
        if (gradient !== undefined) {
            appendGradient(
                defs,
                `${PREFIX}-grad-${String(MARKER_INDEX_BASE + index)}`,
                gradient.stops,
                gradient.angle
            );
        }
    }
    defs.append(
        patternElement(HATCH_ID, 'cross', paletteOf(style, isDark).avoid, {
            mode: style.fills.mode,
            patterns: style.fills.patterns,
            gradients: style.fills.gradients,
            // The avoid hatch is a hint, not a fill: wider tiles, a hairline stroke and low opacity
            // keep the region colours readable underneath it.
            patternSpacing: 14,
            patternStroke: 1,
            patternOpacity: Math.min(style.fills.patternOpacity, 0.4),
        })
    );
}
