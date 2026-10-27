/**
Label drawing: the in-plot curve labels, and the dashed placeholders shown for empty fields while
editing. `renderCurveLabel` is the one place a label's box, text and halo are drawn.
*/

import { round2 as round, svgElement, textElement, textWidth } from '@repo/svg';
import type { CanvasPalette } from '../styles/types';
import { fontSpec } from './text';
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
export function hintLine(rule: HintRule, palette: CanvasPalette): SVGLineElement {
    const { x1, y1, x2, y2 } = rule;
    return svgElement('line', {
        x1: round(x1),
        y1: round(y1),
        x2: round(x2),
        y2: round(y2),
        stroke: palette.hint,
        'stroke-width': 1.5,
        'stroke-dasharray': '5 4',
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
export function dashedHintLine(hint: HorizontalHint, palette: CanvasPalette): SVGLineElement {
    return hintLine({ x1: hint.x1, y1: hint.y, x2: hint.x2, y2: hint.y }, palette);
}

/**
 * Dashed blank-line placeholder for an empty editable field (edit mode only — exports never
 * show hints). The group carries the field's data-edit attributes and holds a transparent hit
 * rect sized to the visual hint, so the click target matches what the user sees.
 */
export function hintPlaceholder(
    cx: number,
    y: number,
    halfWidth: number,
    palette: CanvasPalette,
    attributes: Record<string, string | number>
): SVGGElement {
    const group = svgElement('g', { ...attributes, class: 'empty-hint' });
    group.append(
        svgElement('rect', {
            x: round(cx - halfWidth),
            y: round(y - 13),
            width: round(halfWidth * 2),
            height: 26,
            fill: 'transparent',
            'pointer-events': 'all',
        })
    );
    group.append(hintLine({ x1: cx - halfWidth, y1: y, x2: cx + halfWidth, y2: y }, palette));
    return group;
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
    const t = style.label;
    const role = style.typography.roles.curveLabel;
    const fieldAttributes = { 'data-curve-index': index, 'data-edit-field': 'curve-label' };

    if (t.mode === 'plain-halo') {
        // Ink text with a ground-colored halo (paint-order) instead of a box.
        container.append(
            textElement(label, {
                x: round(cx),
                y: round(textY),
                'text-anchor': 'middle',
                'font-size': role.size,
                'font-weight': role.weight,
                fill: palette.curveLabel,
                stroke: palette.curveLabelHalo,
                'stroke-width': Math.max(3, t.haloWidth),
                'paint-order': 'stroke',
                'stroke-linejoin': 'round',
                ...fieldAttributes,
            })
        );
        return;
    }

    const boxWidth = textWidth(label, fontSpec(style, 'curveLabel')) + t.padX * 2;
    const boxX = cx - boxWidth / 2;
    const boxY = textY - (t.height - 10);
    if (t.shadowOffset > 0) {
        container.append(
            svgElement('rect', {
                x: round(boxX + t.shadowOffset),
                y: round(boxY + t.shadowOffset),
                width: round(boxWidth),
                height: t.height,
                rx: t.rx,
                fill: palette.ink,
                'pointer-events': 'none',
            })
        );
    }
    container.append(
        svgElement('rect', {
            x: round(boxX),
            y: round(boxY),
            width: round(boxWidth),
            height: t.height,
            rx: t.rx,
            'data-label-chip': index,
            fill: palette.chip,
            stroke: t.mode === 'chip' ? palette.chipStroke : palette.ink,
            'stroke-width': t.borderWidth,
            'pointer-events': 'none',
        })
    );
    container.append(
        textElement(label, {
            x: round(cx),
            y: round(textY),
            'text-anchor': 'middle',
            'font-size': role.size,
            'font-weight': role.weight,
            fill: palette.chipText,
            ...fieldAttributes,
        })
    );
}
