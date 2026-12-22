/**
 * The fill half of a shape's wire format, shared by every builder.
 *
 * A pyramid layer, a graph curve, and a mindsets region or marker carry the same optional override
 * vocabulary — a hand-picked flag, a hatch name, a tint, a density, 2–8 gradient stops and a
 * direction — and each parser used to validate it and elide it itself. Copies of a *wire* rule
 * drift, and the fill rule itself was unified for exactly that reason, so this is the parsing half
 * of the same decision:
 *
 *  - `readShapeFillFields` is the validator: absent stays absent, malformed rejects the shape.
 *  - `shapeFillOverrides` is the encoder: what actually gets stored, with the elisions that keep a
 *    URL short (a scale of 1 is the style's own density, the default diagonal is never written, and
 *    a direction without stops means nothing).
 *
 * Opacity is deliberately **not** here: each builder stores it differently (the pyramid elides its
 * default, the graph always writes one, the mindsets stores one only when present), so each parser
 * keeps its own rule.
 */

import {
    DEFAULT_GRADIENT_ANGLE,
    GRADIENT_STOP_BOUNDS,
    type MutableShapeFill,
    type PatternName,
    clampPatternScale,
    isPatternName,
    normalizeGradientAngle,
} from '@repo/styles';

import { isFiniteNumber, isHexColor, isHexColorList } from './guards';

/**
The validated optional fill fields of one layer or curve.
*/
export interface ShapeFillFields {
    readonly colorCustom?: boolean;
    readonly fillPattern?: PatternName;
    readonly patternColor?: string;
    readonly patternScale?: number;
    readonly gradientColors?: readonly string[];
    readonly gradientAngle?: number;
}

/**
Validate the optional fill fields of one shape record: `undefined` when a present field is malformed,
which rejects the whole payload. An absent field stays absent — the model then means "the style
decides".
*/
export function readShapeFillFields(input: Record<string, unknown>): ShapeFillFields | undefined {
    const { colorCustom, fillPattern, patternColor, patternScale, gradientColors, gradientAngle } =
        input;
    const isMalformed =
        (colorCustom !== undefined && typeof colorCustom !== 'boolean') ||
        (fillPattern !== undefined && !isPatternName(fillPattern)) ||
        (patternColor !== undefined && !isHexColor(patternColor)) ||
        (patternScale !== undefined && !isFiniteNumber(patternScale)) ||
        (gradientColors !== undefined && !isHexColorList(gradientColors, GRADIENT_STOP_BOUNDS)) ||
        (gradientAngle !== undefined && !isFiniteNumber(gradientAngle));
    return isMalformed
        ? undefined
        : { colorCustom, fillPattern, patternColor, patternScale, gradientColors, gradientAngle };
}

/**
The fill overrides as they are stored, ready to spread into a layer or a curve: colours lower-cased,
a scale clamped and elided at the style's own density, a direction only when stops exist and it is not
the default diagonal.
*/
export function shapeFillOverrides(fields: ShapeFillFields): Partial<MutableShapeFill> {
    const overrides: Partial<MutableShapeFill> = {};
    if (fields.colorCustom === true) {
        overrides.colorCustom = true;
    }
    if (fields.fillPattern !== undefined) {
        overrides.fillPattern = fields.fillPattern;
    }
    if (fields.patternColor !== undefined) {
        overrides.patternColor = fields.patternColor.toLowerCase();
    }
    if (fields.patternScale !== undefined) {
        const patternScale = clampPatternScale(fields.patternScale);
        // One is the style's own density, so it is never stored.
        if (patternScale !== 1) {
            overrides.patternScale = patternScale;
        }
    }
    if (fields.gradientColors !== undefined) {
        overrides.gradientColors = fields.gradientColors.map((colour) => colour.toLowerCase());
        // The direction only means anything with stops, and the default diagonal is never stored.
        if (fields.gradientAngle !== undefined) {
            const gradientAngle = normalizeGradientAngle(fields.gradientAngle);
            if (gradientAngle !== DEFAULT_GRADIENT_ANGLE) {
                overrides.gradientAngle = gradientAngle;
            }
        }
    }
    return overrides;
}
