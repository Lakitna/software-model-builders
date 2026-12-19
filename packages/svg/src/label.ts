/**
 * Label and empty-field placeholder drawing, shared by every renderer.
 *
 * `drawLabel` is the one place a label's box, text and halo are drawn. Two treatments exist:
 * `plain-halo` (ground-coloured stroke behind the glyphs, no box) and everything else (an optional
 * sticker shadow, a rounded box, then centred text).
 *
 * `drawHintPlaceholder` is the dashed "click to edit" rule for an empty field, wrapped in a
 * transparent hit rect so the click target matches what the user sees rather than the 1.5px line.
 *
 * Neither function invents coordinates: the builder supplies the style role, the treatment, the
 * palette slice in play, and the `data-*` attributes its editor hit-tests on. Rounding is an option
 * because one builder rounds its output and the other does not — quietly rounding both would move
 * committed baselines.
 */

import type { StyleLabelTreatment } from '@repo/styles';

import { svgElement, textElement } from './svg';
import { type FontRole, fontSpec, fontStack, textWidth } from './text';

function identity(value: number): number {
    return value;
}

function withAttributes(
    base: Record<string, string | number>,
    ...extensions: readonly Record<string, string | number>[]
): Record<string, string | number> {
    for (const extension of extensions) {
        Object.assign(base, extension);
    }
    return base;
}

export interface LabelColors {
    /**
    Text colour for the `plain-halo` treatment.
    */
    readonly haloText: string;
    /**
    The ground colour painted around halo'd text, so it stays legible over busy fills.
    */
    readonly halo: string;
    readonly chip: string;
    readonly chipStroke: string;
    readonly chipText: string;
    /**
    Ink: the sticker shadow, and the outline of boxes that are not `chip`-styled.
    */
    readonly ink: string;
}

export interface LabelOptions {
    readonly text: string;
    readonly centerX: number;
    readonly textY: number;
    /**
    The style role the label is set in.
    */
    readonly role: FontRole;
    /**
    The style's fallback stack, appended to the role's family for measurement.
    */
    readonly fallback: string;
    readonly treatment: StyleLabelTreatment;
    readonly colors: LabelColors;
    /**
    Attributes for the label text — this is the editor's `data-*` hit-testing contract.
    */
    readonly textAttributes: Record<string, string | number>;
    /**
    Attributes for the box, typically `data-label-chip`.
    */
    readonly boxAttributes: Record<string, string | number>;
    round?: (value: number) => number;
}

/**
Draw a label according to the style's label treatment.
*/
export function drawLabel(container: SVGElement, options: LabelOptions): void {
    const { text, centerX, textY, role, fallback, treatment, colors } = options;
    const { textAttributes, boxAttributes } = options;
    const round = options.round ?? identity;
    // The label names its face in the file: an exported SVG has no page to inherit from, so a
    // `<text>` that leaves `font-family` unset reaches every viewer in the reader's serif.
    const family = fontStack(role, fallback);

    if (treatment.mode === 'plain-halo') {
        // Ink text with a ground-coloured halo instead of a box. The floor of 3px keeps a thin or
        // unset halo from vanishing against the text it is meant to separate.
        const haloAttributes = withAttributes(
            {
                x: round(centerX),
                y: round(textY),
                'text-anchor': 'middle',
                'font-family': family,
                'font-size': role.size,
                'font-weight': role.weight,
                fill: colors.haloText,
                stroke: colors.halo,
                'stroke-width': Math.max(3, treatment.haloWidth),
                'paint-order': 'stroke',
                'stroke-linejoin': 'round',
            },
            textAttributes
        );
        container.append(textElement(text, haloAttributes));
        return;
    }

    const boxWidth = textWidth(text, fontSpec(role, fallback)) + treatment.padX * 2;
    const boxX = centerX - boxWidth / 2;
    // The baseline sits below the box's vertical centre, so lift the box by (height - 10).
    const boxY = textY - (treatment.height - 10);

    if (treatment.shadowOffset > 0) {
        container.append(
            svgElement('rect', {
                x: round(boxX + treatment.shadowOffset),
                y: round(boxY + treatment.shadowOffset),
                width: round(boxWidth),
                height: treatment.height,
                rx: treatment.rx,
                fill: colors.ink,
                'pointer-events': 'none',
            })
        );
    }
    const boxRectAttributes = withAttributes(
        {
            x: round(boxX),
            y: round(boxY),
            width: round(boxWidth),
            height: treatment.height,
            rx: treatment.rx,
        },
        boxAttributes,
        {
            fill: colors.chip,
            stroke: treatment.mode === 'chip' ? colors.chipStroke : colors.ink,
            'stroke-width': treatment.borderWidth,
            'pointer-events': 'none',
        }
    );
    container.append(svgElement('rect', boxRectAttributes));
    const boxTextAttributes = withAttributes(
        {
            x: round(centerX),
            y: round(textY),
            'text-anchor': 'middle',
            'font-family': family,
            'font-size': role.size,
            'font-weight': role.weight,
            fill: colors.chipText,
        },
        textAttributes
    );
    container.append(textElement(text, boxTextAttributes));
}

export interface HintPlaceholderOptions {
    readonly centerX: number;
    readonly y: number;
    readonly halfWidth: number;
    readonly color: string;
    readonly className: string;
    readonly attributes: Record<string, string | number>;
    round?: (value: number) => number;
}

/**
The hit rect extends 8px past each end of the rule and 13px above and below it, so the click target
is comfortable without swallowing a neighbour: the rule itself is only 1.5px tall.
*/
const HINT_PAD_X = 8;
const HINT_HALF_HEIGHT = 13;

/**
Dashed blank-line placeholder for an empty editable field, as a group carrying the field's `data-*`
attributes and a transparent hit rect.
*/
export function createHintPlaceholder(options: HintPlaceholderOptions): SVGGElement {
    const { centerX, y, halfWidth, color, className, attributes } = options;
    const round = options.round ?? identity;
    const group = svgElement('g', Object.assign(structuredClone(attributes), { class: className }));
    group.append(
        svgElement('rect', {
            x: round(centerX - halfWidth - HINT_PAD_X),
            y: round(y - HINT_HALF_HEIGHT),
            width: round((halfWidth + HINT_PAD_X) * 2),
            height: HINT_HALF_HEIGHT * 2,
            fill: 'transparent',
            'pointer-events': 'all',
        })
    );
    group.append(
        svgElement('line', {
            x1: round(centerX - halfWidth),
            y1: round(y),
            x2: round(centerX + halfWidth),
            y2: round(y),
            stroke: color,
            'stroke-width': 1.5,
            // One dash for every dashed hint every builder draws. The baselines that show hints are
            // regenerated from this value, not the other way round.
            'stroke-dasharray': '4 4',
            'pointer-events': 'none',
        })
    );
    return group;
}
