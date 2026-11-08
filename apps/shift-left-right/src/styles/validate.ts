/**
 * WCAG contrast utilities used to keep styles honest. Run from the console with
 * `?validate-styles` in the URL (see index.ts) — every style is checked and results are
 * logged. The 'contrast' style must pass AAA text ratios; all styles must keep curve
 * fills ≥ 3:1 against the canvas ground (WCAG 1.4.11 non-text contrast).
 *
 * The check machinery, the contrast maths and the standard text-pair wording are shared
 * (`@repo/styles`); this wrapper supplies only the graph's palette key names.
 */
import { defineStyleValidator, hasUnoutlinedSolidFills, standardTextPairs } from '@repo/styles';

import { STYLES } from './index';
import type { GraphStyle } from './types';

export { contrastRatio, relativeLuminance } from '@repo/styles';

/**
 * Check a style's contrast claims.
 * - `strictText` requires all text pairs ≥ 7:1 (AAA) — set for the 'contrast' style.
 * - Curve fills must reach ≥ 3:1 against the ground (WCAG 1.4.11) only when the style has
 *   no ink outline and solid fills: there the fills themselves carry the curve boundaries.
 *   Outlined/hatched/gradient styles (toon, de-stijl, draftsman, unicorn) express
 *   boundaries with rules or patterns, so their fields are decorative and exempt by design.
 */
export const { validateStyle, validateAllStyles } = defineStyleValidator<GraphStyle>({
    styles: STYLES,
    fillList(style, theme) {
        if (
            !hasUnoutlinedSolidFills(style.stroke.curveOutline, style.fills.mode) ||
            style.curves.colorSource !== 'palette'
        ) {
            return;
        }
        return {
            label: 'curve fill',
            ground: style.canvas[theme].background,
            colors: style.curves.palette[theme],
        };
    },
    textPairList(style, theme) {
        return standardTextPairs(style.canvas[theme], {
            secondary: 'legendMuted',
            hint: 'hint',
        });
    },
});
