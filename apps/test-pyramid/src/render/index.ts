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

import {
    type Pt,
    SVG_NS,
    mulberry32,
    round2,
    smoothNoise,
    sparkleStar,
    svgElement,
    textWidth,
    wrapToWidth,
} from '@repo/svg';
import { hashNumbers } from '../hash';
import type { PyramidModel } from '../model';
import { classicStyle } from '../styles/classic';
import type { PyramidStyle } from '../styles/types';
import { effectiveLayerFill, fillDefs } from './fills';
import { edgeGeometry, layerHeightFor, layerShapePaths, unitFor } from './geometry';
import { hintPlaceholder, renderLabel } from './labels';
import { fontSpec } from './text';
import type { RenderOptions } from './types';

/**
One legend row: the layer it belongs to, its wrapped notes, and where that block sits.
*/
interface LegendRow {
    readonly index: number;
    readonly layer: PyramidModel['layers'][number];
    readonly notesLines: readonly string[];
    readonly rowY: number;
    readonly blockTop: number;
    readonly blockHeight: number;
}

/**
Everything the section renderers need: the model, the style, and the layout numbers, computed once.
*/
interface PyramidSheet {
    readonly model: PyramidModel;
    readonly style: PyramidStyle;
    readonly palette: PyramidStyle['canvas']['light'];
    readonly options: RenderOptions;
    readonly isDark: boolean;
    readonly isEditing: boolean;
    readonly layerHeight: number;
    readonly hasLegend: boolean;
    readonly legendWidth: number;
    readonly legendGap: number;
    readonly legendX: number;
    readonly legendBottom: number;
    readonly bandsTop: number;
    readonly bandsBottom: number;
    readonly centerX: number;
    readonly totalWidth: number;
    readonly totalHeight: number;
    readonly contentHeight: number;
    readonly titleY: number;
    readonly descriptorTop: number;
    readonly descriptorLines: readonly string[];
    readonly rows: readonly LegendRow[];
}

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

/**
Every number the sheet needs: bands, legend column, descriptor block and the caption band.
*/
function layoutSheet(model: PyramidModel, options: RenderOptions): PyramidSheet {
    const style = options.style ?? classicStyle;
    const isDark = options.isDark === true;
    const isEditing = options.isEditing === true;
    const palette = isDark ? style.canvas.dark : style.canvas.light;
    const { layers, widths } = model;
    const { layout } = style;
    const unit = unitFor(model, style);
    const layerHeight = layerHeightFor(model, style);

    // Exports (non-editing) drop reserved space for content that isn't there — a bare
    // pyramid must not export with huge empty title/descriptor bands or a full-width
    // empty legend column. The editing canvas keeps the full layout: placeholders need
    // the room, and the page must not jump around while the user types.
    const hasTitle = isEditing || (model.title ?? '') !== '';
    const hasLegend = isEditing || layers.some((l) => l.notes !== '');
    // Without a title, keep a symmetric top clearance (one sheet padding) — collapsing it
    // to 0 jams the pyramid's apex against the frame and pulls the labels up with it.
    const titleSpace = hasTitle ? layout.titleSpace : layout.padding;
    const legendWidth = hasLegend ? layout.legendWidth : 0;
    const legendGap = hasLegend ? layout.legendGap : 0;

    const maxUnitWidth = Math.max(1, ...widths);
    const pyramidWidth = maxUnitWidth * unit + 2 * layout.padding;
    const bandsTop = layout.padding + titleSpace;
    const bandsBottom = bandsTop + layers.length * layerHeight;
    const centerX = pyramidWidth / 2;
    const legendX = pyramidWidth + legendGap;

    const rows = layoutLegendRows({ style, layers, layerHeight, bandsTop, legendWidth });
    let legendBottom = 0;
    for (const row of rows) {
        legendBottom = Math.max(legendBottom, row.blockTop + row.blockHeight);
    }
    const totalWidth = pyramidWidth + legendGap + legendWidth + layout.padding;

    // --- Descriptor layout: newlines are explicit breaks, long lines soft-wrap -----------
    const descriptorRole = style.typography.roles.descriptor;
    // descriptorSpace is the gap between the pyramid's bottom edge and the descriptor.
    const descriptorTop = bandsBottom + layout.descriptorSpace;
    const descriptorLines = wrapToWidth(
        model.descriptor ?? '',
        pyramidWidth - 8,
        fontSpec(style, 'descriptor')
    );

    const hasDescriptor = isEditing || (model.descriptor ?? '') !== '';
    // The sheet itself: everything the frame (or the implied box) contains.
    const contentHeight = Math.max(
        // Framed styles need breathing room below the descriptor — text must not touch
        // the border (classic keeps its original 6px margin). Without a descriptor, the
        // sheet ends right below the pyramid.
        hasDescriptor
            ? descriptorTop +
                  Math.max(1, descriptorLines.length) * descriptorRole.lineHeight +
                  (style.frame === 'none' ? 6 : 16)
            : bandsBottom + layout.padding,
        legendBottom + layout.padding
    );
    // The export attribution is a caption BELOW the sheet — outside the box holding the
    // model, title, descriptor and notes — so it gets its own band under the content.
    const attributionBand = options.shouldDrawAttribution === true ? 16 : 0;

    return {
        model,
        style,
        palette,
        options,
        isDark,
        isEditing,
        layerHeight,
        hasLegend,
        legendWidth,
        legendGap,
        legendX,
        legendBottom,
        bandsTop,
        bandsBottom,
        centerX,
        totalWidth,
        totalHeight: contentHeight + attributionBand,
        contentHeight,
        titleY: layout.padding + Math.round(layout.titleSpace * 0.625),
        descriptorTop,
        descriptorLines,
        rows,
    };
}

