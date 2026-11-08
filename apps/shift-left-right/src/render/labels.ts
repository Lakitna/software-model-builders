/**
 * Label drawing for the graph: the in-plot curve labels, and the dashed placeholders shown for
 * empty fields while editing.
 *
 * The drawing itself — halo, shadow, box, centred text — is shared with the pyramid (`@repo/svg`);
 * what stays here is which role and palette slice this builder uses, its `data-*` attributes, and
 * that it rounds its coordinates to two decimals.
 */

import {
    createHintPlaceholder,
    drawLabel,
    type HintPlaceholderOptions,
    round2 as round,
    svgElement,
} from '@repo/svg';

import type { PlotCanvasTokens } from '@repo/styles';
import type { GraphGeom } from './types';

/**
A dashed hint rule in px: the two endpoints it runs between.
*/
export interface HintRule {
    readonly x1: number;
    readonly y1: number;
    readonly x2: number;
    readonly y2: number;
}

/**
A dashed rule used as the "click to edit" placeholder for an empty field.
*/
export function hintLine(rule: HintRule, palette: PlotCanvasTokens): SVGLineElement {
    const { x1, y1, x2, y2 } = rule;
    return svgElement('line', {
        x1: round(x1),
        y1: round(y1),
        x2: round(x2),
        y2: round(y2),
        stroke: palette.hint,
        'stroke-width': 1.5,
        'stroke-dasharray': '4 4',
        'pointer-events': 'none',
    });
}

/**
A horizontal hint rule: from `x1` to `x2`, at `y`.
*/
export interface HorizontalHint {
    readonly x1: number;
    readonly x2: number;
    readonly y: number;
}

/**
Bare dashed horizontal hint line for empty fields inside an already-clickable group.
*/
export function dashedHintLine(hint: HorizontalHint, palette: PlotCanvasTokens): SVGLineElement {
    return hintLine({ x1: hint.x1, y1: hint.y, x2: hint.x2, y2: hint.y }, palette);
}

/**
 * Dashed blank-line placeholder for an empty editable field (edit mode only — exports never show
 * hints). The group carries the field's data-edit attributes and holds a transparent hit rect sized
 * to the visual hint, so the click target matches what the user sees.
 */
export function hintPlaceholder(
    cx: number,
    y: number,
    halfWidth: number,
    palette: PlotCanvasTokens,
    attributes: Record<string, string | number>
): SVGGElement {
    const options: HintPlaceholderOptions = {
        centerX: cx,
        y,
        halfWidth,
        color: palette.hint,
        className: 'empty-hint',
        attributes,
        round,
    };
    return createHintPlaceholder(options);
}

/**
What the in-plot curve label needs: the layout it sits in, its text and its anchor point.
*/
export interface CurveLabelOptions {
    readonly geom: GraphGeom;
    readonly label: string;
    readonly index: number;
    readonly cx: number;
    readonly textY: number;
}

/**
Draw the in-plot curve label according to the style's label treatment.
*/
export function renderCurveLabel(container: SVGElement, options: CurveLabelOptions): void {
    const { geom, label, index, cx, textY } = options;
    const { style, palette } = geom;
    drawLabel(container, {
        text: label,
        centerX: cx,
        textY,
        role: style.typography.roles.curveLabel,
        fallback: style.typography.fallback,
        treatment: style.label,
        colors: {
            haloText: palette.curveLabel,
            halo: palette.curveLabelHalo,
            chip: palette.chip,
            chipStroke: palette.chipStroke,
            chipText: palette.chipText,
            ink: palette.ink,
        },
        textAttributes: { 'data-curve-index': index, 'data-edit-field': 'curve-label' },
        boxAttributes: { 'data-label-chip': index },
        round,
    });
}
