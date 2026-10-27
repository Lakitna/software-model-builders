/**
Curve geometry: the top edge, the filled area beneath it, and the hand-drawn jitter.

Points are sorted by x, densified through the curve's own segments, then jittered with noise seeded
from the model — the same seed always draws the same wobble.
*/

import { type Pt, round2 as round, smoothNoise } from '@repo/svg';
import { hashNumbers } from '../hash';
import type { Curve, CurvePoint } from '../model';
import type { StyleJitter } from '../styles/types';
import type { GraphGeom } from './types';

function sortedPoints(curve: Curve): CurvePoint[] {
    return curve.points.toSorted((a, b) => a.x - b.x);
}

/**
The top-line commands (after the initial M) for points already in pixel space.
*/
function topLineCommands(pts: Pt[], isSmooth: boolean): string {
    if (pts.length < 2) {
        return '';
    }
    if (!isSmooth) {
        let d = '';
        for (let index = 1; index < pts.length; index++) {
            d += `L${String(round(pts[index].x))},${String(round(pts[index].y))}`;
        }
        return d;
    }
    // Catmull-Rom converted to cubic beziers, endpoints clamped.
    let d = '';
    for (let index = 0; index < pts.length - 1; index++) {
        const p0 = pts[Math.max(index - 1, 0)];
        const p1 = pts[index];
        const p2 = pts[index + 1];
        const p3 = pts[Math.min(index + 2, pts.length - 1)];
        const c1x = p1.x + (p2.x - p0.x) / 6;
        const c1y = p1.y + (p2.y - p0.y) / 6;
        const c2x = p2.x - (p3.x - p1.x) / 6;
        const c2y = p2.y - (p3.y - p1.y) / 6;
        d += `C${String(round(c1x))},${String(round(c1y))} ${String(round(c2x))},${String(round(c2y))} ${String(round(p2.x))},${String(round(p2.y))}`;
    }
    return d;
}

/**
The four control points of one cubic Bézier segment.
*/
interface CubicSegment {
    readonly a: Pt;
    readonly c1: Pt;
    readonly c2: Pt;
    readonly b: Pt;
}

function cubicAt(segment: CubicSegment, t: number): Pt {
    const { a, c1, c2, b } = segment;
    const mt = 1 - t;
    return {
        x: mt * mt * mt * a.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * b.x,
        y: mt * mt * mt * a.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * b.y,
    };
}

/**
 * Densify the top edge into points roughly `segmentLength` px apart so the jitter has
 * control points to wobble between. Smooth curves are re-sampled along their actual
 * Catmull-Rom beziers (the same control points `topLineCommands` draws), straight ones
 * along their chords.
 */
function denseTopPoints(pts: Pt[], isSmooth: boolean, segmentLength: number): Pt[] {
    if (pts.length < 2) {
        return pts;
    }
    const out: Pt[] = [pts[0]];
    for (let index = 0; index < pts.length - 1; index++) {
        const p0 = pts[Math.max(index - 1, 0)];
        const p1 = pts[index];
        const p2 = pts[index + 1];
        const p3 = pts[Math.min(index + 2, pts.length - 1)];
        const length = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const steps = Math.max(2, Math.round(length / segmentLength));
        if (!isSmooth) {
            for (let k = 1; k <= steps; k++) {
                const t = k / steps;
                out.push({ x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t });
            }
            continue;
        }
        const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
        const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
        for (let k = 1; k <= steps; k++) {
            out.push(cubicAt({ a: p1, c1, c2, b: p2 }, k / steps));
        }
    }
    return out;
}

/**
 * Offset each point perpendicular to the local edge direction by one smooth noise function
 * over the edge's arc length — a single continuous wobble per curve, like a hand stroke,
 * instead of per-point sawtooth.
 */
