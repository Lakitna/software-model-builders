/**
Curve operations: create, reorder, remove.

The `did*` helpers report whether the model actually changed, so the editor only pushes a history
snapshot and repaints when something happened.
*/

import type { Curve, CurvePoint, GraphModel } from './types';
import { DEFAULT_OPACITY, MAX_CURVES, MIN_CURVES, PALETTE } from './types';

// --- Curve operations --------------------------------------------------------

/**
Keep the invariant that a curve's points are sorted by ascending x.
*/
export function sortPoints(points: CurvePoint[]): void {
    points.sort((a, b) => a.x - b.x);
}

/**
Linear y between the points bracketing `x` (points must be sorted by x).
*/
export function interpolateY(points: CurvePoint[], x: number): number {
    if (points.length === 0) {
        return 0;
    }
    let [left] = points;
    if (x <= left.x) {
        return left.y;
    }
    for (const right of points) {
        if (x <= right.x) {
            const span = right.x - left.x;
            return span === 0
                ? left.y
                : Math.round(left.y + (right.y - left.y) * ((x - left.x) / span));
        }

        left = right;
    }
    // `x` is past the last point, so the last point's y is the answer.
    return left.y;
}

/**
The curve at `index`, or undefined when `index` is out of range. Returning the undefined makes the
callers' guards necessary rather than redundant, and keeps them safe against a bad index.
*/
export function curveAt(model: GraphModel, index: number): Curve | undefined {
    return index >= 0 && index < model.curves.length ? model.curves[index] : undefined;
}

/**
A curve for position `index`, cycling the palette so it differs from its neighbors.
*/
export function newCurve(model: GraphModel, index: number): Curve {
    const previousCurve = index > 0 ? model.curves.at(index - 1) : undefined;
    const nextCurve = index >= 0 ? model.curves.at(index) : undefined;
    const previous = previousCurve === undefined ? undefined : previousCurve.color;
    const next = nextCurve === undefined ? undefined : nextCurve.color;
    let color = PALETTE[index % PALETTE.length];
    for (let offset = 0; offset < PALETTE.length; offset++) {
        const candidate = PALETTE[(index + offset) % PALETTE.length];
        if (candidate !== previous && candidate !== next) {
            color = candidate;
            break;
        }
    }
    return {
        label: `Curve ${String(index + 1)}`,
        color,
        notes: '',
        smooth: true,
        opacity: DEFAULT_OPACITY,
        points: [
            { x: 0, y: 0 },
            { x: 25, y: 35 },
            { x: 50, y: 70 },
            { x: 75, y: 35 },
            { x: 100, y: 0 },
        ],
    };
}

export function canAddCurve(model: GraphModel): boolean {
    return model.curves.length < MAX_CURVES;
}

export function canRemoveCurve(model: GraphModel): boolean {
    return model.curves.length > MIN_CURVES;
}

/**
Append a new curve at the top of the stack.
*/
export function didAddCurve(model: GraphModel): boolean {
    if (!canAddCurve(model)) {
        return false;
    }
    model.curves.push(newCurve(model, model.curves.length));
    return true;
}

export function didRemoveCurve(model: GraphModel, index: number): boolean {
    if (!canRemoveCurve(model) || index < 0 || index >= model.curves.length) {
        return false;
    }
    model.curves.splice(index, 1);
    return true;
}

/**
Move the curve at `from` to index `to` (changes paint order).
*/
export function didReorderCurve(model: GraphModel, from: number, to: number): boolean {
    if (from < 0 || from >= model.curves.length) {
        return false;
    }
    const target = Math.max(0, Math.min(model.curves.length - 1, to));
    if (target === from) {
        return false;
    }
    const [curve] = model.curves.splice(from, 1);
    model.curves.splice(target, 0, curve);
    return true;
}

export function didMoveCurve(model: GraphModel, index: number, offset: -1 | 1): boolean {
    return didReorderCurve(model, index, index + offset);
}
