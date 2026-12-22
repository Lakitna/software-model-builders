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

export { assembleStyle } from './core/style-assembly';
export type { AssembleStyleOptions } from './core/style-assembly';

export { STYLE_COLORS } from './core/colors';

export { STYLE_TITLE_SIZES } from './core/title-size';

export { groundOf, inkOf } from './core/canvas';
export type { CanvasTokens } from './core/canvas';

export { CHROME_BASE, withFontUi } from './core/chrome';
export type { ChromeBaseTokens, ThemedChrome } from './core/chrome';

export { CHROME_SHEETS } from './chrome/sheets';

export {
    clampOpacity,
    clampPatternScale,
    DEFAULT_GRADIENT_ANGLE,
    fillForShape,
    GRADIENT_STOP_BOUNDS,
    gradientForShape,
    gradientReference,
    insertGradientStop,
    MAX_GRADIENT_STOPS,
    MAX_OPACITY,
    MAX_PATTERN_SCALE,
    MIN_GRADIENT_STOPS,
    MIN_OPACITY,
    MIN_PATTERN_SCALE,
    normalizeGradientAngle,
    paletteForSource,
    PATTERN_STROKE,
    PATTERN_TILE,
    patternForShape,
    patternReference,
    patternTile,
    removeGradientStop,
    shapeOpacity,
    styleGradientAt,
    stylePatternAt,
} from './core/fills';
export type { FillContext, FillGradient, FillPattern, PatternTile, ShapeFill } from './core/fills';

export {
    applyFillChoiceToShape,
    fillChoiceOf,
    fillOptionsFor,
    fillSelectionFor,
    isPatternName,
    PATTERN_LABELS,
} from './core/fill-options';
export type {
    FillChoice,
    FillChoiceContext,
    FillOption,
    MutableShapeFill,
} from './core/fill-options';

export { fillChipsFor } from './core/fill-chips';
export type { FillChip, FillChipContext, FillChipGroups } from './core/fill-chips';

export { PRESET_SWATCH_LIMIT, presetSwatchesFor } from './core/presets';
export type { PresetSwatch, PresetSwatchContext } from './core/presets';

export { rgbToHsl, hslToRgb, rgbToHsv, hsvToRgb } from './core/color-conversions';

export {
    formatHsl,
    formatRgb,
    normalizeHex,
    parseColorString,
    parseHex,
    toHex,
} from './core/color';
export type { Hsla, Hsva, Rgba } from './core/color';

export { createStyleRegistry, DEFAULT_STYLE_ID, defineStyleRegistry } from './core/registry';
export type { StyleModule, StyleRegistry } from './core/registry';

export { isStyleId, STYLE_MENU } from './core/style-menu';
export type { StyleId } from './core/style-menu';

export {
    createStyleFactory,
    createStyleValidator,
    defineStyleVocabulary,
    requireStyleValidator,
} from './core/style-factory';
export type { Styled, StyleSeed, StyleVocabulary } from './core/style-factory';

export { channelLuminance, contrastRatio, relativeLuminance } from './core/contrast';
export type { StyleIssue } from './core/contrast';

export {
    createValidator,
    defineStyleValidator,
    hasUnoutlinedSolidFills,
    standardTextPairs,
    validateStyleAgainst,
} from './core/validate';
export type {
    DefineStyleValidatorOptions,
    FillsCheck,
    StandardTextPairKeys,
    StyleTheme,
    StyleValidator,
    StyleValidatorOptions,
    TextPair,
    ValidationConfig,
} from './core/validate';