interface LegendRowInputs {
    readonly style: PyramidStyle;
    readonly layers: PyramidModel['layers'];
    readonly layerHeight: number;
    readonly bandsTop: number;
    readonly legendWidth: number;
}

/**
Wrap each layer's notes and centre the block in that layer's band.
*/
function layoutLegendRows(inputs: LegendRowInputs): LegendRow[] {
    const { style, layers, layerHeight, bandsTop, legendWidth } = inputs;
    const notesRole = style.typography.roles.notes;
    return layers.map((layer, index) => {
        // 3% safety factor: canvas measureText can run slightly narrower than SVG text
        // rendering (hinting/kerning), which would otherwise let a line poke past the
        // column edge and out of the viewBox.
        const notesLines = wrapToWidth(
            layer.notes,
            (legendWidth - 8) * 0.97,
            fontSpec(style, 'notes')
        );
        const blockHeight = notesLines.length * notesRole.lineHeight;
        const rowY = bandsTop + index * layerHeight;
        const blockTop = Math.max(rowY + 2, rowY + (layerHeight - blockHeight) / 2);
        return { index, layer, notesLines, rowY, blockTop, blockHeight };
    });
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
    appendSparkles(sheet, svg);
    appendFrame(sheet, svg);
}

/**
Glitter under everything, deterministic per model+style.
*/
function appendSparkles(sheet: PyramidSheet, svg: SVGSVGElement): void {
    const { sparkles } = sheet.style;
    if (sparkles === undefined) {
        return;
    }
    const { totalWidth, contentHeight } = sheet;
    const inset = sheet.style.layout.padding;
    const { count, colors, opacity, minSize, maxSize } = sparkles;
    const rand = mulberry32(
        hashNumbers([sheet.style.jitter.salt + 991, count, totalWidth, contentHeight])
    );
    for (let index = 0; index < count; index++) {
        const x = inset + rand() * Math.max(1, totalWidth - 2 * inset);
        const y = inset + rand() * Math.max(1, contentHeight - 2 * inset);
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
Wall-art border around the sheet — not the caption band.
*/
function appendFrame(sheet: PyramidSheet, svg: SVGSVGElement): void {
    const { style, palette, totalWidth, contentHeight } = sheet;
    if (style.frame === 'none') {
        return;
    }
    svg.append(
        svgElement('rect', {
            x: 4,
            y: 4,
            width: totalWidth - 8,
            height: contentHeight - 8,
            fill: 'none',
            stroke: palette.ink,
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
            width: totalWidth - 16,
            height: contentHeight - 16,
            fill: 'none',
            stroke: palette.ink,
            'stroke-width': 0.75,
        })
    );
}

function appendTitle(sheet: PyramidSheet, svg: SVGSVGElement): void {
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

function appendDescriptor(sheet: PyramidSheet, svg: SVGSVGElement): void {
    const { style, palette, isEditing, totalWidth, descriptorTop, descriptorLines } = sheet;
    if (descriptorLines.length === 0) {
        if (isEditing) {
            svg.append(
                hintPlaceholder(totalWidth / 2, descriptorTop + 9, 60, palette.hint, {
                    'data-edit-field': 'descriptor',
                })
            );
        }
        return;
    }
    const descriptorRole = style.typography.roles.descriptor;
    // The block is centered under the pyramid, but its lines are left-aligned.
    const descriptorFont = fontSpec(style, 'descriptor');
    const blockWidth = Math.max(...descriptorLines.map((line) => textWidth(line, descriptorFont)));
    const blockX = (totalWidth - blockWidth) / 2;
    const descriptorBaseline = Math.round(descriptorRole.lineHeight * 0.71);
    // Wrapped in a group so the whole multi-line block is one clickable edit target.
    const group = svgElement('g', {
        'data-edit-field': 'descriptor',
        class: isEditing ? 'editable-text' : '',
    });
    // Transparent hit area covering every line, so even blank lines stay clickable.
    group.append(
        svgElement('rect', {
            x: blockX - 8,
            y: descriptorTop - 3,
            width: blockWidth + 16,
            height: descriptorLines.length * descriptorRole.lineHeight + 6,
            fill: 'transparent',
        })
    );
    for (const [lineIndex, line] of descriptorLines.entries()) {
        const text = svgElement('text', {
            x: blockX,
            y: descriptorTop + lineIndex * descriptorRole.lineHeight + descriptorBaseline,
            'text-anchor': 'start',
            'font-size': descriptorRole.size,
            'font-weight': descriptorRole.weight,
            fill: palette.notes,
        });
        text.textContent = line;
        group.append(text);
    }
    svg.append(group);
}

/**
Caption below the framed sheet — exports only.
*/
function appendAttribution(sheet: PyramidSheet, svg: SVGSVGElement): void {
    if (sheet.options.shouldDrawAttribution !== true) {
        return;
    }
    const { style, palette, totalWidth, contentHeight } = sheet;
    const role = style.typography.roles.attribution;
    const text = svgElement('text', {
        x: totalWidth - 4,
        y: contentHeight + 10,
        'text-anchor': 'end',
        'font-size': role.size,
        'font-weight': role.weight,
        fill: palette.hint,
    });
    text.textContent = 'https://share.lakitna.nl/test-pyramid-builder';
    svg.append(text);
}

// The public surface, re-exported so consumers keep importing './render' unchanged.
export { serializeSvg } from '@repo/svg';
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
