/**
The leader geometry and arrowhead a marker draws when the author dragged one out.
*/
import { svgElement } from '@repo/svg';

const ARROW_HEAD = 11;
// The head's base span: `2 * ARROW_HALF` is 18 px, independent of the shaft's width, which is
// `STROKE.leader` in `vocabulary.ts` (6 px since 2026-11-28). `ARROW_HEAD` (the head's length) is 11.
const ARROW_HALF = 9;
// The casing's halo: the shaft's casing is `STROKE.leader + LEADER_CASING`, so `LEADER_CASING / 2`
// (1 px) shows each side of the ink. The head's wings are the filled triangle's edges, so stroking
// them at `LEADER_CASING` leaves the same 1 px outside each edge — one value, so the two cannot drift.
export const LEADER_CASING = 2;

export interface LeaderGeometry {
    /**
    The leader's drawn end: the head's base when it has one, otherwise the tip.
    */
    readonly end: { readonly x: number; readonly y: number };
    /**
    The arrowhead's apex, where the leader points.
    */
    readonly tip: { readonly x: number; readonly y: number };
    readonly hasHead: boolean;
}

/**
The leader's geometry, computed once so the two drawn lines and the head agree by construction: the
line stops at `end` and the triangle's apex is `tip`. A leader shorter than `ARROW_HEAD` has no head,
so its line keeps full length and ends at `tip`.
*/
export function leaderGeometry(
    from: { readonly x: number; readonly y: number },
    to: { readonly x: number; readonly y: number }
): LeaderGeometry {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    const hasHead = length >= ARROW_HEAD;
    const ux = dx / length;
    const uy = dy / length;
    const end = hasHead ? { x: to.x - ux * ARROW_HEAD, y: to.y - uy * ARROW_HEAD } : to;
    return { end, tip: to, hasHead };
}

/**
The arrowhead as a filled triangle whose apex is the leader's `tip` and whose base sits on the line's
`end` — a path rather than an SVG `<marker>`, so its colour cannot drift from the line's. An open
`polyline` behind it carries the same 1 px casing halo as the shaft along the two wings only, so the
head is outlined like the line without a ground band cutting across the shaft's ink at the base.
*/
export function appendArrowHead(
    svg: SVGElement,
    geometry: LeaderGeometry,
    color: string,
    casing: { readonly color: string; readonly width: number }
): void {
    const { end, tip, hasHead } = geometry;
    if (!hasHead) {
        return;
    }
    // The base-to-tip segment is exactly one `ARROW_HEAD` long, so its unit vector is the line's.
    const ux = (tip.x - end.x) / ARROW_HEAD;
    const uy = (tip.y - end.y) / ARROW_HEAD;
    const wing = (side: number): string =>
        `${String(end.x - uy * ARROW_HALF * side)} ${String(end.y + ux * ARROW_HALF * side)}`;
    svg.append(
        svgElement('polyline', {
            points: `${wing(1)} ${String(tip.x)} ${String(tip.y)} ${wing(-1)}`,
            fill: 'none',
            stroke: casing.color,
            'stroke-width': casing.width,
            'stroke-linejoin': 'round',
            'stroke-linecap': 'round',
            'pointer-events': 'none',
        })
    );
    svg.append(
        svgElement('path', {
            d: `M${String(tip.x)} ${String(tip.y)} L${wing(1)} L${wing(-1)} Z`,
            fill: color,
            'pointer-events': 'none',
        })
    );
}
