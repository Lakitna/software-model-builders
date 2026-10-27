/**
 * Style-driven SVG renderer for the shift-left / shift-right graph.
 *
 * Everything visual comes from the active `GraphStyle`: colors, typography, fills (solid, hatched or
 * gradient), hand-drawn jitter, label treatment, frame and sparkles. The same element is used for the
 * on-page canvas and for both export formats, so all styling is baked into SVG attributes and the
 * exports render a fresh SVG from the model (never the editing overlays).
 *
 * This module only assembles: it asks `computeLayout` for the geometry, then paints the layers in
 * z-order. The fill defs, the labels, the events, the legend and the curve math each live in their
 * own module, and the public surface is re-exported here so consumers keep importing `./render`.
 */

import { mulberry32, round2 as round, sparkleStar } from '@repo/svg';

import { SVG_NS, removeBadge, svgElement, textElement } from '../dom';

import { hashNumbers } from '../hash';

import { type GraphModel, phaseBoundaries } from '../model';

import { computeLayout } from './layout';

import { curveAreaPath, curveLinePath, peakPoint } from './curves';

import { effectiveCurveFill, fillDefs } from './fills';

import { hintLine, hintPlaceholder, renderCurveLabel } from './labels';

import { renderEvents } from './events';

import { renderLegend } from './legend';

import { fontStack } from './text';

import type { GraphGeom, RenderOptions } from './types';

export interface RenderResult {
    svg: SVGSVGElement;
    /**
    The layout the SVG was built with — the editor reuses it for handles and hit-testing.
    */
    geom: GraphGeom;
}

/**
The sheet being built: the SVG root, its layout, the model and the render options. Threading one
value through the section renderers keeps their parameter lists short and their imports local.
*/
interface Sheet {
    readonly svg: SVGSVGElement;
    readonly model: GraphModel;
    readonly geom: GraphGeom;
    readonly options: RenderOptions;
}

/**
An axis line with an arrowhead: from (x1, y1) to (x2, y2), in px.
*/
interface AxisLine {
    readonly x1: number;
    readonly y1: number;
    readonly x2: number;
    readonly y2: number;
}

export function renderGraphSvg(model: GraphModel, options: RenderOptions): RenderResult {
    const geom = computeLayout(model, options);
    const svg = createSvgRoot(geom);
    const sheet: Sheet = { svg, model, geom, options };

    appendSheetChrome(sheet);

    // Axes are split into two layers so curve fills can never cover the axis lines: the faint
    // grid / phase ticks paint *below* the curves, everything structural (axis lines, arrowheads,
    // baseline, tick and phase labels, y-axis title) paints *above* them.
    const grid = svgElement('g', { class: 'grid' });
    const axes = svgElement('g', { class: 'axes' });
    appendAxesLayer(sheet, grid, axes);
    svg.append(grid);

    appendCurvesLayer(sheet);
    appendCurveLabels(sheet);

    // Axis lines / arrowheads / labels sit above every curve so nothing can occlude them.
    svg.append(axes);
    renderEvents(axes, svg, model, options, geom);
    renderLegend(svg, model, options, geom);
    return { svg, geom };
}

function createSvgRoot(geom: GraphGeom): SVGSVGElement {
    const svg = svgElement('svg', {
        xmlns: SVG_NS,
        viewBox: `0 0 ${String(round(geom.width))} ${String(round(geom.height))}`,
        width: round(geom.width),
        height: round(geom.height),
        class: 'graph-svg',
    });
    svg.setAttribute('font-family', geom.style.typography.fallback);
    return svg;
}

/**
Everything painted before the axes: defs, ground, sparkles, frame and title.
*/
function appendSheetChrome(sheet: Sheet): void {
    const { svg, model, geom, options } = sheet;
    const { style, palette } = geom;

    const defs = fillDefs(style, palette.ink, model);
    if (defs !== undefined) {
        svg.append(defs);
    }

    if (options.isTransparentBackground !== true) {
        svg.append(
            svgElement('rect', {
                x: 0,
                y: 0,
                width: round(geom.width),
                height: round(geom.height),
                fill: palette.background,
            })
        );
    }

    appendSparkles(sheet);
    appendFrame(sheet);
    appendTitle(sheet);
}

