/**
The markers: an auto-sized plate with the region's colour as its border, its text inside, and a
leader arrow when the author dragged one out.

Nothing here is interactive — selection is a dashed outline drawn by the same function, so an
export (same renderer, no `selected`) cannot carry a handle.
*/
import type { SheetBounds } from '@repo/svg';
import { fontStack, svgElement, textElement } from '@repo/svg';

import type { MindsetsModel, PlotBox } from '../model';
import type { MindsetsStyle } from '../styles';
import { appendIcon } from './icons';
import type { MarkerBox, MarkerLayout } from './marker-layout';
import { measureMarker } from './marker-layout';
import { markerOpacity } from './paint';

const ARROW_HEAD = 11;
// The head's base span: `2 * ARROW_HALF` is 18 px, independent of the shaft's width, which is
// `STROKE.leader` in `vocabulary.ts` (6 px since 2026-11-28). `ARROW_HEAD` (the head's length) is 11.
const ARROW_HALF = 9;
// The casing's halo: the shaft's casing is `STROKE.leader + LEADER_CASING`, so `LEADER_CASING / 2`
// (1 px) shows each side of the ink. The head's wings are the filled triangle's edges, so stroking
// them at `LEADER_CASING` leaves the same 1 px outside each edge — one value, so the two cannot drift.
const LEADER_CASING = 2;

