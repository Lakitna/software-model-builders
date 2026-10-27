/**
 * Label drawing for the pyramid: the layer labels and the dashed placeholders shown for empty
 * fields while editing.
 *
 * The drawing itself — halo, shadow, box, centred text — is shared with the graph (`@repo/svg`);
 * what stays here is which role, which palette slice and which `data-*` attributes this builder
 * uses, and the fact that it does not round its coordinates.
 */

import { createHintPlaceholder, drawLabel, type HintPlaceholderOptions } from '@repo/svg';

import type { GeneratorLayer } from '../model';
import type { PyramidStyle } from '../styles/types';

/**
 * Dashed blank-line placeholder wrapped in a group with a transparent hit rect, so the click target
 * matches the visual placeholder instead of the 1.5px line itself.
 */
export function hintPlaceholder(
    centerX: number,
    y: number,
    halfWidth: number,
    hintColor: string,
    attributes: Record<string, string | number>
): SVGGElement {
    const options: HintPlaceholderOptions = {
        centerX,
        y,
        halfWidth,
        color: hintColor,
        className: 'editable-text empty-hint',
        attributes,
    };
    return createHintPlaceholder(options);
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
    drawLabel(svg, {
        text: layer.label,
        centerX,
        textY,
        role: style.typography.roles.label,
        fallback: style.typography.fallback,
        treatment: style.label,
        colors: {
            haloText: palette.title,
            halo: palette.background,
            chip: palette.chip,
            chipStroke: palette.chipStroke,
            chipText: palette.chipText,
            ink: palette.ink,
        },
        textAttributes: {
            'data-layer-index': layerIndex,
            'data-edit-field': 'label',
            class: isEditing ? 'editable-text' : '',
        },
        boxAttributes: { 'data-label-chip': layerIndex },
    });
}