/**
Glitter under everything, deterministic per model+style.
*/
function appendSparkles(sheet: Sheet): void {
    const { svg, geom } = sheet;
    const { sparkles } = geom.style;
    if (sparkles === undefined) {
        return;
    }
    const { count, colors, opacity, minSize, maxSize } = sparkles;
    const rand = mulberry32(
        hashNumbers([geom.style.jitter.salt + 991, count, geom.width, geom.height])
    );
    const inset = 12;
    for (let index = 0; index < count; index++) {
        const x = inset + rand() * Math.max(1, geom.width - 2 * inset);
        const y = inset + rand() * Math.max(1, geom.height - 2 * inset);
        const size = minSize + rand() * (maxSize - minSize);
        const color = colors[Math.floor(rand() * colors.length)];
        svg.append(
            svgElement('path', {
                d: sparkleStar(x, y, size),
                fill: color,
                opacity,
                'pointer-events': 'none',
            })
        );
    }
}

/**
Wall-art border around the whole sheet.
*/
function appendFrame(sheet: Sheet): void {
    const { svg, geom } = sheet;
    const { style, palette } = geom;
    if (style.frame === 'none') {
        return;
    }
    // Stroked in the axis color, not ink: styles whose ink is a "seam" black (toon dark)
    // still need their border visible on a dark ground.
    svg.append(
        svgElement('rect', {
            x: 4,
            y: 4,
            width: round(geom.width - 8),
            height: round(geom.frameBottom - 8),
            fill: 'none',
            stroke: palette.axis,
            'stroke-width': 1.5,
        })
    );
    if (style.frame !== 'double') {
        return;
    }
    svg.append(
        svgElement('rect', {
            x: 8,
            y: 8,
            width: round(geom.width - 16),
            height: round(geom.frameBottom - 16),
            fill: 'none',
            stroke: palette.axis,
            'stroke-width': 0.75,
        })
    );
}

function appendTitle(sheet: Sheet): void {
    const { svg, model, geom, options } = sheet;
    const { style, palette } = geom;
    const L = style.layout;
    const R = style.typography.roles;
    const title = (model.title ?? '').trim();
    if (title !== '') {
        svg.append(
            textElement(title, {
                x: round(geom.plotX0 + geom.plotWidth / 2),
                y: round(L.margin.top + L.titleSpace * 0.7),
                'text-anchor': 'middle',
                fill: palette.title,
                'font-size': R.title.size,
                'font-weight': R.title.weight,
                'font-family': fontStack(style, 'title'),
                'data-edit-field': 'title',
            })
        );
        return;
    }
    if (options.isEditing !== true) {
        return;
    }
    svg.append(
        hintPlaceholder(
            geom.plotX0 + geom.plotWidth / 2,
            L.margin.top + L.titleSpace * 0.7 - 5,
            150,
            palette,
            { 'data-edit-field': 'title' }
        )
    );
}

