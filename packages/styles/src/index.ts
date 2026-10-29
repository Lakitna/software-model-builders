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

export { CHROME_BASE, withFontUi } from './core/chrome';
export type { ChromeBaseTokens, ThemedChrome } from './core/chrome';

export {
    clampOpacity,
    fillForShape,
    gradientForShape,
    gradientReference,
    MAX_OPACITY,
    MIN_OPACITY,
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
    fillChipsFor,
    fillChoiceOf,
    fillOptionsFor,
    fillSelectionFor,
    isPatternName,
    PATTERN_LABELS,
    PRESET_SWATCH_LIMIT,
    presetSwatchesFor,
} from './core/fill-options';
export type {
    FillChip,
    FillChipContext,
    FillChipGroups,
    FillChoice,
    FillOption,
    PresetSwatch,
    PresetSwatchContext,
} from './core/fill-options';

export {
    formatHsl,
    formatRgb,
    hslToRgb,
    hsvToRgb,
    normalizeHex,
    parseColorString,
    parseHex,
    rgbToHsl,
    rgbToHsv,
    toHex,
} from './core/color';
export type { Hsla, Hsva, Rgba } from './core/color';

export { createStyleRegistry, DEFAULT_STYLE_ID } from './core/registry';
export type { StyleRegistry } from './core/registry';

export { channelLuminance, contrastRatio, relativeLuminance } from './core/contrast';
export type { StyleIssue } from './core/contrast';

export { validateStyleAgainst } from './core/validate';
export type { FillsCheck, StyleTheme, TextPair, ValidationConfig } from './core/validate';
