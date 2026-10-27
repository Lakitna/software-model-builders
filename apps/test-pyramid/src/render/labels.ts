/**
Label drawing: the layer labels and the dashed placeholders shown for empty fields while editing.
`renderLabel` is the one place a label's box, text and halo are drawn.
*/

import { svgElement, textWidth } from '@repo/svg';
import type { GeneratorLayer } from '../model';
import type { PyramidStyle } from '../styles/types';
import { fontSpec } from './text';

/**
 * Dashed blank-line placeholder wrapped in a group with a transparent hit rect, so the
 * click target matches the visual placeholder instead of the 1.5px line itself.
 */
export function hintPlaceholder(
    centerX: number,
    y: number,
    halfWidth: number,
    hintColor: string,
    attributes: Record<string, string | number>
): SVGGElement {
    const group = svgElement('g', { ...attributes, class: 'editable-text empty-hint' });
    group.append(
        svgElement('rect', {
            x: centerX - halfWidth - 8,
            y: y - 12,
            width: (halfWidth + 8) * 2,
            height: 24,
            fill: 'transparent',
        })
    );
    group.append(
        svgElement('line', {
            x1: centerX - halfWidth,
            x2: centerX + halfWidth,
            y1: y,
            y2: y,
            stroke: hintColor,
            'stroke-width': 1.5,
            'stroke-dasharray': '4 4',
        })
    );
    return group;
}

/**
Everything the layer label needs: the style, its palette, the layer and where to draw it.
*/
export interface LayerLabelOptions {
    readonly style: PyramidStyle;
    readonly palette: PyramidStyle['canvas']['light'];
    readonly layer: GeneratorLayer;
    readonly layerIndex: number;
    readonly centerX: number;
    readonly textY: number;
    readonly isEditing: boolean;
}

/**
Draw the layer label according to the style's label treatment.
*/
export function renderLabel(svg: SVGSVGElement, options: LayerLabelOptions): void {
    const { style, palette, layer, layerIndex, centerX, textY, isEditing } = options;
    const role = style.typography.roles.label;
    const t = style.label;

    if (t.mode === 'plain-halo') {
        // Ink text with a ground-colored halo (paint-order) instead of a box.
        const text = svgElement('text', {
            x: centerX,
            y: textY,
            'text-anchor': 'middle',
            'font-size': role.size,
            'font-weight': role.weight,
            'data-layer-index': layerIndex,
            'data-edit-field': 'label',
            fill: palette.title,
            stroke: palette.background,
            'stroke-width': t.haloWidth,
            'paint-order': 'stroke',
            'stroke-linejoin': 'round',
            class: isEditing ? 'editable-text' : '',
        });
        text.textContent = layer.label;
        svg.append(text);
        return;
    }

    const chipWidth = textWidth(layer.label, fontSpec(style, 'label')) + t.padX * 2;
    const chipX = centerX - chipWidth / 2;
    const chipY = textY - (t.height - 10);

    if (t.shadowOffset > 0) {
        svg.append(
            svgElement('rect', {
                x: chipX + t.shadowOffset,
                y: chipY + t.shadowOffset,
                width: chipWidth,
                height: t.height,
                rx: t.rx,
                fill: palette.ink,
                'pointer-events': 'none',
            })
        );
    }
    svg.append(
        svgElement('rect', {
            x: chipX,
            y: chipY,
            width: chipWidth,
            height: t.height,
            rx: t.rx,
            'data-label-chip': layerIndex,
            fill: palette.chip,
            stroke: t.mode === 'chip' ? palette.chipStroke : palette.ink,
            'stroke-width': t.borderWidth,
            'pointer-events': 'none',
        })
    );
    const text = svgElement('text', {
        x: centerX,
        y: textY,
        'text-anchor': 'middle',
        'font-size': role.size,
        'font-weight': role.weight,
        'data-layer-index': layerIndex,
        'data-edit-field': 'label',
        fill: palette.chipText,
        class: isEditing ? 'editable-text' : '',
    });
    text.textContent = layer.label;
    svg.append(text);
}
