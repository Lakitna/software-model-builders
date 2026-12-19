/**
 * Axis painting for the graph renderer: numeric ticks and y-axis, the arrowed axes, the baseline, the
 * phase separators/labels and the y-axis title.
 *
 * Split out of `render/index.ts` so that file stays under the size budget; this is a pure move.
 */

import { styleFontStack as fontStack, round2 as round, titleClearance } from '@repo/svg';
import { removeBadge, svgElement, textElement } from '../dom';
import { phaseBoundaries } from '../model';
import type { GraphStyle } from '../styles/types';
import type { Sheet } from './index';
import { hintLine, hintPlaceholder } from './labels';
import type { GraphGeom } from './types';

/**
An axis line with an arrowhead: from (x1, y1) to (x2, y2), in px.
*/
interface AxisLine {
    readonly x1: number;
    readonly y1: number;
    readonly x2: number;
    readonly y2: number;
}

/**
Axis lines, ticks, phase furniture and the y-axis title, into the grid and axes layers.
*/
export function appendAxesLayer(sheet: Sheet, grid: SVGGElement, axes: SVGGElement): void {
    const { model } = sheet;
    if (model.numericAxis) {
        appendNumericAxis(sheet, grid, axes);
    } else {
        appendArrowedAxes(sheet, axes);
    }
    appendBaseline(sheet, axes);
    appendPhaseSeparators(sheet, grid);
    appendPhaseLabels(sheet, axes);
    appendYAxisTitle(sheet, axes);
}

function appendNumericAxis(sheet: Sheet, grid: SVGGElement, axes: SVGGElement): void {
    const { geom } = sheet;
    const { style, palette } = geom;
    const R = style.typography.roles;
    for (const value of [0, 25, 50, 75, 100]) {
        const py = geom.toPx(0, value).y;
        if (value !== 0) {
            grid.append(
                svgElement('line', {
                    x1: round(geom.plotX0),
                    y1: round(py),
                    x2: round(geom.plotX1),
                    y2: round(py),
                    stroke: palette.grid,
                    'stroke-width': 1,
                })
            );
        }
        axes.append(
            textElement(String(value), {
                x: round(geom.plotX0 - 10),
                y: round(py + 4),
                'text-anchor': 'end',
                fill: palette.tickLabel,
                'font-size': R.tickLabel.size,
                'font-weight': R.tickLabel.weight,
                'font-family': fontStack(style, 'tickLabel'),
            })
        );
    }
    // Y axis line (no arrowhead in numeric mode)
    const yAxisAttributes = Object.assign(axisStroke(geom), {
        x1: round(geom.plotX0),
        y1: round(geom.plotY0),
        x2: round(geom.plotX0),
        y2: round(geom.baselineY),
    });
    axes.append(svgElement('line', yAxisAttributes));
}

function appendArrowedAxes(sheet: Sheet, axes: SVGGElement): void {
    const { geom } = sheet;
    appendArrowedAxis(axes, geom, {
        x1: geom.plotX0,
        y1: geom.baselineY,
        x2: geom.plotX1 + 10,
        y2: geom.baselineY,
    });
    appendArrowedAxis(axes, geom, {
        x1: geom.plotX0,
        y1: geom.baselineY,
        x2: geom.plotX0,
        y2: geom.plotY0 - 10,
    });
}

function axisStroke(geom: GraphGeom): Record<string, string | number> {
    return { stroke: geom.palette.axis, 'stroke-width': 2 };
}

/**
A line ending in a triangular arrowhead pointing along (dx, dy) — one of the unit dirs.
*/
function appendArrowedAxis(axes: SVGGElement, geom: GraphGeom, line: AxisLine): void {
    const { x1, y1, x2, y2 } = line;
    const axisAttributes = Object.assign(axisStroke(geom), {
        x1: round(x1),
        y1: round(y1),
        x2,
        y2,
    });
    axes.append(svgElement('line', axisAttributes));
    // Arrowhead: tip 10px beyond the line end, base ±5px perpendicular.
    const dx = Math.sign(x2 - x1);
    const dy = Math.sign(y2 - y1);
    const tipX = x2 + dx * 10;
    const tipY = y2 + dy * 10;
    const px = -dy; // perpendicular
    const py = dx;
    const points =
        `${String(round(x2 + px * 5))},${String(round(y2 + py * 5))} ` +
        `${String(round(tipX))},${String(round(tipY))} ` +
        `${String(round(x2 - px * 5))},${String(round(y2 - py * 5))}`;
    axes.append(svgElement('polygon', { points, fill: geom.palette.axis }));
}

function appendBaseline(sheet: Sheet, axes: SVGGElement): void {
    const { geom } = sheet;
    const baselineAttributes = Object.assign(axisStroke(geom), {
        x1: round(geom.plotX0),
        y1: round(geom.baselineY),
        x2: round(geom.plotX1),
        y2: round(geom.baselineY),
    });
    axes.append(svgElement('line', baselineAttributes));
}

