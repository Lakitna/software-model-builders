/**
The axes: gridlines, ticks and the two names. One pair of axes serves every preset, so this file
never asks which model it is drawing.

The y axis is logarithmic — the ticks are the original's list, and their labels are words ("2 teams")
rather than numbers, because the axis is about people, not counts.
*/
import { fontSpec, fontStack, svgElement, textElement, textWidth, titleClearance } from '@repo/svg';

import type { FontRole } from '@repo/svg';
import {
    AXIS_X,
    AXIS_Y,
    toScreenX,
    toScreenY,
    yGridValues,
    yTickLabel,
    type PlotBox,
} from '../model';
import type { MindsetsStyle } from '../styles';

const font = (role: FontRole, style: MindsetsStyle) => ({
    'font-size': role.size,
    'font-weight': role.weight,
    'font-family': fontStack(role, style.typography.fallback),
});

/**
Snap a horizontal rule to the half-pixel grid, so a faint hairline is one crisp row instead of two
antialiased ones — at 40 % opacity the fractional version reads as a row of dots.
*/
const gridY = (y: number): number => Math.round(y) + 0.5;

/**
The two places the axis changes unit — one team (10 people) and one department (100). Drawn *over*
regions and hatches: a filled region would otherwise hide the rule that explains the scale. Fully
opaque: at half opacity the rule dissolved into a loud fill (the cartoon and unicorn palettes).
*/
export function appendScaleBreaks(
    svg: SVGSVGElement,
    plot: PlotBox,
    style: MindsetsStyle,
    isDark: boolean
): void {
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    for (const value of [10, 100]) {
        const y = toScreenY(value, plot);
        svg.append(
            svgElement('line', {
                x1: plot.x,
                x2: plot.x + plot.width,
                y1: gridY(y),
                y2: gridY(y),
                stroke: palette.axis,
                'stroke-width': 1.5,
                'pointer-events': 'none',
            })
        );
    }
}

/**
The x of the rotated y-axis title: one clearance left of the widest tick word, measured in the
style's own tick face. A rotated title hugs the gutter with half its own band plus 2 px of ink —
`titleClearance` in `@repo/svg` is that pad's one home — which keeps the same relation in every
style; a fixed offset instead reopens a dead band for short words like `team`.
*/
export function yAxisTitleX(style: MindsetsStyle, plot: PlotBox): number {
    const spec = fontSpec(style.typography.roles.tickLabel, style.typography.fallback);
    const widths = AXIS_Y.ticks.map((tick) => textWidth(yTickLabel(tick), spec));
    const widest = Math.max(...widths);
    const pad = titleClearance(style.typography.roles.axisTitle);
    return plot.x - style.layout.tickGap - widest - pad;
}

export function appendAxes(
    svg: SVGSVGElement,
    plot: PlotBox,
    style: MindsetsStyle,
    isDark: boolean
): void {
    const palette = style.canvas[isDark ? 'dark' : 'light'];
    const { typography, layout } = style;

    // Horizontal gridlines, drawn under the fills: every log subdivision gets a rule so the scale
    // reads as a scale. They stay solid and faint — a dashed grid at this density reads as noise.
    // The two unit changes are drawn separately, over the fills (`appendScaleBreaks`).
    for (const value of yGridValues()) {
        if (value === 10 || value === 100) {
            continue;
        }
        const y = toScreenY(value, plot);
        svg.append(
            svgElement('line', {
                x1: plot.x,
                x2: plot.x + plot.width,
                // Half-pixel: a faint hairline at a fractional y is antialiased across two rows and
                // reads as a row of dots rather than a rule.
                y1: gridY(y),
                y2: gridY(y),
                stroke: palette.grid,
                'stroke-width': 1,
                'stroke-opacity': 0.4,
            })
        );
    }

    for (const tick of AXIS_Y.ticks) {
        const tickAttributes = Object.assign(font(typography.roles.tickLabel, style), {
            x: plot.x - layout.tickGap,
            y: toScreenY(tick, plot) + typography.roles.tickLabel.size * 0.35,
            'text-anchor': 'end',
            fill: palette.tickLabel,
        });
        svg.append(textElement(yTickLabel(tick), tickAttributes));
    }

    for (const tick of AXIS_X.ticks) {
        const tickAttributes = Object.assign(font(typography.roles.tickLabel, style), {
            x: toScreenX(tick, plot),
            y: plot.y + plot.height + layout.tickGap + typography.roles.tickLabel.size,
            'text-anchor': 'middle',
            fill: palette.tickLabel,
        });
        svg.append(textElement(`${String(tick)}%`, tickAttributes));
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

    const xTitleAttributes = Object.assign(font(typography.roles.axisTitle, style), {
        x: plot.x + plot.width,
        y: plot.y + plot.height + layout.tickGap * 3 + typography.roles.axisTitle.size,
        'text-anchor': 'end',
        fill: palette.axisTitle,
    });
    svg.append(textElement(AXIS_X.label, xTitleAttributes));
    const yTitleX = yAxisTitleX(style, plot);
    const yTitleAttributes = Object.assign(font(typography.roles.axisTitle, style), {
        x: 0,
        y: 0,
        'text-anchor': 'end',
        fill: palette.axisTitle,
        transform: `translate(${String(yTitleX)} ${String(plot.y)}) rotate(-90)`,
    });
    svg.append(textElement(AXIS_Y.label, yTitleAttributes));
}
