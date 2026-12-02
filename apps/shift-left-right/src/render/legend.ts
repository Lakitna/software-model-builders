/**
The legend: one editable block per curve, below the plot.

Rows are laid out in DISPLAY order — the front-most curve (last in the model) sits on top — and each
block carries its swatch, label and notes, plus the drag handle and remove badge while editing. When
an export drops the legend, `geom.legendRows` is empty and this paints nothing.
*/

import { shapeOpacity } from '@repo/styles';
import { styleFontStack as fontStack, round2 as round, svgElement, textElement } from '@repo/svg';

import { removeBadge } from '../dom';
import type { GraphModel } from '../model';
import { DEFAULT_OPACITY, MAX_CURVES } from '../model';
import { effectiveCurveFill } from './fills';
import { dashedHintLine } from './labels';
import type { GraphGeom, RenderOptions } from './types';

export function renderLegend(
    svg: SVGSVGElement,
    model: GraphModel,
    options: RenderOptions,
    geom: GraphGeom
): void {
    const { style } = geom;
    const { palette } = geom;
    const R = style.typography.roles;
    const L = style.layout;

    // Legend below: one editable block per curve (first line = label, rest = notes). Rows are
    // displayed in REVERSE paint order: the front-most curve (last in the model) sits on top.
    // When an export drops the legend, geom.legendRows is empty and this loop paints nothing.
    const legendGroup = svgElement('g', { class: 'legend' });
    const labelLineH = R.legendLabel.size + 6;
    const noteLineH = R.legendNote.lineHeight;
    const displayOrder = model.curves.keys().toArray().toReversed();
    for (const [slot, row] of geom.legendRows.entries()) {
        const curveIndex = displayOrder[slot];
        const curve = model.curves[curveIndex];
        const swatchX = geom.legendX + L.legendRemoveZone;
        const textX = swatchX + L.legendSwatch + L.legendSwatchGap;
        const rowHeight = row.height - L.legendRowGap;
        const block = svgElement('g', {
            class: 'legend-block',
            'data-edit-field': 'legend-block',
            'data-curve-index': curveIndex,
        });
        block.append(
            svgElement('rect', {
                x: round(geom.legendX),
                y: round(row.top),
                width: round(
                    L.legendRemoveZone + L.legendSwatch + L.legendSwatchGap + geom.legendWidth
                ),
                height: round(rowHeight),
                fill: 'transparent',
                'pointer-events': 'all',
            })
        );
        // Hover-revealed affordances left of the color swatch (editor only): a drag handle that
        // reorders the curve's layer, and a ✕ that removes it.
        if (options.isEditing === true) {
            const rowMidY = row.top + L.legendSwatch / 2;
            const handle = svgElement('g', { class: 'legend-drag', 'data-curve-drag': curveIndex });
            handle.append(
                svgElement('rect', {
                    x: round(geom.legendX),
                    y: round(row.top),
                    width: 18,
                    height: round(L.legendSwatch),
                    fill: 'transparent',
                })
            );
            for (const dotX of [geom.legendX + 5, geom.legendX + 13]) {
                for (const dotY of [rowMidY - 4, rowMidY, rowMidY + 4]) {
                    handle.append(
                        svgElement('circle', {
                            cx: round(dotX),
                            cy: round(dotY),
                            r: 1.6,
                            fill: palette.legendMuted,
                        })
                    );
                }
            }
            block.append(handle);

            block.append(
                removeBadge({
                    cx: geom.legendX + 30,
                    cy: rowMidY,
                    radius: 8,
                    fontSize: 10,
                    textOffset: 4,
                    palette,
                    attributes: { class: 'legend-remove', 'data-curve-remove': curveIndex },
                })
            );
        }
        // Hoisted so the swatch markup does not nest three calls deep; a swatch stays readable
        // even for a very translucent curve.
        const swatchOpacity = Math.max(0.85, shapeOpacity(curve, DEFAULT_OPACITY));
        block.append(
            svgElement('rect', {
                x: round(swatchX),
                y: round(row.top),
                width: L.legendSwatch,
                height: L.legendSwatch,
                rx: 3,
                // The swatch wears the curve's real paint — a colour, the hatch def or the gradient
                // def — so the legend and the toolbar trigger show the same thing.
                fill: effectiveCurveFill(style, curve, curveIndex, geom.isDark),
                'fill-opacity': swatchOpacity,
                stroke: palette.legendSwatchStroke,
                'stroke-width': 1,
                class: 'legend-swatch',
                'data-swatch-index': curveIndex,
                'pointer-events': options.isEditing === true ? 'all' : 'none',
            })
        );
        if (row.label !== '') {
            block.append(
                textElement(row.label, {
                    x: round(textX),
                    y: round(row.top + R.legendLabel.size),
                    fill: palette.legendText,
                    'font-size': R.legendLabel.size,
                    'font-weight': R.legendLabel.weight,
                    'font-family': fontStack(style, 'legendLabel'),
                    'pointer-events': 'none',
                })
            );
        } else if (options.isEditing === true) {
            block.append(
                dashedHintLine({ x1: textX, x2: textX + 120, y: row.top + labelLineH - 6 }, palette)
            );
        }
        // Notes get no placeholder: the wrapped note lines would otherwise show a long dash rule.
        if (row.noteLines.length > 0) {
            for (const [index, line] of row.noteLines.entries()) {
                block.append(
                    textElement(line, {
                        x: round(textX),
                        y: round(row.top + labelLineH + index * noteLineH + R.legendNote.size),
                        fill: palette.legendMuted,
                        'font-size': R.legendNote.size,
                        'font-weight': R.legendNote.weight,
                        'font-family': fontStack(style, 'legendNote'),
                        'pointer-events': 'none',
                    })
                );
            }
        }
        legendGroup.append(block);
    }

    // WYSIWYG "add curve": a dashed placeholder row at the bottom of the legend, in place of the
    // old toolbar button. Clicking it appends a curve and immediately selects its label for typing.
    if (options.isEditing === true && model.curves.length < MAX_CURVES) {
        const placeholderRow = svgElement('g', { class: 'legend-add', 'data-curve-add': 1 });
        const textX = geom.legendX + L.legendRemoveZone;
        placeholderRow.append(
            svgElement('rect', {
                x: round(geom.legendX),
                y: round(geom.legendBottom),
                width: round(
                    L.legendRemoveZone + L.legendSwatch + L.legendSwatchGap + geom.legendWidth
                ),
                height: round(labelLineH + noteLineH + 8),
                fill: 'transparent',
                'pointer-events': 'all',
            })
        );
        placeholderRow.append(
            textElement('+ Add curve', {
                x: round(textX),
                y: round(geom.legendBottom + R.legendLabel.size - 2),
                fill: palette.legendMuted,
                'font-size': R.legendLabel.size,
                'font-weight': R.legendNote.weight,
                'font-family': fontStack(style, 'legendLabel'),
                'pointer-events': 'none',
            })
        );
        legendGroup.append(placeholderRow);
    }

    svg.append(legendGroup);

    // Attribution (exports only): right-aligned in the strip below the frame's bottom border.
    if (options.shouldDrawAttribution === true) {
        svg.append(
            textElement('https://share.lakitna.nl/shift-left-right-builder', {
                x: round(geom.width),
                y: round(geom.frameBottom + 12),
                'text-anchor': 'end',
                fill: palette.tickLabel,
                'font-size': 10,
                'font-family': style.typography.fallback,
            })
        );
    }
}
