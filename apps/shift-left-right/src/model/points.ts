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
Where to insert: the x to insert at, and an optional y that places the point on a computed spot
(e.g. the spline midpoint an insert handle sits on).
*/
export interface InsertPointRequest {
    readonly x: number;
    readonly y?: number;
}

/**
 * Insert a point at `request.x`, then re-sort. Without `request.y`, y is interpolated linearly
 * from the neighbouring points.
 */
export function didInsertPoint(
    model: GraphModel,
    curveIndex: number,
    request: InsertPointRequest
): boolean {
    const curve = curveAt(model, curveIndex);
    if (curve === undefined || !canAddPoint(curve)) {
        return false;
    }
    const x = clampCoord(request.x);
    const y = clampCoord(request.y ?? interpolateY(curve.points, x));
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
Which point to move and where to: kept as one record so the target and its new coordinates cannot
be passed in the wrong order.
*/
export interface SetPointRequest {
    readonly point: CurvePoint;
    readonly x: number;
    readonly y: number;
}

/**
 * Move a point (clamped to 0..100) and re-sort. The point object identity survives the re-sort,
 * so callers keep tracking the dragged point by reference.
 */
export function didSetPoint(model: GraphModel, curveIndex: number, move: SetPointRequest): boolean {
    const { point, x, y } = move;
    const curve = curveAt(model, curveIndex);
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain; removed with the ESLint stack
    if (curve?.points.includes(point) !== true) {
        return false;
    }
    point.x = clampCoord(x);
    point.y = clampCoord(y);
    sortPoints(curve.points);
    return true;
}
