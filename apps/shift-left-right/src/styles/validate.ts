/**
 * WCAG contrast utilities used to keep styles honest. Run from the console with
 * `?validate-styles` in the URL (see index.ts) — every style is checked and results are
 * logged. The 'contrast' style must pass AAA text ratios; all styles must keep curve
 * fills ≥ 3:1 against the canvas ground (WCAG 1.4.11 non-text contrast).
 *
 * The check machinery and contrast maths are shared (`@repo/styles`); this thin wrapper supplies
 * wrapper supplies the graph-specific fill lists and text pairs.
 */
import { type StyleIssue, validateStyleAgainst } from '@repo/styles';

import { STYLES } from './index';
import type { GraphStyle } from './types';

export { contrastRatio, relativeLuminance, type StyleIssue } from '@repo/styles';

/**
 * Check a style's contrast claims.
 * - `strictText` requires all text pairs ≥ 7:1 (AAA) — set for the 'contrast' style.
 * - Curve fills must reach ≥ 3:1 against the ground (WCAG 1.4.11) only when the style has
 *   no ink outline and solid fills: there the fills themselves carry the curve boundaries.
 *   Outlined/hatched/gradient styles (toon, de-stijl, draftsman, unicorn) express
 *   boundaries with rules or patterns, so their fields are decorative and exempt by design.
 */
export function validateStyle(style: GraphStyle, isStrictText: boolean): StyleIssue[] {
    return validateStyleAgainst(
        style,
        {
            fills(s, theme) {
                const hasUnoutlinedSolidFills =
                    s.stroke.curveOutline === 0 && s.fills.mode === 'solid';
                if (!hasUnoutlinedSolidFills || s.curves.colorSource !== 'palette') {
                    return;
                }
                return {
                    label: 'curve fill',
                    ground: s.canvas[theme].background,
                    colors: s.curves.palette[theme],
                };
            },
            textPairs(s, theme) {
                const palette = s.canvas[theme];
                return [
                    ['legendMuted vs ground', palette.legendMuted, palette.background],
                    ['title vs ground', palette.title, palette.background],
                    ['chipText vs chip', palette.chipText, palette.chip],
                    ['hint vs ground', palette.hint, palette.background],
                ];
            },
        },
        { strictText: isStrictText }
    );
}

/**
Validate every registered style; returns all issues found.
*/
export function validateAllStyles(): StyleIssue[] {
    return STYLES.flatMap((style) => validateStyle(style, style.id === 'contrast'));
}
