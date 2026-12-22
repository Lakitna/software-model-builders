/**
 * This builder's visual language — the single place it states what its styles are made of.
 *
 * A style is a seed (`defineStyle`); the assembly order, the role/stroke merges, the chrome call and
 * the recipe resolution happen once in `@repo/styles`' factory. What stays here is the plane's own
 * vocabulary: the layout it starts from, the default role map and stroke, the palette derivation
 * (`mindsetsCanvas`), its canvas accessor and the validator key names.
 */
import {
    CHROME_BASE,
    RECIPES,
    STYLE_TITLE_SIZES,
    createStyleFactory,
    defineStyleVocabulary,
    hasUnoutlinedSolidFills,
    standardTextPairs,
    withFontUi,
} from '@repo/styles';

import type {
    MindsetsCanvas,
    MindsetsExtra,
    MindsetsLayout,
    MindsetsRoles,
    MindsetsStroke,
} from './styles/types';

/**
System stack used when a bundled family is unavailable.
*/
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const ROLES: MindsetsRoles = {
    title: { family: '', weight: 700, size: STYLE_TITLE_SIZES.classic },
    descriptor: { family: '', weight: 400, size: 15, lineHeight: 22 },
    regionLabel: { family: '', weight: 700, size: 15 },
    axisTitle: { family: '', weight: 600, size: 14 },
    tickLabel: { family: '', weight: 400, size: 13 },
    markerLabel: { family: '', weight: 600, size: 13, lineHeight: 16 },
};

const STROKE: MindsetsStroke = {
    regionBorder: 1.5,
    regionOutline: 0,
    markerRing: 3,
    leader: 6,
};

const LAYOUT: MindsetsLayout = {
    padding: 28,
    titleSpace: 64,
    plotWidth: 1000,
    plotHeight: 560,
    margin: { top: 12, right: 48, bottom: 28, left: 157 },
    descriptorSpace: 64,
    iconSize: 22,
    labelGap: 5,
    tickGap: 10,
};

/**
The width of the drawing the sheet produces: the plot plus its margins. The canvas column is this
plus the card's chrome, so the pair cannot drift silently.
*/
export const SHEET_WIDTH = LAYOUT.margin.left + LAYOUT.plotWidth + LAYOUT.margin.right;

/**
A light/dark pair, as every seed colour comes in.
*/
export interface ThemePair {
    readonly light: string;
    readonly dark: string;
}

/**
The colours a style file states; `mindsetsCanvas` derives the canvas tokens from them.
*/
export interface MindsetsPalette {
    readonly paper: ThemePair;
    readonly ink: ThemePair;
    /**
    Content colour for the title, the description, ticks and axis names. Defaults to `ink`; a style
    whose ink is always dark (cartoon) needs a light one at night.
    */
    readonly text?: ThemePair;
    /**
    Ground for labels, the marker disc and the bubbles. Defaults to `paper`.
    */
    readonly chip?: ThemePair;
    /**
    The region label's colour on the chip; defaults to `ink`, so a style whose ink must stay light on
    the plane needs a dark one on a light chip.
    */
    readonly chipText?: ThemePair;
    /**
    The region-label plate's edge; defaults to `ink`, so a style whose ink must stay light on the plane
    needs a darker edge on a light plate.
    */
    readonly chipStroke?: ThemePair;
    readonly muted: ThemePair;
    readonly danger: ThemePair;
}

/**
Derive the plane's canvas from a style's palette. The region borders are the paper showing through,
as in the original, and region labels take the chip's own ink rather than the sheet's text.
*/
export function mindsetsCanvas(seed: MindsetsPalette): {
    light: MindsetsCanvas;
    dark: MindsetsCanvas;
} {
    const palette = (theme: 'light' | 'dark'): MindsetsCanvas => {
        const text = (seed.text ?? seed.ink)[theme];
        const chip = (seed.chip ?? seed.paper)[theme];
        const chipText = (seed.chipText ?? seed.ink)[theme];
        const chipStroke = (seed.chipStroke ?? seed.ink)[theme];
        const ink = seed.ink[theme];
        return {
            background: seed.paper[theme],
            title: text,
            descriptor: text,
            axis: text,
            grid: seed.muted[theme],
            tickLabel: text,
            axisTitle: text,
            // Region labels sit on a chip, so they take the chip's own ink, not the sheet's text.
            regionLabel: ink,
            ink,
            chip,
            chipStroke,
            chipText,
            // The gap between two regions is the paper showing through, as in the original.
            regionBorder: seed.paper[theme],
            markerInk: ink,
            markerGround: chip,
            markerText: ink,
            avoid: seed.danger[theme],
            hint: seed.muted[theme],
        };
    };
    return { light: palette('light'), dark: palette('dark') };
}

export const vocabulary = defineStyleVocabulary<
    MindsetsCanvas,
    MindsetsStroke,
    MindsetsLayout,
    MindsetsRoles,
    MindsetsExtra
>({
    baseLayout: LAYOUT,
    // Every seed names its own recipe (this builder's `classic` is `contrast`); this is the fallback.
    classicTreatment: RECIPES.contrast,
    roles: ROLES,
    stroke: STROKE,
    fallback: STACK,
    chrome: (seed) => {
        const { chrome } = seed;
        let chromeBase = seed.id;
        if (chrome !== undefined) {
            const { base } = chrome;
            if (base !== undefined) {
                chromeBase = base;
            }
        }
        return withFontUi(CHROME_BASE[chromeBase], seed.chromeFontUi ?? STACK, chrome);
    },
    paletteOf: (style, isDark) => {
        const palette = style.canvas[isDark ? 'dark' : 'light'];
        const ramp = isDark ? style.regions.dark : style.regions.light;
        return [palette.background, ...ramp.slice(0, 3)];
    },
    fillList: (style, theme) => {
        // Region fills must reach 3:1 against the ground (WCAG 1.4.11) only when the fills
        // themselves carry the boundaries: a flat, unoutlined style. A style that draws an ink
        // outline around each region, or hatches them, expresses the boundary with a rule, so its
        // fields are decorative and exempt by design.
        if (!hasUnoutlinedSolidFills(style.stroke.regionOutline, style.fills.mode)) {
            return;
        }
        return {
            label: 'region',
            ground: style.canvas[theme].background,
            colors: [...style.regions[theme]],
        };
    },
    textPairList: (style, theme) =>
        standardTextPairs(style.canvas[theme], {
            secondary: 'descriptor',
            others: ['tickLabel'],
        }),
});

/**
Turn a seed into a style.
*/
export const defineStyle = createStyleFactory(vocabulary);
