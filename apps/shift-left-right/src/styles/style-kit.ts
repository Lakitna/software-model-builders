/**
 * The graph's style factory: one call per look, everything constant supplied here.
 *
 * A graph style is a `BaseStyle` plus `curves` and the two stroke metrics. The seven shipped looks
 * differ only in their parts — type, palette, treatment, stroke and a handful of layout numbers — so
 * a style file is a seed now, and the layout it does not override comes from `BASE_LAYOUT`
 * (classic's values).
 */
import {
    CHROME_BASE,
    PATTERN_STROKE,
    PATTERN_TILE,
    RECIPES,
    assembleStyle,
    withFontUi,
    type ChromeBaseTokens,
    type RecipeId,
    type StyleRecipe,
} from '@repo/styles';

import type { GraphStyle } from './types';

const SYSTEM_STACK =
    "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
The plot layout every graph style starts from; a seed overrides only what its look needs.
*/
const BASE_LAYOUT: GraphStyle['layout'] = {
    plotWidth: 920,
    plotHeight: 460,
    margin: { top: 28, right: 76, bottom: 24, left: 64 },
    titleSpace: 40,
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

export interface GraphStyleSeed {
    readonly id: keyof typeof CHROME_BASE;
    readonly name: string;
    readonly roles: GraphStyle['typography']['roles'];
    readonly fonts: [string, number][];
    readonly canvas: GraphStyle['canvas'];
    /**
    The shared treatment. Omitted for `classic`, which keeps its own.
    */
    readonly recipe?: RecipeId;
    readonly stroke: GraphStyle['stroke'];
    /**
    Only the layout values this look changes from `BASE_LAYOUT`.
    */
    readonly layout?: Partial<GraphStyle['layout']>;
    /**
    The style's own UI stack; defaults to the system stack.
    */
    readonly chromeFontUi?: string;
    /**
    Explicit chrome-token overrides (classic's Klein-blue accent).
    */
    readonly chromeOverrides?: {
        readonly light?: Partial<ChromeBaseTokens>;
        readonly dark?: Partial<ChromeBaseTokens>;
    };
    readonly fallback?: string;
    readonly curves: GraphStyle['curves'];
    readonly curveStrokeWidth: GraphStyle['curveStrokeWidth'];
    readonly pointRadius: GraphStyle['pointRadius'];
    readonly sparkles?: GraphStyle['sparkles'];
}

export function createGraphStyle(seed: GraphStyleSeed): GraphStyle {
    return {
        ...assembleStyle({
            id: seed.id,
            name: seed.name,
            roles: seed.roles,
            fonts: seed.fonts,
            fallback: seed.fallback ?? SYSTEM_STACK,
            canvas: seed.canvas,
            treatment: seed.recipe === undefined ? CLASSIC_TREATMENT : RECIPES[seed.recipe],
            stroke: seed.stroke,
            layout: { ...BASE_LAYOUT, ...seed.layout },
            chrome: withFontUi(
                CHROME_BASE[seed.id],
                seed.chromeFontUi ?? SYSTEM_STACK,
                seed.chromeOverrides
            ),
            sparkles: seed.sparkles,
        }),
        curves: seed.curves,
        curveStrokeWidth: seed.curveStrokeWidth,
        pointRadius: seed.pointRadius,
    };
}
