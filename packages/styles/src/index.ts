/**
 * `@repo/styles` public surface (JIT internal package — PLAN.md §6.4).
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

export { createStyleRegistry, DEFAULT_STYLE_ID } from './core/registry';
export type { StyleRegistry } from './core/registry';

export { channelLuminance, contrastRatio, relativeLuminance } from './core/contrast';
export type { StyleIssue } from './core/contrast';

export { validateStyleAgainst } from './core/validate';
export type { FillsCheck, StyleTheme, TextPair, ValidationConfig } from './core/validate';
