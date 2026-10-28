/**
 * `@repo/styles` public surface.
 */
export type {
    BaseStyle,
    BaseTypography,
    ChromeTokens,
    FrameMode,
    LabelMode,
    MultilineTypographyRole,
    PatternDefinition,
    PatternName,
    StyleFills,
    StyleGradient,
    StyleJitter,
    StyleLabelTreatment,
    StyleSparkles,
    TypographyRole,
} from './core/types';

export { RECIPES } from './core/recipes';
export type { RecipeId, StyleRecipe } from './core/recipes';

export {
    MAX_OPACITY,
    MIN_OPACITY,
    clampOpacity,
    fillForShape,
    gradientForShape,
    gradientReference,
    paletteForSource,
    patternForShape,
    patternReference,
    shapeOpacity,
    styleGradientAt,
    stylePatternAt,
    swatchColorFor,
} from './core/fills';
export type { FillContext, FillGradient, FillPattern, ShapeFill } from './core/fills';

export {
    PATTERN_LABELS,
    fillChoiceOf,
    fillOptionsFor,
    fillSelectionFor,
    isPatternName,
} from './core/fill-options';
export type { FillChoice, FillOption } from './core/fill-options';

export { createStyleRegistry, DEFAULT_STYLE_ID } from './core/registry';
export type { StyleRegistry } from './core/registry';

export { channelLuminance, contrastRatio, relativeLuminance } from './core/contrast';
export type { StyleIssue } from './core/contrast';

export { validateStyleAgainst } from './core/validate';
export type { FillsCheck, StyleTheme, TextPair, ValidationConfig } from './core/validate';
