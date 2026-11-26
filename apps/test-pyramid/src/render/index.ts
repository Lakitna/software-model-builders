/**
 * Style-driven SVG renderer for the pyramid model.
 *
 * Everything visual comes from the active `PyramidStyle`: geometry, colors, typography, fills (solid
 * or hatch), hand-drawn jitter, label treatment, frame and legend rule. The same element is used for
 * on-page display and for both export formats, so all styling is baked into SVG attributes.
 *
 * This module only assembles: the geometry, the fills, the labels and the font helpers each live in
 * their own module, and the public surface is re-exported here so consumers keep importing './render'.
 */

import { shapeOpacity } from '@repo/styles';
import {
    type Pt,
    SVG_NS,
    appendFrame,
    appendSparkles,
    hashNumbers,
    round2,
    smoothNoise,
    svgElement,
} from '@repo/svg';
import type { PyramidModel } from '../model';
import { DEFAULT_LAYER_OPACITY } from '../model';
import { appendAttribution, appendDescriptor } from './caption';
import { effectiveLayerFill, fillDefs } from './fills';
import { edgeGeometry, layerShapePaths } from './geometry';
import { hintPlaceholder, renderLabel } from './labels';
import { type PyramidSheet, layoutSheet } from './layout';
import type { RenderOptions } from './types';

export function renderPyramidSvg(model: PyramidModel, options: RenderOptions = {}): SVGSVGElement {
    const sheet = layoutSheet(model, options);
    const svg = createSvgRoot(sheet);
    appendBackdrop(sheet, svg);
    appendTitle(sheet, svg);
    appendLayers(sheet, svg);
    appendLegend(sheet, svg);
    appendDescriptor(sheet, svg);
    appendAttribution(sheet, svg);
    return svg;
}

function createSvgRoot(sheet: PyramidSheet): SVGSVGElement {
    return svgElement('svg', {
        xmlns: SVG_NS,
        viewBox: `0 0 ${String(sheet.totalWidth)} ${String(sheet.totalHeight)}`,
        width: sheet.totalWidth,
        height: sheet.totalHeight,
        'font-family': sheet.style.typography.fallback,
        role: 'img',
        'aria-label': 'Test pyramid',
    });
}

/**
Everything painted before the pyramid: defs, ground, sparkles and the frame.
*/
function appendBackdrop(sheet: PyramidSheet, svg: SVGSVGElement): void {
    const defs = fillDefs(sheet.style, sheet.palette.ink, sheet.model);
    if (defs !== undefined) {
        svg.append(defs);
    }
    if (sheet.options.isTransparentBackground !== true) {
        svg.append(
            svgElement('rect', {
                x: 0,
                y: 0,
                width: sheet.totalWidth,
                height: sheet.totalHeight,
                fill: sheet.palette.background,
            })
        );
    }
    appendSheetChrome(sheet, svg);
}

/**
Glitter and the wall-art border. The drawing itself is shared (`@repo/svg`); what differs is the
area it covers — this app excludes the export caption band — and the stroke colour.
*/
function appendSheetChrome(sheet: PyramidSheet, svg: SVGSVGElement): void {
    const bounds = { width: sheet.totalWidth, height: sheet.contentHeight };
    appendSparkles(svg, {
        bounds,
        inset: sheet.style.layout.padding,
        salt: sheet.style.jitter.salt,
        sparkles: sheet.style.sparkles,
    });
    appendFrame(svg, { bounds, frame: sheet.style.frame, stroke: sheet.palette.ink });
}

function appendTitle(sheet: PyramidSheet, svg: SVGSVGElement): void {
    // Exports can hide the title; the editing canvas keeps `hasTitle` true, so its placeholder
    // branch stays reachable.
    if (!sheet.hasTitle) {
        return;
    }
    const { model, style, palette, isEditing, titleY, totalWidth } = sheet;
    const titleRole = style.typography.roles.title;
    const title = model.title ?? '';
    if (title === '') {
        if (isEditing) {
            svg.append(
                hintPlaceholder(totalWidth / 2, titleY - 6, 70, palette.hint, {
                    'data-edit-field': 'title',
                })
            );
        }
        return;
    }
    const text = svgElement('text', {
        x: totalWidth / 2,
        y: titleY,
        'text-anchor': 'middle',
        'font-size': titleRole.size,
        'font-weight': titleRole.weight,
        'data-edit-field': 'title',
        fill: palette.title,
        class: isEditing ? 'editable-text' : '',
    });
    text.textContent = title;
    svg.append(text);
}

