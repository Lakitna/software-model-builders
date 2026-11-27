/**
 * The two pieces of sheet chrome every renderer draws the same way: the deterministic glitter under
 * all content, and the wall-art border around the sheet.
 *
 * What differs between builders is only *where* the drawing area is and *what colour* the frame is
 * stroked in, so both arrive as options. The rest — the seeded placement, the order of draws, the
 * two frame widths — is one implementation.
 */

import type { FrameMode, StyleSparkles } from '@repo/styles';

import { hashNumbers } from './hash';
import { mulberry32 } from './noise';
import { sparkleStar, svgElement } from './svg';

/**
The rectangle a piece of chrome is drawn inside, in sheet units.
*/
export interface SheetBounds {
    readonly width: number;
    readonly height: number;
}

export interface SparkleOptions {
    /**
    The area to scatter over. Builders differ: the pyramid uses its content box (excluding the
    export caption band), the graph its full sheet.
    */
    readonly bounds: SheetBounds;
    /**
    Margin kept clear of the edge, in px.
    */
    readonly inset: number;
    /**
    The style's jitter salt. Part of the drawing's seed, so it must not be reordered or replaced.
    */
    readonly salt: number;
    readonly sparkles: StyleSparkles | undefined;
}

/**
Glitter under everything, deterministic per style and drawing area.
*/
export function appendSparkles(svg: SVGElement, options: SparkleOptions): void {
    const { sparkles, bounds, inset, salt } = options;
    if (sparkles === undefined) {
        return;
    }
    const { count, colors, opacity, minSize, maxSize } = sparkles;
    // The seed is the drawing: salt+991, then the count and the area, in this order.
    const rand = mulberry32(hashNumbers([salt + 991, count, bounds.width, bounds.height]));
    for (let index = 0; index < count; index++) {
        const x = inset + rand() * Math.max(1, bounds.width - 2 * inset);
        const y = inset + rand() * Math.max(1, bounds.height - 2 * inset);
        const size = minSize + rand() * (maxSize - minSize);
        const color = colors[Math.floor(rand() * colors.length)];
        svg.append(
            svgElement('path', {
                d: sparkleStar(x, y, size),
                fill: color,
                opacity,
                'pointer-events': 'none',
            })
        );
    }
}

export interface FrameOptions {
    readonly bounds: SheetBounds;
    readonly frame: FrameMode;
    /**
    Stroke colour. Deliberately the caller's choice: the graph uses its axis colour, because a style
    whose ink is a "seam" black still needs its border visible on a dark ground.
    */
    readonly stroke: string;
    /**
    Coordinate rounding, for builders that round their output. Omitted leaves the values exact.
    */
    round?: (value: number) => number;
}

/**
Wall-art border around the sheet: one rule for `single`, two for `double`.
*/
export function appendFrame(svg: SVGElement, options: FrameOptions): void {
    const { bounds, frame, stroke, round = identity } = options;
    if (frame === 'none') {
        return;
    }
    svg.append(
        svgElement('rect', {
            x: 4,
            y: 4,
            width: round(bounds.width - 8),
            height: round(bounds.height - 8),
            fill: 'none',
            stroke,
            'stroke-width': 1.5,
        })
    );
    if (frame !== 'double') {
        return;
    }
    svg.append(
        svgElement('rect', {
            x: 8,
            y: 8,
            width: round(bounds.width - 16),
            height: round(bounds.height - 16),
            fill: 'none',
            stroke,
            'stroke-width': 0.75,
        })
    );
}

function identity(value: number): number {
    return value;
}
