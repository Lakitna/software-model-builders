/**
 * WCAG contrast utilities used to keep styles honest. Run from the console with
 * `?validate-styles` in the URL (see index.ts) — every style is checked and results are
 * logged. The 'contrast' style must pass AAA text ratios; all styles must keep layer
 * fills ≥ 3:1 against the canvas ground (WCAG 1.4.11 non-text contrast).
 *
 * The check machinery and contrast maths are shared (`@repo/styles`); this thin wrapper supplies
 * wrapper supplies the pyramid-specific fill lists and text pairs.
 */
import { type StyleIssue, validateStyleAgainst } from '@repo/styles';

import { STYLES } from './index';
import type { PyramidStyle } from './types';

export { contrastRatio, relativeLuminance, type StyleIssue } from '@repo/styles';

/**
 * Check a style's contrast claims.
 * - `strictText` requires all text pairs ≥ 7:1 (AAA) — set for the 'contrast' style.
 * - Layer fills must reach ≥ 3:1 against the ground (WCAG 1.4.11) only when the style has
 *   no ink outline and no hatch patterns: there the fills themselves carry the layer
 *   boundaries. Outlined/hatched styles (toon, de-stijl, draftsman) express boundaries
 *   with rules, so their fields are decorative and exempt by design.
 */
export function validateStyle(style: PyramidStyle, isStrictText: boolean): StyleIssue[] {
    return validateStyleAgainst(
        style,
        {
            fills(s, theme) {
                const hasUnoutlinedSolidFills =
                    s.stroke.layerOutline === 0 && s.fills.mode === 'solid';
                if (!hasUnoutlinedSolidFills || s.layers.colorSource !== 'palette') {
                    return;
                }
                return {
                    label: 'layer fill',
                    ground: s.canvas[theme].background,
                    colors: s.layers.palette[theme],
                };
            },
            textPairs(s, theme) {
                const palette = s.canvas[theme];
                return [
                    ['notes vs ground', palette.notes, palette.background],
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
