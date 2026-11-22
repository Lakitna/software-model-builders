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

const ARROW_HEAD = 11;
const ARROW_HALF = 4.5;

/**
The arrowhead as a filled triangle at the leader's end — a path rather than an SVG `<marker>`, so its
colour cannot drift from the line's.
*/
function appendArrowHead(
    svg: SVGElement,
    from: { readonly x: number; readonly y: number },
    to: { readonly x: number; readonly y: number },
    color: string
): void {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    if (length < ARROW_HEAD) {
        return;
    }
    const ux = dx / length;
    const uy = dy / length;
    const baseX = to.x - ux * ARROW_HEAD;
    const baseY = to.y - uy * ARROW_HEAD;
    const wing = (side: number): string =>
        `${String(baseX - uy * ARROW_HALF * side)} ${String(baseY + ux * ARROW_HALF * side)}`;
    svg.append(
        svgElement('path', {
            d: `M${String(to.x)} ${String(to.y)} L${wing(1)} L${wing(-1)} Z`,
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
        // The leader's own two lines and its arrowhead live in one group, `[data-marker-leader]`,
        // so the specs can count them without also counting any glyph the selection adds.
        const leaderGroup = svgElement('g', { 'data-marker-leader': '' });
        group.append(leaderGroup);
        leaderGroup.append(
            svgElement('line', {
                x1: from.x,
                y1: from.y,
                x2: to.x,
                y2: to.y,
                stroke: palette.markerGround,
                'stroke-width': style.stroke.leader + 2,
                'stroke-linecap': 'round',
                'pointer-events': 'none',
            })
        );
        leaderGroup.append(
            svgElement('line', {
                x1: from.x,
                y1: from.y,
                x2: to.x,
                y2: to.y,
                stroke: ink,
                'stroke-width': style.stroke.leader,
                'stroke-linecap': 'round',
                'pointer-events': 'none',
            })
        );
        appendArrowHead(leaderGroup, from, to, ink);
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
        'stroke-width': style.stroke.markerRing,
        'data-marker-body': marker.id,
    };
    if (layout.isGradient && marker.fill?.opacity !== undefined) {
        plate['fill-opacity'] = marker.fill.opacity;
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
