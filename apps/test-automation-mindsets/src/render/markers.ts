/**
The markers: a paper disc with a ring in the colour of the region it sits in, its text stacked inside,
and a leader arrow when the author dragged one out.

Nothing here is interactive — selection is a dashed ring drawn by the same function, so an export
(same renderer, no `selected`) cannot carry a handle.
*/
import { drawLabel, fontSpec, svgElement, wrapToWidth } from '@repo/svg';

import { toScreenX, toScreenY, type MindsetsModel, type PlotBox } from '../model';
import type { MindsetsStyle } from '../styles';
import { markerPaint, markerRing } from './paint';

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
    readonly selectedMarkerId: string | undefined;
}

export function appendMarkers(svg: SVGSVGElement, options: MarkerLayerOptions): void {
    const { model, style, isDark, plot, selectedMarkerId } = options;
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    const { layout } = style;
    const role = style.typography.roles.markerLabel;
    const spec = fontSpec(role, style.typography.fallback);

    for (const [index, marker] of model.markers.entries()) {
        // `data-marker-text` is the inline editor's hook: double-clicking the marker types on it.
        const group = svgElement('g', { 'data-marker': marker.id, 'data-marker-text': marker.id });
        const at = { x: toScreenX(marker.at.x, plot), y: toScreenY(marker.at.y, plot) };
        const ink = marker.arrow ?? palette.ink;

        if (marker.target !== undefined) {
            const target = {
                x: toScreenX(marker.target.x, plot),
                y: toScreenY(marker.target.y, plot),
            };
            group.append(
                svgElement('line', {
                    x1: at.x,
                    y1: at.y,
                    x2: target.x,
                    y2: target.y,
                    stroke: ink,
                    'stroke-width': style.stroke.leader,
                    'stroke-linecap': 'round',
                    'pointer-events': 'none',
                })
            );
            appendArrowHead(group, at, target, ink);
        }

        group.append(
            svgElement('circle', {
                cx: at.x,
                cy: at.y,
                r: layout.markerRadius,
                fill: markerPaint(style, marker, index, isDark),
                stroke: markerRing(model, style, marker, isDark),
                'stroke-width': style.stroke.markerRing,
                'data-marker-body': marker.id,
            })
        );

        const lines = wrapToWidth(marker.text, layout.markerRadius * 1.6, spec);
        // Centre the block on the disc: a one-line label sits on the middle, two lines straddle it.
        const firstLine = -((lines.length - 1) * role.lineHeight) / 2;
        // Marker text runs through the same label treatment as a region's, so a chip, a bubble or a
        // halo keeps it legible over whatever the author painted the disc with.
        for (const [lineIndex, line] of lines.entries()) {
            drawLabel(group, {
                text: line,
                centerX: at.x,
                textY: at.y + role.size * 0.35 + firstLine + lineIndex * role.lineHeight,
                role,
                fallback: style.typography.fallback,
                treatment: style.label,
                colors: {
                    haloText: palette.markerText,
                    halo: palette.markerGround,
                    chip: palette.markerGround,
                    chipStroke: palette.markerInk,
                    chipText: palette.markerText,
                    ink: palette.ink,
                },
                textAttributes: { 'pointer-events': 'none' },
                boxAttributes: { 'pointer-events': 'none' },
            });
        }

        if (marker.id === selectedMarkerId) {
            group.append(
                svgElement('circle', {
                    cx: at.x,
                    cy: at.y,
                    r: layout.markerRadius + 7,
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
}
