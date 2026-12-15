/**
Hit-testing a measured marker: which part of the plate a press lands on, and which selection-only
affordance the pointer hovers. Both answer against the same `MarkerLayout` the renderer draws.
*/
import { clamp, type MarkerLayout } from './marker-layout';

const MARKER_BODY_INSET = 6;
export const MARKER_GRIP_RADIUS = 12;

export type MarkerHit = 'body' | 'leader' | 'arrow-arm';

/**
Whether a point is inside a rounded rectangle. `radius` is the plate's `rx` plus half its stroke
when the rectangle is the painted bounds, so the corner arc includes the painted outer half too.
*/
function isInsideRoundedRect(
    point: { readonly x: number; readonly y: number },
    rect: {
        readonly x: number;
        readonly y: number;
        readonly width: number;
        readonly height: number;
    },
    radius: number
): boolean {
    const cx = clamp(point.x, rect.x + radius, rect.x + rect.width - radius);
    const cy = clamp(point.y, rect.y + radius, rect.y + rect.height - radius);
    return Math.hypot(point.x - cx, point.y - cy) <= radius;
}

/**
Which part of a marker a screen point lands on. A selected marker's arrow control is tested first —
it sits outside the plate, so it cannot shadow a body or border press — then the plate's inner area
moves the marker and its border band — the old ring — pulls a leader, and so does the arrowhead.

The band is the **painted** border, not the plate path: the stroke is centred on `box`, so its outer
half (`borderWidth / 2`) is part of the marker even though it lies outside `box`. The corners are
clipped at `rx + borderWidth / 2`, so the band stops at the painted arc instead of claiming the
unpainted sheet in the rounded corner's square.
*/
export function markerHit(
    layout: MarkerLayout,
    point: { readonly x: number; readonly y: number },
    isSelected = false
): MarkerHit | undefined {
    const button = layout.arrowButton;
    if (
        isSelected &&
        button !== undefined &&
        Math.hypot(point.x - button.x, point.y - button.y) <= button.radius
    ) {
        return 'arrow-arm';
    }
    const { box, borderWidth } = layout;
    const half = borderWidth / 2;
    const painted = {
        x: box.x - half,
        y: box.y - half,
        width: box.width + borderWidth,
        height: box.height + borderWidth,
    };
    const isInside = isInsideRoundedRect(point, painted, box.rx + half);

    if (isInside) {
        const inner = {
            x: box.x + MARKER_BODY_INSET,
            y: box.y + MARKER_BODY_INSET,
            width: box.width - MARKER_BODY_INSET * 2,
            height: box.height - MARKER_BODY_INSET * 2,
        };
        const isInInner =
            point.x >= inner.x &&
            point.x <= inner.x + inner.width &&
            point.y >= inner.y &&
            point.y <= inner.y + inner.height;
        return isInInner ? 'body' : 'leader';
    }

    if (layout.leader !== undefined) {
        const distance = Math.hypot(point.x - layout.leader.to.x, point.y - layout.leader.to.y);
        if (distance <= MARKER_GRIP_RADIUS) {
            return 'leader';
        }
    }
    return undefined;
}

/**
Which selection-only affordance a screen point hovers, if any. The two nodes are drawn
`pointer-events: none` and hit-tested geometrically, so a CSS `cursor` on them never reaches the
element under the pointer; the editor asks this predicate instead and paints the container's cursor.
Only a selected marker draws the affordances, so an unselected one answers `undefined`.
*/
export function arrowAffordanceAt(
    layout: MarkerLayout,
    point: { readonly x: number; readonly y: number },
    isSelected = false
): 'arrow-arm' | 'leader-grip' | undefined {
    if (!isSelected) {
        return undefined;
    }
    const button = layout.arrowButton;
    if (
        button !== undefined &&
        Math.hypot(point.x - button.x, point.y - button.y) <= button.radius
    ) {
        return 'arrow-arm';
    }
    if (layout.leader !== undefined) {
        const distance = Math.hypot(point.x - layout.leader.to.x, point.y - layout.leader.to.y);
        if (distance <= MARKER_GRIP_RADIUS) {
            return 'leader-grip';
        }
    }
    return undefined;
}
