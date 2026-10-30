/**
 * Parameterized style validation: the shared loop over both themes, the 3:1
 * fill-vs-ground rule (WCAG 1.4.11) and the 7:1 (AAA) strict-text rule. Each app's
 * `styles/validate.ts` is a thin wrapper that supplies the domain-specific fill list and text
 * pairs — the checkers themselves live here, defined once.
 */
import type { StyleIssue } from './contrast';
import { contrastRatio } from './contrast';

export type StyleTheme = 'light' | 'dark';

export interface FillsCheck {
    /**
    Noun for the fill list in issue messages, e.g. `layer fill` / `curve fill`.
    */
    label: string;
    /**
    The canvas ground the fills sit on.
    */
    ground: string;
    colors: readonly string[];
}

export type TextPair = readonly [what: string, foreground: string, background: string];

export interface ValidationConfig<TStyle> {
    /**
     * The fill-vs-ground check, or `undefined` when the style's boundaries are carried by
     * outlines or patterns and its fields are decorative by design (exempt — see the
     * deliberate-exceptions list: bartosz/contrast intentionally break 3:1 elsewhere and that
     * stays visible, not "fixed").
     */
    fills(style: TStyle, theme: StyleTheme): FillsCheck | undefined;
    /**
     * Text pairs checked against 7:1 (AAA). Only consulted when `strictText` — the 'contrast'
     * style's promise.
     */
    textPairs(style: TStyle, theme: StyleTheme): readonly TextPair[];
}

/**
Run the shared two-theme contrast audit for one style.
*/
export function validateStyleAgainst<TStyle extends { id: string }>(
    style: TStyle,
    config: ValidationConfig<TStyle>,
    options: { strictText: boolean }
): StyleIssue[] {
    const issues: StyleIssue[] = [];
    for (const theme of ['light', 'dark'] as const) {
        const fills = config.fills(style, theme);
        if (fills !== undefined) {
            for (const [index, color] of fills.colors.entries()) {
                const ratio = contrastRatio(color, fills.ground);
                if (ratio >= 3) {
                    continue;
                }
                issues.push({
                    style: style.id,
                    theme,
                    what: `${fills.label} #${String(index + 1)} vs ground`,
                    ratio: Math.round(ratio * 100) / 100,
                    required: 3,
                });
            }
        }
        if (!options.strictText) {
            continue;
        }
        for (const [what, foreground, background] of config.textPairs(style, theme)) {
            const ratio = contrastRatio(foreground, background);
            if (ratio >= 7) {
                continue;
            }
            issues.push({
                style: style.id,
                theme,
                what,
                ratio: Math.round(ratio * 100) / 100,
                required: 7,
            });
        }
    }
    return issues;
}

export interface StyleValidatorOptions<TStyle extends { id: string }> {
    /**
    The builder's registered styles, in menu order.
    */
    readonly styles: readonly TStyle[];
    readonly fills: ValidationConfig<TStyle>['fills'];
    readonly textPairs: ValidationConfig<TStyle>['textPairs'];
    /**
    The one style whose text pairs must reach AAA (7:1). The owner's rule: the style called
    `contrast` is the promise; every other style only has to clear 3:1 fills.
    */
    readonly strictTextId?: string;
}

export interface StyleValidator<TStyle extends { id: string }> {
    readonly validateStyle: (style: TStyle, isStrictText: boolean) => StyleIssue[];
    readonly validateAllStyles: () => StyleIssue[];
}

/**
 * Bind the shared audit to one builder's style data. Each app keeps only its two callbacks — the
 * domain-specific fill list and text pairs — because the loop, the thresholds and the strict-text
 * rule are identical on both sides.
 */
export function createStyleValidator<TStyle extends { id: string }>(
    options: StyleValidatorOptions<TStyle>
): StyleValidator<TStyle> {
    const config: ValidationConfig<TStyle> = {
        fills: options.fills,
        textPairs: options.textPairs,
    };
    const strictTextId = options.strictTextId ?? 'contrast';
    return {
        validateStyle: (style, isStrictText) =>
            validateStyleAgainst(style, config, { strictText: isStrictText }),
        validateAllStyles: () =>
            options.styles.flatMap((style) =>
                validateStyleAgainst(style, config, { strictText: style.id === strictTextId })
            ),
    };
}
