/**
Geometry: layer heights, edge positions, the hand-drawn sketch of one side, and the polygon

paths those produce. Nothing here paints.
*/

import { type Pt, hashNumbers, round2, smoothNoise } from '@repo/svg';
import type { PyramidModel } from '../model';
import { classicStyle } from '../styles/classic';
import type { PyramidStyle } from '../styles/types';
import type { EdgeGeometry } from './types';

export function layerHeightFor(model: PyramidModel, style: PyramidStyle = classicStyle): number {
    const { layout } = style;
    return Math.min(
        layout.maxLayerHeight,
        Math.max(layout.minLayerHeight, Math.round(layout.heightAnchor / model.layers.length))
    );
}

/**
Pixels per width unit for the current model — shrinks the pyramid for few layers.
*/
export function unitFor(model: PyramidModel, style: PyramidStyle = classicStyle): number {
    const { layout } = style;
    const target = (model.layers.length * layerHeightFor(model, style) * layout.targetAspect) / 100;
    return Math.min(layout.baseUnit, target);
}

/**
 * Geometry of horizontal edge `edgeIndex` (0 = top edge, layers.length = bottom edge).
 * `bandsTop` defaults to the full title reservation (what the editing canvas always uses);
 * compact exports pass their content-aware top offset so paths and sheet agree.
 */
export function edgeGeometry(
    model: PyramidModel,
    edgeIndex: number,
    style: PyramidStyle = classicStyle,
    bandsTop: number = style.layout.padding + style.layout.titleSpace
): EdgeGeometry {
    const { layout } = style;
    const unit = unitFor(model, style);
    const layerHeight = layerHeightFor(model, style);
    const maxUnitWidth = Math.max(1, ...model.widths);
    const centerX = (maxUnitWidth * unit) / 2 + layout.padding;
    const half = ((model.widths[edgeIndex] ?? 0) * unit) / 2;
    return {
        y: bandsTop + edgeIndex * layerHeight,
        leftX: centerX - half,
        rightX: centerX + half,
        centerX,
    };
}

/**
Straight SVG polygon "points" string for the layer — used by editing overlays.
*/
export function layerPolygonPoints(
    model: PyramidModel,
    layerIndex: number,
    style: PyramidStyle = classicStyle
): string {
    const top = edgeGeometry(model, layerIndex, style);
    const bottom = edgeGeometry(model, layerIndex + 1, style);
    return `${String(top.leftX)},${String(top.y)} ${String(top.rightX)},${String(top.y)} ${String(bottom.rightX)},${String(bottom.y)} ${String(bottom.leftX)},${String(bottom.y)}`;
}

// --- Hand-drawn jitter -------------------------------------------------------
// Seeded by `hashNumbers` from `@repo/svg`: one FNV-1a stream shared with the graph builder, salted
// per style so each visual language wobbles differently but deterministically.

interface SideFrame {
    pts: Pt[];
    arc: number[];
    total: number;
    nx: number;
    ny: number;
    offsetAt: (s: number) => number;
    corner: (index: number) => Pt;
}

interface SketchGeometry {
    /**
    Horizontal edge i, sampled left→right; shared exactly by the two adjacent layers.
    */
    edges: Pt[][];
    /**
    Left/right side of layer i, sampled top→bottom; corners shared with neighbors.
    */
    left: Pt[][];
    right: Pt[][];
}

/**
 * All jittered outline points for the model, computed in one pass. The property that keeps
 * a hand-drawn silhouette continuous: each side of the pyramid is ONE wobble function over
 * the side's arc length, and the corner points it yields are shared exactly by the two
 * layers touching that corner and by the horizontal edge ending there. When every layer
 * wobbled its own sides independently, large amplitudes tore the silhouette apart into
 * background wedges that read as a "double line". The wobble tapers to zero at the extreme
 * apex/base corners so the overall outline stays anchored; horizontal edges keep exact
 * (jittered) endpoints via a sine envelope.
 */