/**
Axis lines, ticks, phase furniture and the y-axis title, into the grid and axes layers.
*/
function appendAxesLayer(sheet: Sheet, grid: SVGGElement, axes: SVGGElement): void {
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
    axes.append(
        svgElement('line', {
            x1: round(geom.plotX0),
            y1: round(geom.plotY0),
            x2: round(geom.plotX0),
            y2: round(geom.baselineY),
            ...axisStroke(geom),
        })
    );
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
    axes.append(svgElement('line', { x1: round(x1), y1: round(y1), x2, y2, ...axisStroke(geom) }));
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
    axes.append(
        svgElement('line', {
            x1: round(geom.plotX0),
            y1: round(geom.baselineY),
            x2: round(geom.plotX1),
            y2: round(geom.baselineY),
            ...axisStroke(geom),
        })
    );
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

function appendYAxisTitle(sheet: Sheet, axes: SVGGElement): void {
    const { model, geom, options } = sheet;
    const { style, palette } = geom;
    const L = style.layout;
    const R = style.typography.roles;
    const yTitle = (model.yAxisTitle ?? '').trim();
    // A rotated `<text>` grows to the *left* of its baseline, so hug the title's baseline against
    // whatever owns the left gutter: the tick labels when the numeric axis is on, the axis line
    // itself otherwise. Anything larger reopens a dead gap between the label and the y-axis.
    const tickGutter = L.margin.left - 10 - R.tickLabel.size;
    // Leave ~2px of ink between the label and the gutter content it hugs.
    const yTitlePad = (R.axisTitle.size + 6) / 2 + 2;
    const yTitleX = round((model.numericAxis ? tickGutter : L.margin.left - 8) - yTitlePad);
    const yTitleY = (geom.plotY0 + geom.baselineY) / 2;
    const yTitleTransform = `rotate(-90 ${String(yTitleX)} ${String(round(yTitleY))})`;
    if (yTitle !== '') {
        axes.append(
            textElement(yTitle, {
                x: yTitleX,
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
    // gutter edge instead of centring it on `yTitleX` — otherwise half the band falls off the
    // canvas and the field looks unclickable.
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

/**
Curve fills and top lines, later curves on top so overlaps blend.
*/
function appendCurvesLayer(sheet: Sheet): void {
    const { svg, model, geom } = sheet;
    const { style, palette } = geom;
    // Each curve group carries an invisible wide stroke over the top line so it is
    // hoverable/clickable as a band.
    const hitWidth = Math.max(14, style.curveStrokeWidth + 10);
    const curvesGroup = svgElement('g', { class: 'curves' });
    for (const [index, curve] of model.curves.entries()) {
        const group = svgElement('g', { 'data-curve-index': index });
        const fillValue = effectiveCurveFill(style, curve, index, geom.isDark);
        const line = curveLinePath(curve, geom);
        group.append(
            svgElement('path', {
                d: curveAreaPath(curve, geom),
                fill: fillValue,
                'fill-opacity': curve.opacity,
                class: 'curve-fill',
                'pointer-events': 'all',
            })
        );
        // Styles with an ink outline draw the top edge in ink (toon seams, de-stijl rules,
        // draftsman technical lines); otherwise the line follows the fill color.
        let lineColor = curve.color;
        if (style.stroke.curveOutline > 0) {
            lineColor = palette.ink;
        } else if (fillValue.startsWith('#')) {
            lineColor = fillValue;
        }
        const lineWidth =
            style.stroke.curveOutline > 0 ? style.stroke.curveOutline : style.curveStrokeWidth;
        group.append(
            svgElement('path', {
                d: line,
                fill: 'none',
                stroke: lineColor,
                'stroke-width': lineWidth,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                class: 'curve-line',
                'pointer-events': 'none',
            })
        );
        group.append(
            svgElement('path', {
                d: line,
                fill: 'none',
                stroke: 'transparent',
                'stroke-width': hitWidth,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                class: 'curve-hit',
                'pointer-events': 'stroke',
            })
        );
        curvesGroup.append(group);
    }
    svg.append(curvesGroup);
}

/**
In-plot curve labels at each peak, in the style's label treatment.
*/
function appendCurveLabels(sheet: Sheet): void {
    const { svg, model, geom, options } = sheet;
    const labelsGroup = svgElement('g', { class: 'curve-labels' });
    for (const [index, curve] of model.curves.entries()) {
        const label = curve.label.trim();
        const peak = peakPoint(curve);
        if (peak === undefined) {
            continue;
        }
        const p = geom.toPx(peak.x, peak.y);
        let ty = p.y - 12;
        if (ty < geom.plotY0 + 14) {
            ty = p.y + 20;
        }
        if (label !== '') {
            renderCurveLabel(labelsGroup, { geom, label, index, cx: p.x, textY: ty });
        } else if (options.isEditing === true) {
            labelsGroup.append(
                hintPlaceholder(p.x, ty - 5, 60, geom.palette, {
                    'data-curve-index': index,
                    'data-edit-field': 'curve-label',
                })
            );
        }
    }
    svg.append(labelsGroup);
}

/**
Serialize the SVG element into a standalone document string, optionally embedding font CSS.
*/
// Serialization is shared (`@repo/svg`); re-exported so `./render` stays the one import site
// for everything the export module needs from the renderer.
export { serializeSvg } from '@repo/svg';
// The public surface, re-exported so consumers keep importing './render' unchanged.
export { curveAreaPath, curveLinePath, pointPx, segmentMidpoint } from './curves';
export { effectiveCurveSwatchColor } from './fills';
export { computeLayout } from './layout';
export { calloutAnchor } from './types';
export type { GraphGeom, RenderOptions } from './types';
