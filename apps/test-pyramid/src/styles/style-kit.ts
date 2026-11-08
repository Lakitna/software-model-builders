/**
 * The pyramid's style factory: one call per look, everything constant supplied here.
 *
 * A pyramid style is a `BaseStyle` plus three domain extras (`layers`, `legendRule`,
 * `legendLeaders`). The seven shipped looks differ only in their parts — type, palette, treatment,
 * stroke and a handful of layout numbers — so a style file is a seed now, and the layout it does not
 * override comes from `BASE_LAYOUT` (classic's values).
 */
import {
    CHROME_BASE,
    PATTERN_STROKE,
    PATTERN_TILE,
    RECIPES,
    assembleStyle,
    withFontUi,
    type RecipeId,
    type StyleRecipe,
} from '@repo/styles';

import type { PyramidStyle } from './types';

const SYSTEM_STACK =
    "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
The layout every pyramid style starts from; a seed overrides only what its look needs.
*/
const BASE_LAYOUT: PyramidStyle['layout'] = {
    baseUnit: 6,
    padding: 12,
    titleSpace: 48,
    descriptorSpace: 30,
    targetAspect: 1.4,
    heightAnchor: 430,
    minLayerHeight: 50,
    maxLayerHeight: 300,
    legendWidth: 400,
    legendGap: 24,
};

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

export interface PyramidStyleSeed {
    readonly id: keyof typeof CHROME_BASE;
    readonly name: string;
    readonly roles: PyramidStyle['typography']['roles'];
    readonly fonts: [string, number][];
    readonly canvas: PyramidStyle['canvas'];
    /**
    The shared treatment. Omitted for `classic`, which keeps its own.
    */
    readonly recipe?: RecipeId;
    readonly stroke: PyramidStyle['stroke'];
    /**
    Only the layout values this look changes from `BASE_LAYOUT`.
    */
    readonly layout?: Partial<PyramidStyle['layout']>;
    /**
    The style's own UI stack; defaults to the system stack.
    */
    readonly chromeFontUi?: string;
    readonly fallback?: string;
    readonly legendRule?: boolean;
    readonly legendLeaders?: PyramidStyle['legendLeaders'];
    readonly layers: PyramidStyle['layers'];
    readonly sparkles?: PyramidStyle['sparkles'];
}

export function createPyramidStyle(seed: PyramidStyleSeed): PyramidStyle {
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
            chrome: withFontUi(CHROME_BASE[seed.id], seed.chromeFontUi ?? SYSTEM_STACK),
            sparkles: seed.sparkles,
        }),
        legendRule: seed.legendRule ?? false,
        legendLeaders: seed.legendLeaders,
        layers: seed.layers,
    };
}
