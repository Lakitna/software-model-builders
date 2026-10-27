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
import { fontSpec } from './text';
import type { RenderOptions } from './types';
import { effectiveLayerFill, fillDefs } from './fills';
import { edgeGeometry, layerHeightFor, layerShapePaths, unitFor } from './geometry';
import { hintPlaceholder, renderLabel } from './labels';

export function renderPyramidSvg(model: PyramidModel, options: RenderOptions = {}): SVGSVGElement {
    const style = options.style ?? classicStyle;
    const isDark = options.isDark === true;
    const palette = isDark ? style.canvas.dark : style.canvas.light;
    const { layers, widths } = model;
    const title = model.title ?? '';
    const descriptor = model.descriptor ?? '';
    const isEditing = options.isEditing === true;
    const { layout } = style;
    const unit = unitFor(model, style);
    const layerHeight = layerHeightFor(model, style);

    // Exports (non-editing) drop reserved space for content that isn't there — a bare
    // pyramid must not export with huge empty title/descriptor bands or a full-width
    // empty legend column. The editing canvas keeps the full layout: placeholders need
    // the room, and the page must not jump around while the user types.
    const hasTitle = isEditing || title !== '';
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

    // --- Legend layout: notes only, centered in the layer's band -----------
    const notesRole = style.typography.roles.notes;
    const notesBaseline = Math.round(notesRole.lineHeight * 0.73);
    const rowLayouts = layers.map((layer, index) => {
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
    let legendBottom = 0;

    for (const row of rowLayouts) {
        legendBottom = Math.max(legendBottom, row.blockTop + row.blockHeight);
    }
    const totalWidth = pyramidWidth + legendGap + legendWidth + layout.padding;

    // --- Descriptor layout: newlines are explicit breaks, long lines soft-wrap -----------
    const descriptorRole = style.typography.roles.descriptor;
    // descriptorSpace is the gap between the pyramid's bottom edge and the descriptor.
    const descriptorTop = bandsBottom + layout.descriptorSpace;
    const descriptorLines = wrapToWidth(
        descriptor,
        pyramidWidth - 8,
        fontSpec(style, 'descriptor')
    );

    const hasDescriptor = isEditing || descriptor !== '';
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
    const totalHeight = contentHeight + attributionBand;

    const svg = svgElement('svg', {
        xmlns: SVG_NS,
        viewBox: `0 0 ${String(totalWidth)} ${String(totalHeight)}`,
        width: totalWidth,
        height: totalHeight,
        'font-family': style.typography.fallback,
        role: 'img',
        'aria-label': 'Test pyramid',
    });

    const defs = fillDefs(style, palette.ink, model);
    if (defs !== undefined) {
        svg.append(defs);
    }

    if (options.isTransparentBackground !== true) {
        svg.append(
            svgElement('rect', {
                x: 0,
                y: 0,
                width: totalWidth,
                height: totalHeight,
                fill: palette.background,
            })
        );
    }

    // --- Sparkles (glitter under everything, deterministic per model+style) ----
    if (style.sparkles) {
        const { count, colors, opacity, minSize, maxSize } = style.sparkles;
        const rand = mulberry32(
            hashNumbers([style.jitter.salt + 991, count, totalWidth, contentHeight])
        );
        const inset = layout.padding;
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

    // --- Frame (wall-art border, around the sheet — not the caption band) ----
    if (style.frame !== 'none') {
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
        if (style.frame === 'double') {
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
    }

    // --- Title (above the pyramid) ------------------------------------------
    const titleRole = style.typography.roles.title;
    const titleY = layout.padding + Math.round(layout.titleSpace * 0.625);
    if (title !== '') {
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
    } else if (isEditing) {
        svg.append(
            hintPlaceholder(totalWidth / 2, titleY - 6, 70, palette.hint, {
                'data-edit-field': 'title',
            })
        );
    }

    // --- Pyramid layers ---------------------------------------------------
    // One shared sketch pass computes every layer's jittered outline, so adjacent layers
    // agree exactly on the points of their shared edges and corners. The content-aware
    // bandsTop keeps the paths aligned with the sheet layout (compact exports differ).
    const shapePaths = layerShapePaths(model, style, bandsTop);

    // Pass 1: fills. These paths carry interaction (pointer-events 'all' makes even
    // unfilled 'none'-pattern layers clickable) and the native tooltip.
    for (const [index, layer] of layers.entries()) {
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

    // Pass 2: ink/separator outlines on top of ALL fills. Drawing them after every fill
    // means a later layer's fill can never clip an earlier layer's stroke, and round caps
    // close the corner notches between consecutive silhouette segments (no "double line").
    const outline = style.stroke.layerOutline;
    for (const index of layers.keys()) {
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

    // Pass 3: labels sit on the pyramid's center line; the style decides chip/plate/bubble/halo.
    for (const [index, layer] of layers.entries()) {
        const yTop = bandsTop + index * layerHeight;
        if (layer.label !== '') {
            renderLabel(
                svg,
                style,
                palette,
                layer,
                index,
                centerX,
                yTop + layerHeight / 2 + 7,
                isEditing
            );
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

    // --- Legend (notes aligned to the layer bands) ---------------------------
    const legendX = pyramidWidth + legendGap;
    if (hasLegend && style.legendRule) {
        const ruleX = pyramidWidth + legendGap / 2;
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
    // Leader lines: short jittered horizontal strokes from each layer's right edge to its
    // notes block — engineering-drawing callouts (draftsman) / comic pointer lines (toon).
    if (hasLegend && style.legendLeaders !== undefined) {
        const amp = Math.min(style.jitter.amplitude, 2.5);
        for (const row of rowLayouts) {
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
            const noise = smoothNoise(
                hashNumbers([style.jitter.salt, 91, row.index, Math.round(y)])
            );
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
                    stroke: isDark
                        ? style.legendLeaders.color.dark
                        : style.legendLeaders.color.light,
                    'stroke-width': style.legendLeaders.width,
                    'stroke-linecap': 'round',
                    'pointer-events': 'none',
                })
            );
        }
    }
    for (const row of rowLayouts) {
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

    // --- Descriptor (below the pyramid) --------------------------------------
    if (descriptorLines.length > 0) {
        // The block is centered under the pyramid, but its lines are left-aligned.
        const descriptorFont = fontSpec(style, 'descriptor');
        const blockWidth = Math.max(
            ...descriptorLines.map((line) => textWidth(line, descriptorFont))
        );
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
    } else if (isEditing) {
        svg.append(
            hintPlaceholder(totalWidth / 2, descriptorTop + 9, 60, palette.hint, {
                'data-edit-field': 'descriptor',
            })
        );
    }

    // --- Attribution (exports only) — caption below the framed sheet ---------
    if (options.shouldDrawAttribution === true) {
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

    return svg;
}

// The public surface, re-exported so consumers keep importing './render' unchanged.
export type { RenderOptions } from './types';
export {
    edgeGeometry,
    layerHeightFor,
    layerPolygonPoints,
    layerShapePath,
    layerShapePaths,
    unitFor,
} from './geometry';
export { effectiveLayerFill, effectiveLayerGradient, effectiveLayerPattern } from './fills';
export { serializeSvg } from '@repo/svg';
