/**
The axes: gridlines, ticks and the two names. One pair of axes serves every preset, so this file
never asks which model it is drawing.

The y axis is logarithmic — the ticks are the original's list, and their labels are words ("2 teams")
rather than numbers, because the axis is about people, not counts.
*/
import { fontStack, svgElement, textElement } from '@repo/svg';

import { AXIS_X, AXIS_Y, toScreenX, toScreenY, yTickLabel, type PlotBox } from '../model';
import type { MindsetsStyle } from '../styles';
import type { FontRole } from '@repo/svg';

const font = (role: FontRole, style: MindsetsStyle) => ({
    'font-size': role.size,
    'font-weight': role.weight,
    'font-family': fontStack(role, style.typography.fallback),
});

export function appendAxes(
    svg: SVGSVGElement,
    plot: PlotBox,
    style: MindsetsStyle,
    isDark: boolean
): void {
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    const { typography, layout } = style;

    // Horizontal gridlines, drawn under everything but the fills.
    for (const tick of AXIS_Y.ticks) {
        if (tick === AXIS_Y.min || tick === AXIS_Y.max) {
            continue;
        }
        const y = toScreenY(tick, plot);
        svg.append(
            svgElement('line', {
                x1: plot.x,
                x2: plot.x + plot.width,
                y1: y,
                y2: y,
                stroke: palette.grid,
                'stroke-width': 1,
                'stroke-dasharray': '3 5',
            })
        );
    }

    for (const tick of AXIS_Y.ticks) {
        svg.append(
            textElement(yTickLabel(tick), {
                x: plot.x - layout.tickGap,
                y: toScreenY(tick, plot) + typography.roles.tickLabel.size * 0.35,
                'text-anchor': 'end',
                fill: palette.tickLabel,
                ...font(typography.roles.tickLabel, style),
            })
        );
    }

    for (const tick of AXIS_X.ticks) {
        svg.append(
            textElement(`${String(tick)}%`, {
                x: toScreenX(tick, plot),
                y: plot.y + plot.height + layout.tickGap + typography.roles.tickLabel.size,
                'text-anchor': 'middle',
                fill: palette.tickLabel,
                ...font(typography.roles.tickLabel, style),
            })
        );
    }

    // The two edges of the plane.
    svg.append(
        svgElement('line', {
            x1: plot.x,
            x2: plot.x,
            y1: plot.y,
            y2: plot.y + plot.height,
            stroke: palette.axis,
            'stroke-width': 1.5,
        }),
        svgElement('line', {
            x1: plot.x,
            x2: plot.x + plot.width,
            y1: plot.y + plot.height,
            y2: plot.y + plot.height,
            stroke: palette.axis,
            'stroke-width': 1.5,
        })
    );

    svg.append(
        textElement(AXIS_X.label, {
            x: plot.x + plot.width,
            y: plot.y + plot.height + layout.tickGap * 3 + typography.roles.axisTitle.size,
            'text-anchor': 'end',
            fill: palette.axisTitle,
            ...font(typography.roles.axisTitle, style),
        })
    );
    svg.append(
        textElement(AXIS_Y.label, {
            x: 0,
            y: 0,
            'text-anchor': 'end',
            fill: palette.axisTitle,
            transform: `translate(${String(plot.x - layout.axisTitleGap)} ${String(plot.y)}) rotate(-90)`,
            ...font(typography.roles.axisTitle, style),
        })
    );
}
