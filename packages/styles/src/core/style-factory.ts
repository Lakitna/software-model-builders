/**
 * One style factory over a per-app vocabulary.
 *
 * A builder states what its visual language is made of (`defineStyleVocabulary`) and what each look
 * changes (`defineStyle(seed)`); the assembly order, the layout/roles/stroke merges, the chrome call
 * and the classic fallback happen here once instead of in three hand-written style kits.
 *
 * The vocabulary is generic over the app's canvas, stroke, layout and role shapes plus its own extra
 * slots — no app name, id or app-shaped type reaches this package.
 */
import type { ChromeBaseTokens } from './chrome';
import type { RecipeId, StyleRecipe } from './recipes';
import { RECIPES } from './recipes';
import { assembleStyle } from './style-assembly';
import type { StyleId } from './style-menu';
import type { BaseStyle, ChromeTokens, StyleSparkles } from './types';
import type { FillsCheck, StyleTheme, StyleValidator, TextPair } from './validate';
import { defineStyleValidator } from './validate';

/**
A fully assembled style: the shared shape plus whatever the app adds.
*/
export type Styled<TCanvas, TStroke, TLayout, TRoles, TExtra> = BaseStyle<
    TCanvas,
    TStroke,
    TLayout,
    TRoles
> &
    TExtra;

export interface StyleSeed<
    TCanvas,
    TStroke extends object,
    TLayout extends object,
    TRoles extends object,
    TExtra,
> {
    readonly id: StyleId;
    readonly name: string;
    /**
    Omitted means the vocabulary's `classicTreatment`.
    */
    readonly recipe?: RecipeId;
    readonly fonts?: readonly (readonly [string, number])[];
    readonly canvas: { readonly light: TCanvas; readonly dark: TCanvas };
    /**
    Only what this look changes from `baseLayout`.
    */
    readonly layout?: Partial<TLayout>;
    readonly roles?: Partial<TRoles>;
    readonly stroke?: Partial<TStroke>;
    readonly sparkles?: StyleSparkles;
    /**
    The style's own UI stack, when its type should reach the chrome beside the canvas.
    */
    readonly chromeFontUi?: string;
    /**
    Shell identity: the shared base for that look, plus any divergence this app wants.
    */
    readonly chrome?: {
        readonly base?: StyleId;
        readonly light?: Partial<ChromeBaseTokens>;
        readonly dark?: Partial<ChromeBaseTokens>;
    };
    /**
    The app's own slots (pyramid `layers`, graph `curves`, mindsets `regions`).
    */
    readonly extra: TExtra;
}

export interface StyleVocabulary<
    TCanvas,
    TStroke extends object,
    TLayout extends object,
    TRoles extends object,
    TExtra,
> {
    readonly baseLayout: TLayout;
    readonly classicTreatment: StyleRecipe;
    readonly roles: TRoles;
    readonly stroke: TStroke;
    /**
    System stack used when a bundled family is unavailable.
    */
    readonly fallback: string;
    /**
    The app's chrome, derived from the seed (base id, overrides, accent …).
    */
    readonly chrome: (seed: StyleSeed<TCanvas, TStroke, TLayout, TRoles, TExtra>) => {
        readonly light: ChromeTokens;
        readonly dark: ChromeTokens;
    };
    /**
    The style-menu chips for this look.
    */
    readonly paletteOf: (
        style: Styled<TCanvas, TStroke, TLayout, TRoles, TExtra>,
        isDark: boolean
    ) => readonly string[];
    /**
    Validator adapters; omit when the app has no extra fill rule.
    */
    readonly fillList?: (
        style: Styled<TCanvas, TStroke, TLayout, TRoles, TExtra>,
        theme: StyleTheme
    ) => FillsCheck | undefined;
    readonly textPairList?: (
        style: Styled<TCanvas, TStroke, TLayout, TRoles, TExtra>,
        theme: StyleTheme
    ) => readonly TextPair[];
}

