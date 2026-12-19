/**
 * Parameterized style validation: the shared loop over both themes, the 3:1
 * fill-vs-ground rule (WCAG 1.4.11) and the 7:1 (AAA) strict-text rule. Each app's
 * `src/vocabulary.ts` supplies the domain-specific fill list and text pairs, bound
 * through `requireStyleValidator(vocabulary, STYLES)` in the app's `styles/index.ts` — the checkers
 * themselves live here, defined once.
 */
import type { CanvasTokens } from './canvas';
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
 *
 * This is the options-shaped binding, internal to this package. The public `createStyleValidator`
 * lives in `style-factory.ts` and is the vocabulary-bound one; it wraps `defineStyleValidator`,
 * which calls this function.
 */
export function createValidator<TStyle extends { id: string }>(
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

/**
The same binding with the callbacks called `fillList` / `textPairList`, the names the app's
`vocabulary.ts` supplies; `createStyleValidator` in `style-factory.ts` adapts them. Each app supplies
only those two.
*/
export interface DefineStyleValidatorOptions<TStyle extends { id: string }> {
    /**
    The builder's registered styles, in menu order.
    */
    readonly styles: readonly TStyle[];
    /**
    The fill-vs-ground list, or `undefined` when the style draws its boundaries (outline or hatch)
    and its fields are decorative by design. `solidFillsCarryBoundaries` decides the common gate.
    */
    fillList(style: TStyle, theme: StyleTheme): FillsCheck | undefined;
    /**
    The text pairs audited under strict-text mode (the `contrast` style's AAA promise).
    */
    textPairList(style: TStyle, theme: StyleTheme): readonly TextPair[];
    /**
    The one style whose text pairs must reach AAA (7:1). Defaults to `contrast`.
    */
    readonly strictTextId?: string;
}

/**
Bind the shared audit with `fillList` / `textPairList` naming. See `createValidator`.
*/
export function defineStyleValidator<TStyle extends { id: string }>(
    options: DefineStyleValidatorOptions<TStyle>
): StyleValidator<TStyle> {
    const fillList = (style: TStyle, theme: StyleTheme) => options.fillList(style, theme);
    const textPairList = (style: TStyle, theme: StyleTheme) => options.textPairList(style, theme);
    if (options.strictTextId === undefined) {
        return createValidator<TStyle>({
            styles: options.styles,
            fills: fillList,
            textPairs: textPairList,
        });
    }
    return createValidator<TStyle>({
        styles: options.styles,
        fills: fillList,
        textPairs: textPairList,
        strictTextId: options.strictTextId,
    });
}

/**
The fill-vs-ground gate every builder shares: the check applies only when the fills themselves
carry the shape boundaries — solid fills on a style that draws no ink outline. An outlined or
patterned style expresses the boundary with a rule, so its fields are decorative and exempt by
design (see the deliberate-exceptions list; `bartosz`/`contrast` intentionally break 3:1 elsewhere
and that stays visible, not "fixed").
*/
export function hasUnoutlinedSolidFills(outlineWidth: number, fillMode: string): boolean {
    return outlineWidth === 0 && fillMode === 'solid';
}

/**
The palette keys every builder holds. `background` is the ground, `title` / `chipText` / `chip` are
the shared title and chip roles, and each app names its own secondary text token.
*/
export interface StandardTextPairKeys {
    /**
    The app's own secondary text token: pyramid `notes`, graph `legendMuted`, mindsets `descriptor`.
    */
    readonly secondary: string;
    /**
    The muted hint token, where the palette has one.
    */
    readonly hint?: string;
    /**
    Further ground-text tokens to audit (e.g. mindsets' `tickLabel`).
    */
    readonly others?: readonly string[];
}

/**
The text pairs every builder checks, in one wording: the title, the app's secondary text, its hint
(where it has one), any extras, and text on the chip. Keeping the wording here is what stopped the
three `?validate-styles` outputs from drifting apart.
*/
export function standardTextPairs(palette: CanvasTokens, keys: StandardTextPairKeys): TextPair[] {
    // The extra keys are named at the call site (a palette's own tokens), so the lookup is by name
    // rather than by a `keyof` this function could know. A key the palette does not carry reads as
    // `''`, which the contrast maths will flag rather than silently pass.
    const colorAt = (key: string): string => {
        const value: unknown = Reflect.get(palette, key);
        return typeof value === 'string' ? value : '';
    };
    const onGround = (what: string, key: string): TextPair => [
        what,
        colorAt(key),
        palette.background,
    ];
    const pairs: TextPair[] = [
        onGround('title vs ground', 'title'),
        onGround(`${keys.secondary} vs ground`, keys.secondary),
    ];
    if (keys.hint !== undefined) {
        pairs.push(onGround('hint vs ground', keys.hint));
    }
    const others = keys.others ?? [];
    for (const key of others) {
        pairs.push(onGround(`${key} vs ground`, key));
    }
    pairs.push(['chipText vs chip', palette.chipText, palette.chip]);
    return pairs;
}
