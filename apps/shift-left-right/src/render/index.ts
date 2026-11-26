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

import { shapeOpacity } from '@repo/styles';
import {
    appendFrame,
    appendSparkles,
    styleFontStack as fontStack,
    round2 as round,
} from '@repo/svg';

import { SVG_NS, svgElement, textElement } from '../dom';

import { DEFAULT_OPACITY, type GraphModel } from '../model';

import { computeLayout } from './layout';

import { curveAreaPath, curveLinePath, peakPoint } from './curves';

import { effectiveCurveFill, effectiveCurvePattern, fillDefs } from './fills';

import { hintPlaceholder, renderCurveLabel } from './labels';

import { renderEvents } from './events';

import { renderLegend } from './legend';

import { appendAxesLayer } from './axes';

import type { GraphGeom, RenderOptions } from './types';

export interface RenderResult {
    svg: SVGSVGElement;
    /**
    The layout the SVG was built with — the editor reuses it for handles and hit-testing.
    */
    geom: GraphGeom;
}

/**
Margin the sparkles keep from the sheet edge, in px.
*/
const SPARKLE_INSET = 12;

/**
The sheet being built: the SVG root, its layout, the model and the render options. Threading one
value through the section renderers keeps their parameter lists short and their imports local.
*/
export interface Sheet {
    readonly svg: SVGSVGElement;
    readonly model: GraphModel;
    readonly geom: GraphGeom;
    readonly options: RenderOptions;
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

    appendBackdropChrome(sheet);
    appendTitle(sheet);
}

/**
Glitter and the wall-art border. The drawing itself is shared (`@repo/svg`); what differs is the
area it covers and the stroke colour — this app frames in the AXIS colour, not ink, because a style
whose ink is a "seam" black (toon dark) still needs its border visible on a dark ground.
*/
function appendBackdropChrome(sheet: Sheet): void {
    const { svg, geom } = sheet;
    appendSparkles(svg, {
        bounds: { width: geom.width, height: geom.height },
        inset: SPARKLE_INSET,
        salt: geom.style.jitter.salt,
        sparkles: geom.style.sparkles,
    });
    appendFrame(svg, {
        bounds: { width: geom.width, height: geom.frameBottom },
        frame: geom.style.frame,
        stroke: geom.palette.axis,
        round,
    });
}

function appendTitle(sheet: Sheet): void {
    const { svg, model, geom, options } = sheet;
    if (!geom.hasTitle) {
        return;
    }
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
                'fill-opacity': shapeOpacity(curve, DEFAULT_OPACITY),
                class: 'curve-fill',
                'pointer-events': 'all',
            })
        );
        // Styles with an ink outline draw the top edge in ink (toon seams, de-stijl rules,
        // draftsman technical lines); otherwise the line follows the fill — a solid colour, or a
        // hatch's own colour, so tinting a hatch moves the edge with it.
        let lineColor = curve.color;
        if (style.stroke.curveOutline > 0) {
            lineColor = palette.ink;
        } else if (fillValue.startsWith('#')) {
            lineColor = fillValue;
        } else {
            const pattern = effectiveCurvePattern(style, curve, index, palette.ink);
            if (pattern !== undefined && pattern.name !== 'none') {
                lineColor = pattern.color;
            }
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

// The public surface, re-exported so consumers keep importing './render' unchanged.
export { curveAreaPath, curveLinePath, pointPx, segmentMidpoint } from './curves';
export { computeLayout } from './layout';
export { calloutAnchor } from './types';
export type { GraphGeom, RenderOptions } from './types';
