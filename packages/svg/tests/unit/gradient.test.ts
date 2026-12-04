/**
 * Pins the gradient direction maths: CSS degrees in, an `objectBoundingBox` vector out.
 *
 * The renderer is otherwise DOM-heavy and covered by the apps' visual baselines, but this is pure
 * arithmetic — and the one thing about a gradient that a wrong sign silently flips.
 */
import { describe, expect, it } from 'vitest';

import { gradientVector } from '../../src/index';

describe('RISK-pkg-svg-06 gradientVector', () => {
    it('maps the four cardinal directions to edges of the box', () => {
        // 0 = to top, 90 = to right, 180 = to bottom, 270 = to left (the CSS convention).
        expect(gradientVector(0)).toEqual({ x1: 0.5, y1: 1, x2: 0.5, y2: 0 });
        expect(gradientVector(90)).toEqual({ x1: 0, y1: 0.5, x2: 1, y2: 0.5 });
        expect(gradientVector(180)).toEqual({ x1: 0.5, y1: 0, x2: 0.5, y2: 1 });
        expect(gradientVector(270)).toEqual({ x1: 1, y1: 0.5, x2: 0, y2: 0.5 });
    });

    it('reaches the corners on the diagonal, which is the historical look', () => {
        // 135° is top-left → bottom-right: exactly the vector every gradient had before angles.
        expect(gradientVector(135)).toEqual({ x1: 0, y1: 0, x2: 1, y2: 1 });
        // 315° is the other diagonal, running bottom-right → top-left.
        expect(gradientVector(315)).toEqual({ x1: 1, y1: 1, x2: 0, y2: 0 });
    });

    it('stays inside the box for an in-between angle', () => {
        const vector = gradientVector(45);
        for (const value of Object.values(vector)) {
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThanOrEqual(1);
        }
        // 45° climbs to the top-right corner.
        expect(vector.x1).toBe(0);
        expect(vector.y2).toBe(0);
    });
});