function jitterPoints(pts: Pt[], jitter: StyleJitter, saltExtra: number): Pt[] {
    const last = pts.at(-1);
    if (last === undefined || pts.length < 2) {
        return pts;
    }
    const cum: number[] = [0];
    for (let index = 1; index < pts.length; index++) {
        cum.push(
            cum[index - 1] +
                Math.hypot(pts[index].x - pts[index - 1].x, pts[index].y - pts[index - 1].y)
        );
    }
    const lastCum = cum.at(-1);
    // Treat a missing or zero-length total (every point at the same spot) as 1 so the ratio below
    // never divides by zero.
    const total = lastCum === undefined || lastCum === 0 ? 1 : lastCum;
    const [first] = pts;
    const seed = hashNumbers([
        jitter.salt,
        saltExtra,
        Math.round(first.x * 2),
        Math.round(last.x * 2),
        Math.round(first.y * 2),
    ]);
    const noise = smoothNoise(seed);
    return pts.map((p, index) => {
        const previous = pts[Math.max(index - 1, 0)];
        const next = pts[Math.min(index + 1, pts.length - 1)];
        const dx = next.x - previous.x;
        const dy = next.y - previous.y;
        const span = Math.hypot(dx, dy) || 1;
        const off = jitter.amplitude * noise(cum[index] / total);
        return { x: p.x + (-dy / span) * off, y: p.y + (dx / span) * off };
    });
}

/**
 * The curve's top edge as `M`-less commands plus its endpoints. With jitter the edge is
 * densified and wobbled ONCE and shared by the line and the area path, so a filled curve
 * can never leak past its own stroked outline.
 */
function curveTopEdge(
    curve: Curve,
    geom: GraphGeom
): { start: Pt; end: Pt; commands: string } | undefined {
    const { style } = geom;
    const pts = sortedPoints(curve).map((p) => geom.toPx(p.x, p.y));
    const last = pts.at(-1);
    if (last === undefined) {
        return undefined;
    }
    if (style.jitter.amplitude <= 0) {
        return {
            start: pts[0],
            end: last,
            commands: topLineCommands(pts, curve.smooth),
        };
    }
    const dense = denseTopPoints(pts, curve.smooth, style.jitter.segmentLength);
    const wob = jitterPoints(dense, style.jitter, pts.length);
    const wobLast = wob.at(-1);
    if (wobLast === undefined) {
        return undefined;
    }
    return {
        start: wob[0],
        end: wobLast,
        commands: wob
            .slice(1)
            .map((p) => `L${String(round(p.x))},${String(round(p.y))}`)
            .join(''),
    };
}

/**
 * B(0.5) of the cubic bezier with control points `c1`/`c2` between `p1` and `p2` — the same control
 * points `topLineCommands` draws, so the midpoint lands on the visible line.
 */
const atMid = (p1: number, c1: number, c2: number, p2: number): number =>
    (p1 + 3 * c1 + 3 * c2 + p2) / 8;

/**
 * The point halfway along the drawn curve between control points `index` and `index+1`, in
 * model coordinates. For smooth curves this evaluates the segment's cubic bezier at t=0.5 — the
 * chord midpoint would float off the visible line wherever the spline bulges.
 */
export function segmentMidpoint(curve: Curve, index: number): CurvePoint {
    const pts = sortedPoints(curve);
    const a = pts[index];
    const b = pts[index + 1];
    if (!curve.smooth) {
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    const p0 = pts[Math.max(index - 1, 0)];
    const p3 = pts[Math.min(index + 2, pts.length - 1)];
    return {
        x: atMid(a.x, a.x + (b.x - p0.x) / 6, b.x - (p3.x - a.x) / 6, b.x),
        y: atMid(a.y, a.y + (b.y - p0.y) / 6, b.y - (p3.y - a.y) / 6, b.y),
    };
}

/**
Open path along the curve's top edge (jittered when the style asks for it).
*/
export function curveLinePath(curve: Curve, geom: GraphGeom): string {
    const edge = curveTopEdge(curve, geom);
    return edge === undefined
        ? ''
        : `M${String(round(edge.start.x))},${String(round(edge.start.y))}${edge.commands}`;
}

/**
Closed path: the top edge filled down to the baseline.
*/
export function curveAreaPath(curve: Curve, geom: GraphGeom): string {
    const edge = curveTopEdge(curve, geom);
    return edge === undefined
        ? ''
        : `M${String(round(edge.start.x))},${String(round(geom.baselineY))} L${String(round(edge.start.x))},${String(round(edge.start.y))}${
              edge.commands
          } L${String(round(edge.end.x))},${String(round(geom.baselineY))} Z`;
}

export function pointPx(point: CurvePoint, geom: GraphGeom): Pt {
    return geom.toPx(point.x, point.y);
}

export function peakPoint(curve: Curve): CurvePoint | undefined {
    let best: CurvePoint | undefined;
    for (const point of curve.points) {
        if (best === undefined || point.y > best.y) {
            best = point;
        }
    }
    return best;
}