/**
The three passes over the layers: fills, then every outline, then every label.
*/
function appendLayers(sheet: PyramidSheet, svg: SVGSVGElement): void {
    // One shared sketch pass computes every layer's jittered outline, so adjacent layers
    // agree exactly on the points of their shared edges and corners. The content-aware
    // bandsTop keeps the paths aligned with the sheet layout (compact exports differ).
    const shapePaths = layerShapePaths(sheet.model, sheet.style, sheet.bandsTop);
    appendLayerFills(sheet, svg, shapePaths);
    appendLayerOutlines(sheet, svg, shapePaths);
    appendLayerLabels(sheet, svg);
}

/**
Pass 1: fills. These paths carry interaction and the native tooltip.
*/
function appendLayerFills(sheet: PyramidSheet, svg: SVGSVGElement, shapePaths: string[]): void {
    const { model, style, isDark, isEditing } = sheet;
    for (const [index, layer] of model.layers.entries()) {
        const shape = svgElement('path', {
            d: shapePaths[index],
            'data-layer-index': index,
            class: `layer-fill${isEditing ? ' editable' : ''}`,
            fill: effectiveLayerFill(style, layer, index, isDark),
            'fill-opacity': shapeOpacity(layer, DEFAULT_LAYER_OPACITY),
            'pointer-events': 'all',
        });
        const tip = svgElement('title', {});
        tip.textContent = layer.notes === '' ? layer.label : `${layer.label}\n${layer.notes}`;
        shape.append(tip);
        svg.append(shape);
    }
}

/**
Pass 2: ink/separator outlines on top of ALL fills, so a later fill cannot clip a stroke.
*/
function appendLayerOutlines(sheet: PyramidSheet, svg: SVGSVGElement, shapePaths: string[]): void {
    const { model, style, palette } = sheet;
    const outline = style.stroke.layerOutline;
    for (const index of model.layers.keys()) {
        svg.append(
            svgElement('path', {
                d: shapePaths[index],
                class: 'layer-stroke',
                'data-layer-index': index,
                fill: 'none',
                stroke: outline > 0 ? palette.ink : palette.separator,
                'stroke-width': outline > 0 ? outline : style.stroke.separatorWidth,
                'stroke-linejoin': 'round',
                'stroke-linecap': 'round',
                'pointer-events': 'none',
            })
        );
    }
}

/**
Pass 3: labels on the pyramid's center line; the style decides chip/plate/bubble/halo.
*/
function appendLayerLabels(sheet: PyramidSheet, svg: SVGSVGElement): void {
    const { model, style, palette, isEditing, bandsTop, layerHeight, centerX } = sheet;
    for (const [index, layer] of model.layers.entries()) {
        const yTop = bandsTop + index * layerHeight;
        if (layer.label !== '') {
            renderLabel(svg, {
                style,
                palette,
                layer,
                layerIndex: index,
                centerX,
                textY: yTop + layerHeight / 2 + 7,
                isEditing,
            });
        } else if (isEditing) {
            // Dashed blank-line hint: shows where a label can be added (clickable, no text).
            svg.append(
                hintPlaceholder(centerX, yTop + layerHeight / 2, 30, palette.hint, {
                    'data-layer-index': index,
                    'data-edit-field': 'label',
                })
            );
        }
    }
}

/**
Legend rule, the leader lines and the notes rows.
*/
function appendLegend(sheet: PyramidSheet, svg: SVGSVGElement): void {
    if (!sheet.hasLegend) {
        return;
    }
    appendLegendRule(sheet, svg);
    appendLegendLeaders(sheet, svg);
    appendLegendRows(sheet, svg);
}

function appendLegendRule(sheet: PyramidSheet, svg: SVGSVGElement): void {
    const { style, palette, legendGap, bandsTop, bandsBottom, legendBottom } = sheet;
    if (!style.legendRule) {
        return;
    }
    const ruleX = sheet.legendX - legendGap / 2;
    svg.append(
        svgElement('line', {
            x1: ruleX,
            x2: ruleX,
            y1: bandsTop - 4,
            y2: Math.max(legendBottom, bandsBottom) + 4,
            stroke: palette.ink,
            'stroke-width': 3,
        })
    );
}