/**
Freeze the app's naming. No defaults, no app detection — what the app wrote is what it gets.
*/
export function defineStyleVocabulary<
    TCanvas,
    TStroke extends object,
    TLayout extends object,
    TRoles extends object,
    TExtra,
>(
    vocabulary: StyleVocabulary<TCanvas, TStroke, TLayout, TRoles, TExtra>
): StyleVocabulary<TCanvas, TStroke, TLayout, TRoles, TExtra> {
    return Object.freeze(vocabulary);
}

/**
Turn a vocabulary into `defineStyle(seed)`: assemble the shared shape, then spread the app's slots
over it.
*/
export function createStyleFactory<
    TCanvas,
    TStroke extends object,
    TLayout extends object,
    TRoles extends object,
    TExtra,
>(
    vocabulary: StyleVocabulary<TCanvas, TStroke, TLayout, TRoles, TExtra>
): (
    seed: StyleSeed<TCanvas, TStroke, TLayout, TRoles, TExtra>
) => Styled<TCanvas, TStroke, TLayout, TRoles, TExtra> {
    return (seed) => {
        const assembled = assembleStyle<TCanvas, TStroke, TLayout, TRoles>({
            id: seed.id,
            name: seed.name,
            roles: Object.assign(structuredClone(vocabulary.roles), seed.roles),
            fonts:
                seed.fonts === undefined
                    ? []
                    : seed.fonts.map(([family, weight]): [string, number] => [family, weight]),
            fallback: vocabulary.fallback,
            canvas: seed.canvas,
            treatment:
                seed.recipe === undefined ? vocabulary.classicTreatment : RECIPES[seed.recipe],
            stroke: Object.assign(structuredClone(vocabulary.stroke), seed.stroke),
            layout: Object.assign(structuredClone(vocabulary.baseLayout), seed.layout),
            chrome: vocabulary.chrome(seed),
            sparkles: seed.sparkles,
        });
        return Object.assign(assembled, seed.extra);
    };
}

/**
Bind the shared contrast audit to a vocabulary. Returns `undefined` when the app supplies neither
adapter — it then has no style validation to run.
*/
export function createStyleValidator<
    TCanvas,
    TStroke extends object,
    TLayout extends object,
    TRoles extends object,
    TExtra,
>(
    vocabulary: StyleVocabulary<TCanvas, TStroke, TLayout, TRoles, TExtra>,
    styles: readonly Styled<TCanvas, TStroke, TLayout, TRoles, TExtra>[]
): StyleValidator<Styled<TCanvas, TStroke, TLayout, TRoles, TExtra>> | undefined {
    const { fillList, textPairList } = vocabulary;
    if (fillList === undefined && textPairList === undefined) {
        return undefined;
    }
    return defineStyleValidator<Styled<TCanvas, TStroke, TLayout, TRoles, TExtra>>({
        styles,
        fillList: (style, theme) => (fillList === undefined ? undefined : fillList(style, theme)),
        textPairList: (style, theme) =>
            textPairList === undefined ? [] : textPairList(style, theme),
    });
}

/**
`createStyleValidator` that treats a missing adapter as a wiring error. Every shipped builder
supplies `textPairList`, so `undefined` always means a vocabulary was assembled wrong.
*/
export function requireStyleValidator<
    TCanvas,
    TStroke extends object,
    TLayout extends object,
    TRoles extends object,
    TExtra,
>(
    vocabulary: StyleVocabulary<TCanvas, TStroke, TLayout, TRoles, TExtra>,
    styles: readonly Styled<TCanvas, TStroke, TLayout, TRoles, TExtra>[]
): StyleValidator<Styled<TCanvas, TStroke, TLayout, TRoles, TExtra>> {
    const validator = createStyleValidator(vocabulary, styles);
    if (validator === undefined) {
        throw new Error(
            `the style vocabulary must supply textPairList; styles: ${styles
                .map((style) => style.id)
                .join(', ')}`
        );
    }
    return validator;
}