function sketchGeometry(
    model: PyramidModel,
    style: PyramidStyle,
    bandsTop?: number
): SketchGeometry {
    const count = model.layers.length;
    const rawEdges: EdgeGeometry[] = [];
    for (let index = 0; index <= count; index++) {
        rawEdges.push(edgeGeometry(model, index, style, bandsTop));
    }

    const { amplitude, segmentLength, salt } = style.jitter;
    const cornersL = rawEdges.map((edge) => ({ x: edge.leftX, y: edge.y }));
    const cornersR = rawEdges.map((edge) => ({ x: edge.rightX, y: edge.y }));
    if (amplitude <= 0) {
        return {
            edges: cornersL.map((c, index) => [c, cornersR[index]]),
            left: cornersL.slice(0, count).map((c, index) => [c, cornersL[index + 1]]),
            right: cornersR.slice(0, count).map((c, index) => [c, cornersR[index + 1]]),
        };
    }

    const sideFrame = (side: 'left' | 'right'): SideFrame => {
        const pts = side === 'left' ? cornersL : cornersR;
        const dx = pts[count].x - pts[0].x;
        const dy = pts[count].y - pts[0].y;
        const span = Math.hypot(dx, dy) || 1;
        const nx = -dy / span;
        const ny = dx / span;
        const arc: number[] = [0];
        for (let index = 1; index <= count; index++) {
            arc.push(
                arc[index - 1] +
                    Math.hypot(pts[index].x - pts[index - 1].x, pts[index].y - pts[index - 1].y)
            );
        }
        const total = arc[count] || 1;
        const noise = smoothNoise(
            hashNumbers([
                salt,
                side === 'left' ? 31 : 47,
                count,
                Math.round(pts[0].x * 2),
                Math.round(pts[count].x * 2),
            ])
        );
        const ramp = (2 * segmentLength) / total;
        const offsetAt = (s: number): number =>
            amplitude * noise(s) * Math.min(1, s / ramp, (1 - s) / ramp);
        return {
            pts,
            arc,
            total,
            nx,
            ny,
            offsetAt,
            corner: (index) => {
                const off = offsetAt(arc[index] / total);
                return { x: pts[index].x + nx * off, y: pts[index].y + ny * off };
            },
        };
    };

    const leftFrame = sideFrame('left');
    const rightFrame = sideFrame('right');

    const sideSegments = (frame: SideFrame): Pt[][] => {
        const segments: Pt[][] = [];
        for (let index = 0; index < count; index++) {
            const a = frame.pts[index];
            const b = frame.pts[index + 1];
            const length = Math.hypot(b.x - a.x, b.y - a.y);
            const steps = Math.max(1, Math.round(length / segmentLength));
            const pts: Pt[] = [];
            for (let k = 0; k <= steps; k++) {
                const t = k / steps;
                const s =
                    (frame.arc[index] + (frame.arc[index + 1] - frame.arc[index]) * t) /
                    frame.total;
                const off = frame.offsetAt(s);
                pts.push({
                    x: a.x + (b.x - a.x) * t + frame.nx * off,
                    y: a.y + (b.y - a.y) * t + frame.ny * off,
                });
            }
            segments.push(pts);
        }
        return segments;
    };

    const edgeSamples: Pt[][] = [];
    for (let index = 0; index <= count; index++) {
        const cl = leftFrame.corner(index);
        const cr = rightFrame.corner(index);
        const length = Math.hypot(cr.x - cl.x, cr.y - cl.y);
        const steps = Math.max(1, Math.round(length / segmentLength));
        const noise = smoothNoise(hashNumbers([salt, 7, index, Math.round(rawEdges[index].y * 2)]));
        const pts: Pt[] = [];
        for (let k = 0; k <= steps; k++) {
            const t = k / steps;
            const off = amplitude * noise(t) * Math.sin(Math.PI * t);
            pts.push({
                x: cl.x + (cr.x - cl.x) * t,
                y: cl.y + (cr.y - cl.y) * t + off,
            });
        }
        edgeSamples.push(pts);
    }

    return { edges: edgeSamples, left: sideSegments(leftFrame), right: sideSegments(rightFrame) };
}

function layerPath(pts: Pt[]): string {
    return `M${pts.map((point) => `${String(round2(point.x))},${String(round2(point.y))}`).join('L')}Z`;
}

/**
All layer `d` strings for the model, computed with one shared sketch pass.
*/
export function layerShapePaths(
    model: PyramidModel,
    style: PyramidStyle,
    bandsTop?: number
): string[] {
    const sketch = sketchGeometry(model, style, bandsTop);
    return model.layers.map((_, index) =>
        layerPath([
            ...sketch.edges[index],
            ...sketch.right[index].slice(1),
            ...sketch.edges[index + 1].slice(1).toReversed(),
            ...sketch.left[index].slice(1).toReversed(),
        ])
    );
}

/**
SVG `d` for one layer's shape, with the style's jitter applied (straight when amplitude 0).
*/
export function layerShapePath(
    model: PyramidModel,
    layerIndex: number,
    style: PyramidStyle = classicStyle,
    bandsTop?: number
): string {
    return layerShapePaths(model, style, bandsTop)[layerIndex];
}