interface LeaderGeometry {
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
function leaderGeometry(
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
function appendArrowHead(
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

export interface MarkerLayerOptions {
    readonly model: MindsetsModel;
    readonly style: MindsetsStyle;
    readonly isDark: boolean;
    readonly plot: PlotBox;
    readonly bounds: SheetBounds;
    readonly selectedMarkerId: string | undefined;
}

/**
A rounded rect as element attributes, so the plate and the selection ring share one shape.
*/
const boxAttributes = (box: MarkerBox): Record<string, string | number> => ({
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    rx: box.rx,
});

/**
Everything a marker contributes to the sheet: its leader first, then the plate, its optional text
pad, its words and finally the selection outline.
*/
function appendMarker(
    svg: SVGSVGElement,
    layout: MarkerLayout,
    options: MarkerLayerOptions & { readonly index: number }
): void {
    const { model, style, isDark, selectedMarkerId, index } = options;
    const marker = model.markers[index];
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    const role = style.typography.roles.markerLabel;

    // `data-marker` names the marker; the leader and its head sit in a `[data-marker-leader]` group
    // inside it, and the selection ring is direct. The editor's hook, `data-marker-text`, is an inner
    // group that wraps only the plate and its words, so the inline editor centres on the plate rather
    // than the plate and its leader.
    const group = svgElement('g', { 'data-marker': marker.id });
    const title = svgElement('title', {});
    title.textContent = marker.text.trim() === '' ? 'Empty suite' : marker.text.trim();
    group.append(title);

    if (layout.leader !== undefined) {
        const ink = marker.arrow ?? palette.markerInk;
        const { from, to } = layout.leader;
        // One geometry serves the lines and the head, so the line's end and the head's base are the
        // same point: the round (`stroke-linecap`) cap now sits inside the triangle, not past it.
        const geometry = leaderGeometry(from, to);
        const { end } = geometry;
        // The leader's own two lines and its arrowhead live in one group, `[data-marker-leader]`,
        // so the specs can count them without also counting any glyph the selection adds.
        const leaderGroup = svgElement('g', { 'data-marker-leader': '' });
        group.append(leaderGroup);
        leaderGroup.append(
            svgElement('line', {
                x1: from.x,
                y1: from.y,
                x2: end.x,
                y2: end.y,
                stroke: palette.markerGround,
                'stroke-width': style.stroke.leader + LEADER_CASING,
                'stroke-linecap': 'round',
                'pointer-events': 'none',
            })
        );
        leaderGroup.append(
            svgElement('line', {
                x1: from.x,
                y1: from.y,
                x2: end.x,
                y2: end.y,
                stroke: ink,
                'stroke-width': style.stroke.leader,
                'stroke-linecap': 'round',
                'pointer-events': 'none',
            })
        );
        appendArrowHead(leaderGroup, geometry, ink, {
            color: palette.markerGround,
            width: LEADER_CASING,
        });
    }

    const shadow = style.label.shadowOffset;
    if (shadow > 0) {
        group.append(
            svgElement('rect', {
                ...boxAttributes({
                    ...layout.box,
                    x: layout.box.x + shadow,
                    y: layout.box.y + shadow,
                }),
                fill: palette.ink,
                'pointer-events': 'none',
            })
        );
    }

    // The plate, its optional text pad and its words are what the inline editor centres on; the
    // leader, the head and the ring above and below stay outside this hook.
    const plateGroup = svgElement('g', { 'data-marker-text': marker.id });
    group.append(plateGroup);

    const plate: Record<string, string | number> = {
        ...boxAttributes(layout.box),
        fill: layout.ground,
        stroke: layout.accent,
        'stroke-width': layout.borderWidth,
        'data-marker-body': marker.id,
    };
    if (layout.isGradient && marker.fill?.opacity !== undefined) {
        plate['fill-opacity'] = markerOpacity(marker);
    }
    if (layout.placeholder) {
        plate['stroke-dasharray'] = '4 4';
    }
    plateGroup.append(svgElement('rect', plate));

    if (layout.textPad !== undefined) {
        plateGroup.append(
            svgElement('rect', {
                ...boxAttributes(layout.textPad),
                fill: palette.markerGround,
                'data-marker-pad': '',
                'pointer-events': 'none',
            })
        );
    }

    for (const line of layout.lines) {
        plateGroup.append(
            textElement(line.text, {
                x: line.x,
                y: line.y,
                'text-anchor': 'middle',
                'font-size': role.size,
                'font-weight': role.weight,
                'font-family': fontStack(role, style.typography.fallback),
                fill: layout.placeholder ? palette.hint : layout.ink,
                'pointer-events': 'none',
            })
        );
    }

    if (marker.id === selectedMarkerId) {
        // The selection-only affordances: a grip on an existing arrow's tip, and the control that
        // arms the next press as the arrow's tip. Only the selected marker draws them, so an export
        // (no `selected`) cannot carry a handle. Hit-testing is geometric (`markerHit`), so the
        // nodes take no pointer events; the glyph is the shared `icons.ts` arrow, and the leader's
        // own nodes live in `[data-marker-leader]` so this glyph never reaches their counts.
        if (layout.leader !== undefined) {
            group.append(
                svgElement('circle', {
                    cx: layout.leader.to.x,
                    cy: layout.leader.to.y,
                    r: 6,
                    fill: palette.markerGround,
                    stroke: palette.ink,
                    'stroke-width': 2,
                    'data-marker-leader-grip': '',
                    'pointer-events': 'none',
                })
            );
        }
        const button = layout.arrowButton;
        if (button !== undefined) {
            group.append(
                svgElement('circle', {
                    cx: button.x,
                    cy: button.y,
                    r: button.radius,
                    fill: palette.markerGround,
                    stroke: palette.markerInk,
                    'stroke-width': 1.5,
                    'data-marker-arrow-arm': '',
                    'pointer-events': 'none',
                })
            );
            const wrapper = svgElement('g', {
                'data-marker-arrow-arm': '',
                'pointer-events': 'none',
            });
            appendIcon(wrapper, 'arrow', {
                cx: button.x,
                cy: button.y,
                size: 14,
                color: palette.markerInk,
            });
            group.append(wrapper);
        }
        group.append(
            svgElement('rect', {
                ...boxAttributes({
                    ...layout.box,
                    x: layout.box.x - 6,
                    y: layout.box.y - 6,
                    width: layout.box.width + 12,
                    height: layout.box.height + 12,
                    rx: layout.box.rx + 6,
                }),
                fill: 'none',
                stroke: palette.ink,
                'stroke-width': 2,
                'stroke-dasharray': '7 5',
                'data-selection': 'marker',
                'pointer-events': 'none',
            })
        );
    }

    svg.append(group);
}

export function appendMarkers(svg: SVGSVGElement, options: MarkerLayerOptions): void {
    const { model, style, isDark, plot, bounds } = options;

    for (const [index, marker] of model.markers.entries()) {
        const layout = measureMarker({
            marker,
            model,
            style,
            isDark,
            plot,
            bounds,
            index,
        });
        appendMarker(svg, layout, { ...options, index });
    }
}
