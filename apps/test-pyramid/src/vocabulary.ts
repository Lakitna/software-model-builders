/**
 * The pyramid's visual language — the single place this app states what its styles are made of.
 *
 * A style is a seed (`defineStyle`); the assembly order, the layout/roles/stroke merges, the chrome
 * call and the classic fallback happen once in `@repo/styles`' factory. What stays here is the
 * pyramid's own vocabulary: the layout it starts from, the classic treatment (a boxed chip, not the
 * graph's halo), the default role map and stroke, its canvas accessor, and the validator key names.
 */
import {
    CHROME_BASE,
    PATTERN_STROKE,
    PATTERN_TILE,
    STYLE_TITLE_SIZES,
    createStyleFactory,
    defineStyleVocabulary,
    hasUnoutlinedSolidFills,
    standardTextPairs,
    withFontUi,
    type StyleRecipe,
} from '@repo/styles';

import type {
    PyramidCanvas,
    PyramidExtra,
    PyramidRoles,
    StyleLayout,
    StyleStroke,
} from './styles/types';

/**
System stack used when a bundled family is unavailable.
*/
const SYSTEM_STACK =
    "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
The layout every pyramid style starts from; a seed overrides only what its look needs.
*/
const BASE_LAYOUT: StyleLayout = {
    baseUnit: 6,
    padding: 12,
    titleSpace: 48,
    titleInkTop: 0.304,
    descriptorSpace: 30,
    targetAspect: 1.4,
    heightAnchor: 430,
    minLayerHeight: 50,
    maxLayerHeight: 300,
    legendWidth: 400,
    legendGap: 24,
};

/**
The widest editing sheet the shipped presets and the seven styles produce (de-stijl, five layers);
the drawing's width is model-derived, so it cannot be the layout expression below. The canvas
column is this plus the card's chrome, so the pair cannot drift silently.
*/
export const SHEET_WIDTH = 1100;

/**
`classic`'s treatment. It is not in `RECIPES` because the pyramid's boxed chip is its own (the graph's
classic is haloed), and its label treatment diverged on purpose.
*/
const CLASSIC_TREATMENT: StyleRecipe = {
    fills: {
        mode: 'solid',
        patterns: [{ name: 'none' }],
        patternSpacing: PATTERN_TILE,
        patternStroke: PATTERN_STROKE,
        patternOpacity: 1,
    },
    jitter: { amplitude: 0, segmentLength: 24, salt: 0 },
    label: {
        mode: 'chip',
        rx: 5,
        padX: 7,
        height: 29,
        borderWidth: 1,
        shadowOffset: 0,
        haloWidth: 0,
    },
    frame: 'none',
};

/**
Classic's roles, used as the default for a seed that overrides nothing.
*/
const CLASSIC_ROLES: PyramidRoles = {
    title: { family: '', weight: 700, size: STYLE_TITLE_SIZES.classic },
    label: { family: '', weight: 600, size: 14 },
    notes: { family: '', weight: 400, size: 12, lineHeight: 15 },
    descriptor: { family: '', weight: 400, size: 13, lineHeight: 17 },
    attribution: { family: '', weight: 400, size: 10 },
};

/**
Classic's stroke: a flat layer boundary (separators carry the split).
*/
const CLASSIC_STROKE: StyleStroke = { layerOutline: 0, separatorWidth: 2 };

export const vocabulary = defineStyleVocabulary<
    PyramidCanvas,
    StyleStroke,
    StyleLayout,
    PyramidRoles,
    PyramidExtra
>({
    baseLayout: BASE_LAYOUT,
    classicTreatment: CLASSIC_TREATMENT,
    roles: CLASSIC_ROLES,
    stroke: CLASSIC_STROKE,
    fallback: SYSTEM_STACK,
    chrome: (seed) => {
        const { chrome } = seed;
        let chromeBase = seed.id;
        if (chrome !== undefined) {
            const { base } = chrome;
            if (base !== undefined) {
                chromeBase = base;
            }
        }
        return withFontUi(CHROME_BASE[chromeBase], seed.chromeFontUi ?? SYSTEM_STACK, chrome);
    },
    paletteOf: (style, isDark) => (isDark ? style.layers.palette.dark : style.layers.palette.light),
    fillList: (style, theme) => {
        if (
            !hasUnoutlinedSolidFills(style.stroke.layerOutline, style.fills.mode) ||
            style.layers.colorSource !== 'palette'
        ) {
            return;
        }
        return {
            label: 'layer fill',
            ground: style.canvas[theme].background,
            colors: style.layers.palette[theme],
        };
    },
    textPairList: (style, theme) =>
        standardTextPairs(style.canvas[theme], { secondary: 'notes', hint: 'hint' }),
});

/**
Turn a seed into a pyramid style.
*/
export const defineStyle = createStyleFactory(vocabulary);
