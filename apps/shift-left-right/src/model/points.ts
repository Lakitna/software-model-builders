/**
Point operations on a single curve: insert, remove and move.

Like the curve helpers these mutate in place and return whether anything changed.
*/

import { curveAt, interpolateY, sortPoints } from './curves';
import type { Curve, CurvePoint, GraphModel } from './types';
import { MAX_POINTS, MIN_POINTS, clampCoord } from './types';

// --- Point operations --------------------------------------------------------

export function canAddPoint(curve: Curve): boolean {
    return curve.points.length < MAX_POINTS;
}

export function canRemovePoint(curve: Curve): boolean {
    return curve.points.length > MIN_POINTS;
}

/**
 * Insert a point at x `atX`, then re-sort. `atY` places the point on a computed spot (e.g. the
 * spline midpoint an insert handle sits on); without it, y is interpolated linearly from the
 * neighbouring points.
 */
export function didInsertPoint(
    model: GraphModel,
    curveIndex: number,
    atX: number,
    atY?: number
): boolean {
    const curve = curveAt(model, curveIndex);
    if (curve === undefined || !canAddPoint(curve)) {
        return false;
    }
    const x = clampCoord(atX);
    const y = clampCoord(atY ?? interpolateY(curve.points, x));
    curve.points.push({ x, y });
    sortPoints(curve.points);
    return true;
}

export function didRemovePoint(model: GraphModel, curveIndex: number, pointIndex: number): boolean {
    const curve = curveAt(model, curveIndex);
    if (
        curve === undefined ||
        !canRemovePoint(curve) ||
        pointIndex < 0 ||
        pointIndex >= curve.points.length
    ) {
        return false;
    }
    curve.points.splice(pointIndex, 1);
    return true;
}

/**
 * Move a point (clamped to 0..100) and re-sort. The point object identity survives the re-sort,
 * so callers keep tracking the dragged point by reference.
 */
export function didSetPoint(
    model: GraphModel,
    curveIndex: number,
    point: CurvePoint,
    x: number,
    y: number
): boolean {
    const curve = curveAt(model, curveIndex);
    if (curve?.points.includes(point) !== true) {
        return false;
    }
    point.x = clampCoord(x);
    point.y = clampCoord(y);
    sortPoints(curve.points);
    return true;
}