/**
Faint verticals on the BOUNDARIES between adjacent phase bands — the same edges events snap
to — and none at the plot's outer edges.
*/
function appendPhaseSeparators(sheet: Sheet, grid: SVGGElement): void {
    const { model, geom } = sheet;
    const separators = phaseBoundaries(model.phases.length).slice(1, -1);
    for (const boundary of separators) {
        const bx = geom.toPx(boundary, 0).x;
        grid.append(
            svgElement('line', {
                x1: round(bx),
                y1: round(geom.plotY0),
                x2: round(bx),
                y2: round(geom.baselineY),
                stroke: geom.palette.phaseTick,
                'stroke-width': 1,
            })
        );
    }
}

/**
Phase labels at each band's centre, with the hover ✕ and empty-label hint when editing.
*/
function appendPhaseLabels(sheet: Sheet, axes: SVGGElement): void {
    const { model, geom, options } = sheet;
    const { style, palette } = geom;
    const R = style.typography.roles;
    for (const [index, phase] of model.phases.entries()) {
        const px = geom.phaseXs[index];
        const group = svgElement('g', { class: 'phase-group' });
        group.append(
            textElement(phase.label, {
                x: round(px),
                y: round(geom.phaseLabelY),
                'text-anchor': 'middle',
                fill: palette.phaseLabel,
                'font-size': R.phaseLabel.size,
                'font-weight': R.phaseLabel.weight,
                'font-family': fontStack(style, 'phaseLabel'),
                class: 'phase-label',
                'data-edit-field': 'phase',
                'data-phase-index': index,
            })
        );
        if (phase.label === '' && options.isEditing === true) {
            group.append(
                hintPlaceholder(px, geom.phaseLabelY - 5, 36, palette, {
                    'data-edit-field': 'phase',
                    'data-phase-index': index,
                })
            );
        }
        if (options.isEditing === true) {
            group.append(
                removeBadge({
                    cx: px,
                    cy: geom.phaseLabelY + 24,
                    radius: 9,
                    fontSize: 11,
                    textOffset: 4,
                    palette,
                    attributes: { class: 'phase-remove', 'data-phase-remove': index },
                })
            );
        }
        axes.append(group);
    }
}

/**
The x of the rotated y-axis title: pure arithmetic over the style's left margin and its own
`tickLabel`/`axisTitle` roles.

A rotated `<text>` grows to the *left* of its baseline, so hug the title's baseline against whatever
owns the left gutter — the tick labels when the numeric axis is on, the axis line itself otherwise.
Anything larger reopens a dead gap between the label and the y-axis. Pure: the caller still decides
what the title hugs.
*/
export function yTitleX(style: GraphStyle, isNumericAxis: boolean): number {
    const { margin } = style.layout;
    const R = style.typography.roles;
    const tickGutter = margin.left - 10 - R.tickLabel.size;
    return round((isNumericAxis ? tickGutter : margin.left - 8) - titleClearance(R.axisTitle));
}

function appendYAxisTitle(sheet: Sheet, axes: SVGGElement): void {
    const { model, geom, options } = sheet;
    const { style, palette } = geom;
    const L = style.layout;
    const R = style.typography.roles;
    const yTitle = (model.yAxisTitle ?? '').trim();
    const x = yTitleX(style, model.numericAxis);
    const yTitleY = (geom.plotY0 + geom.baselineY) / 2;
    const yTitleTransform = `rotate(-90 ${String(x)} ${String(round(yTitleY))})`;
    if (yTitle !== '') {
        axes.append(
            textElement(yTitle, {
                x,
                y: round(yTitleY),
                'text-anchor': 'middle',
                fill: palette.axisTitle,
                'font-size': R.axisTitle.size,
                'font-weight': R.axisTitle.weight,
                'font-family': fontStack(style, 'axisTitle'),
                transform: yTitleTransform,
                'data-edit-field': 'yaxis',
            })
        );
        return;
    }
    if (options.isEditing !== true) {
        return;
    }
    // The hint's rotated text grows left from its baseline, so anchor the baseline near the
    // gutter edge instead of centring it on the title's `x` — otherwise half the band falls off
    // the canvas and the field looks unclickable.
    const hintBaseline = round(
        model.numericAxis ? L.margin.left - 10 - R.tickLabel.size - 2 : L.margin.left - 10
    );
    const hint = svgElement('g', { 'data-edit-field': 'yaxis', class: 'empty-hint' });
    hint.append(
        svgElement('rect', {
            x: round(hintBaseline - (R.axisTitle.size + 6)),
            y: round(yTitleY - 90),
            width: round(R.axisTitle.size + 14),
            height: 180,
            fill: 'transparent',
            'pointer-events': 'all',
        })
    );
    hint.append(
        hintLine(
            { x1: hintBaseline, y1: yTitleY - 90, x2: hintBaseline, y2: yTitleY + 90 },
            palette
        )
    );
    axes.append(hint);
}
