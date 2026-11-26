/**
 * The descriptor block and the export caption, painted below the pyramid.
 *
 * Split out of `render/index.ts` so that file stays under the size budget; this is a pure move.
 */

import { styleFontSpec as fontSpec, svgElement, textWidth } from '@repo/svg';
import { hintPlaceholder } from './labels';
import type { PyramidSheet } from './layout';

export function appendDescriptor(sheet: PyramidSheet, svg: SVGSVGElement): void {
    // Exports can hide the descriptor; the editing canvas keeps `hasDescriptor` true, so its
    // placeholder branch stays reachable.
    if (!sheet.hasDescriptor) {
        return;
    }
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
export function appendAttribution(sheet: PyramidSheet, svg: SVGSVGElement): void {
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