/**
Leader lines: short jittered horizontal strokes from each layer's right edge to its notes block —
engineering-drawing callouts (draftsman) / comic pointer lines (toon).
*/
function appendLegendLeaders(sheet: PyramidSheet, svg: SVGSVGElement): void {
    const leaders = sheet.style.legendLeaders;
    if (leaders === undefined) {
        return;
    }
    const { model, style, isDark, layerHeight, bandsTop, legendX, rows } = sheet;
    const amp = Math.min(style.jitter.amplitude, 2.5);
    for (const row of rows) {
        if (row.notesLines.length === 0) {
            continue;
        }
        const bandTop = edgeGeometry(model, row.index, style, bandsTop);
        const bandBottom = edgeGeometry(model, row.index + 1, style, bandsTop);
        const y = row.blockTop + row.blockHeight / 2;
        const yFrac = Math.min(1, Math.max(0, (y - bandTop.y) / layerHeight));
        const edgeX = bandTop.rightX + (bandBottom.rightX - bandTop.rightX) * yFrac;
        const startX = edgeX + 10;
        const endX = legendX - 10;
        if (endX - startX < 10) {
            continue;
        }
        const noise = smoothNoise(hashNumbers([style.jitter.salt, 91, row.index, Math.round(y)]));
        const steps = Math.max(2, Math.round((endX - startX) / style.jitter.segmentLength));
        const pts: Pt[] = [];
        for (let k = 0; k <= steps; k++) {
            const t = k / steps;
            const off = amp * noise(t) * Math.sin(Math.PI * t);
            pts.push({ x: startX + (endX - startX) * t, y: y + off });
        }
        svg.append(
            svgElement('path', {
                d: `M${pts
                    .map((point) => `${String(round2(point.x))},${String(round2(point.y))}`)
                    .join('L')}`,
                fill: 'none',
                stroke: isDark ? leaders.color.dark : leaders.color.light,
                'stroke-width': leaders.width,
                'stroke-linecap': 'round',
                'pointer-events': 'none',
            })
        );
    }
}

function appendLegendRows(sheet: PyramidSheet, svg: SVGSVGElement): void {
    const { style, palette, isEditing, layerHeight, legendWidth, legendX, rows } = sheet;
    const notesRole = style.typography.roles.notes;
    const notesBaseline = Math.round(notesRole.lineHeight * 0.73);
    for (const row of rows) {
        const notesGroup = svgElement('g', {
            'data-layer-index': row.index,
            'data-edit-field': 'notes',
            'data-legend-row': row.index,
            class: isEditing ? 'editable-text' : '',
        });
        // Transparent hit area so even empty notes can be clicked.
        notesGroup.append(
            svgElement('rect', {
                x: legendX - 4,
                y: row.blockTop - 3,
                width: legendWidth,
                height: Math.max(16, row.blockHeight + 6),
                fill: 'transparent',
            })
        );
        if (isEditing && row.notesLines.length === 0) {
            notesGroup.append(
                svgElement('line', {
                    x1: legendX,
                    x2: legendX + 120,
                    y1: row.rowY + layerHeight / 2,
                    y2: row.rowY + layerHeight / 2,
                    stroke: palette.hint,
                    'stroke-width': 1.5,
                    'stroke-dasharray': '4 4',
                    class: 'empty-hint',
                })
            );
        }
        for (const [lineIndex, line] of row.notesLines.entries()) {
            const notes = svgElement('text', {
                x: legendX,
                y: row.blockTop + lineIndex * notesRole.lineHeight + notesBaseline,
                'font-size': notesRole.size,
                'font-weight': notesRole.weight,
                fill: palette.notes,
            });
            notes.textContent = line;
            notesGroup.append(notes);
        }
        svg.append(notesGroup);
    }
}

// The public surface, re-exported so consumers keep importing './render' unchanged.
export { effectiveLayerFill, effectiveLayerGradient, effectiveLayerPattern } from './fills';
export {
    edgeGeometry,
    layerHeightFor,
    layerPolygonPoints,
    layerShapePath,
    layerShapePaths,
    unitFor,
} from './geometry';
export type { RenderOptions } from './types';
