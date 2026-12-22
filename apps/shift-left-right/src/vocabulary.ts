/**
 * The graph's visual language — the single place this app states what its styles are made of.
 *
 * A style is a seed (`defineStyle`); the assembly order, the layout/roles/stroke merges, the chrome
 * call and the classic fallback happen once in `@repo/styles`' factory. What stays here is the
 * graph's own vocabulary: the plot layout it starts from, the classic treatment (haloed plain text,
 * not the pyramid's chip), the default role map and stroke, its canvas accessor, the chrome overrides
 * (classic's Klein-blue accent) and the validator key names.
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

import type { GraphExtra, GraphRoles, Layout, PlotCanvas, StyleStroke } from './styles/types';

/**
System stack used when a bundled family is unavailable.
*/
const SYSTEM_STACK =
    "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
The plot layout every graph style starts from; a seed overrides only what its look needs.
*/
const BASE_LAYOUT: Layout = {
    plotWidth: 920,
    plotHeight: 460,
    margin: { top: 28, right: 76, bottom: 24, left: 64 },
    titleSpace: 40,
    titleInkTop: 0.315,
    titleGap: 18,
    phaseLabelGap: 30,
    legendGap: 26,
    eventLabelGap: 16,
    eventNoteLineH: 15,
    eventLeader: 10,
    eventBandPad: 8,
    eventCalloutMaxWidth: 200,
    legendRowGap: 12,
    legendSwatch: 16,
    legendSwatchGap: 10,
    legendRemoveZone: 42,
};

/**
The width of the drawing the sheet produces: the plot plus its margins. The canvas column is this
plus the card's chrome, so the pair cannot drift silently.
*/
export const SHEET_WIDTH =
    BASE_LAYOUT.margin.left + BASE_LAYOUT.plotWidth + BASE_LAYOUT.margin.right;

/**
`classic`'s treatment: haloed plain text, which is the graph's own (the pyramid's classic is a chip).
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
        mode: 'plain-halo',
        rx: 5,
        padX: 7,
        height: 29,
        borderWidth: 1,
        shadowOffset: 0,
        haloWidth: 4,
    },
    frame: 'none',
};

/**
Classic's roles, used as the default for a seed that overrides nothing.
*/
const CLASSIC_ROLES: GraphRoles = {
    title: { family: '', weight: 700, size: STYLE_TITLE_SIZES.classic },
    axisTitle: { family: '', weight: 600, size: 14 },
    phaseLabel: { family: '', weight: 600, size: 15 },
    eventLabel: { family: '', weight: 700, size: 14 },
    eventNote: { family: '', weight: 400, size: 12, lineHeight: 15 },
    tickLabel: { family: '', weight: 500, size: 12 },
    curveLabel: { family: '', weight: 700, size: 15 },
    legendLabel: { family: '', weight: 700, size: 14 },
    legendNote: { family: '', weight: 400, size: 13, lineHeight: 18 },
};

/**
Classic's stroke: the top edge follows the fill at `curveStrokeWidth`.
*/
const CLASSIC_STROKE: StyleStroke = { curveOutline: 0 };

export const vocabulary = defineStyleVocabulary<
    PlotCanvas,
    StyleStroke,
    Layout,
    GraphRoles,
    GraphExtra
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
    paletteOf: (style, isDark) => (isDark ? style.curves.palette.dark : style.curves.palette.light),
    fillList: (style, theme) => {
        if (
            !hasUnoutlinedSolidFills(style.stroke.curveOutline, style.fills.mode) ||
            style.curves.colorSource !== 'palette'
        ) {
            return;
        }
        return {
            label: 'curve fill',
            ground: style.canvas[theme].background,
            colors: style.curves.palette[theme],
        };
    },
    textPairList: (style, theme) =>
        standardTextPairs(style.canvas[theme], { secondary: 'legendMuted', hint: 'hint' }),
});

/**
Turn a seed into a graph style.
*/
export const defineStyle = createStyleFactory(vocabulary);
