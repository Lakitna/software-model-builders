/**
Shapes: the "apply shape…" profiles, sampled into `widths[]`.

A shape is pure data — `shapeProfile` samples the silhouette at a normalised position, and
`applyShape` writes those samples across the model. Sides stay straight segments, so a new shape is one
entry in `SHAPES` plus one case in `shapeProfile`.
*/

import type { PyramidModel } from './types';
import { clampWidth } from './types';

export const SHAPES = [
    'pyramid',
    'inverted-pyramid',
    'honeycomb',
    'rectangle',
    'trophy',
    'eiffel-tower',
    'inverted-eiffel-tower',
    'hourglass',
] as const;
export type ShapeName = (typeof SHAPES)[number];

export const SHAPE_LABELS: Record<ShapeName, string> = {
    pyramid: 'Pyramid',
    'inverted-pyramid': 'Inverted pyramid',
    honeycomb: 'Honeycomb',
    rectangle: 'Rectangle',
    trophy: 'Trophy',
    'eiffel-tower': 'Eiffel tower',
    'inverted-eiffel-tower': 'Inverted Eiffel tower',
    hourglass: 'Hourglass',
};

/**
Normalized width (0..1) of a shape at vertical position t (0 = top edge, 1 = bottom edge).
*/
function shapeProfile(shape: ShapeName, t: number): number {
    switch (shape) {
        case 'pyramid': {
            return t;
        }
        case 'inverted-pyramid': {
            return 1 - t;
        }
        case 'rectangle': {
            return 1;
        }
        case 'honeycomb': {
            // Wide middle, tapered top and bottom (hexagon silhouette).
            return 1 - Math.abs(t - 0.5) * 2;
        }
        case 'trophy': {
            // Honeycomb cup with a flared base.
            if (t < 0.8) {
                const u = t / 0.8;
                return 1 - Math.abs(u - 0.5) * 2;
            }
            return 0.4 + ((t - 0.8) / 0.2) * 0.35;
        }
        case 'eiffel-tower': {
            return t ** 2;
        }
        case 'inverted-eiffel-tower': {
            return 1 - (-(t ** 2) + 2 * t);
        }
        case 'hourglass': {
            return Math.abs(t - 0.5) * 2 * 0.8 + 0.2;
        }
        default: {
            throw new Error(`Unhandled shape: ${String(shape)}`);
        }
    }
}

/**
 * Set every edge width to the values of the given shape. The widths stay editable — the shape
 * is a one-time layout, not a lock.
 */
export function applyShape(model: PyramidModel, shape: ShapeName): void {
    const layerCount = model.layers.length;
    for (let edge = 0; edge <= layerCount; edge++) {
        model.widths[edge] = clampWidth(Math.round(shapeProfile(shape, edge / layerCount) * 100));
    }
}
