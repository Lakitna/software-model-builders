/**
The style contract, and the one factory every style in this app is written through.

A style is chrome, never data: it changes how the plane looks, not what it says. The domain-agnostic
primitives (typography roles, fills, jitter, label treatment, frame, chrome tokens) come from
`@repo/styles`; what stays here is this builder's vocabulary — a region ramp, a marker, an axis — and
the shared recipe each style spreads so a new one starts inside the house look.
*/
import {
    RECIPES,
    type BaseStyle,
    type ChromeTokens,
    type FrameMode,
    type MultilineTypographyRole,
    type RecipeId,
    type TypographyRole,
} from '@repo/styles';

/**
What a mindset, an axis, a marker and the sheet itself are painted with. Every entry is a colour the
renderer reads for the active theme; nothing here is a size.
*/
interface MindsetsPalette {
    background: string;
    title: string;
    descriptor: string;
    axis: string;
    grid: string;
    tickLabel: string;
    axisTitle: string;
    regionLabel: string;
    /**
    Hand-drawn outlines, leader lines, hatch ink and label halos.
    */
    ink: string;
    chip: string;
    chipStroke: string;
    chipText: string;
    /**
    Line drawn between two regions, so a shared edge reads as one edge.
    */
    regionBorder: string;
    markerInk: string;
    markerGround: string;
    markerText: string;
    /**
    The hatch over an avoid zone.
    */
    avoid: string;
    hint: string;
}

interface MindsetsStroke {
    regionBorder: number;
    markerRing: number;
    leader: number;
}

interface MindsetsLayout {
    padding: number;
    /**
    Band reserved above the plot for the title.
    */
    titleSpace: number;
    plotWidth: number;
    plotHeight: number;
    margin: { top: number; right: number; bottom: number; left: number };
    /**
    Gap between the plot's bottom edge and the description.
    */
    descriptorSpace: number;
    markerRadius: number;
    iconSize: number;
    /**
    Gap between a region's icon and its label.
    */
    labelGap: number;
    tickGap: number;
    /**
    How far left of the plot the rotated y-axis title sits. Wide enough for the longest tick word.
    */
    axisTitleGap: number;
}

interface MindsetsRoles {
    title: TypographyRole;
    descriptor: MultilineTypographyRole;
    regionLabel: TypographyRole;
    axisTitle: TypographyRole;
    tickLabel: TypographyRole;
    markerLabel: MultilineTypographyRole;
}

/**
The style, specialized with this builder's palette, stroke vocabulary, layout and roles, plus the
one thing no other builder has: the region ramp.
*/
export type MindsetsStyle = BaseStyle<
    MindsetsPalette,
    MindsetsStroke,
    MindsetsLayout,
    MindsetsRoles
> & {
    /**
    Region colours, cycled by a region's index so a model with more mindsets than colours still gets
    a distinct-looking sheet.
    */
    regions: { light: readonly string[]; dark: readonly string[] };
};

export interface StyleSeed {
    readonly id: string;
    readonly name: string;
    readonly recipe: RecipeId;
    readonly frame?: FrameMode;
    readonly paper: { readonly light: string; readonly dark: string };
    readonly ink: { readonly light: string; readonly dark: string };
    readonly muted: { readonly light: string; readonly dark: string };
    readonly accent: { readonly light: string; readonly dark: string };
    readonly danger: { readonly light: string; readonly dark: string };
    readonly regions: { readonly light: readonly string[]; readonly dark: readonly string[] };
}

const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const ROLES: MindsetsRoles = {
    title: { family: '', weight: 700, size: 34 },
    descriptor: { family: '', weight: 400, size: 15, lineHeight: 22 },
    regionLabel: { family: '', weight: 700, size: 15 },
    axisTitle: { family: '', weight: 600, size: 14 },
    tickLabel: { family: '', weight: 400, size: 13 },
    markerLabel: { family: '', weight: 600, size: 13, lineHeight: 16 },
};

const STROKE: MindsetsStroke = { regionBorder: 1.5, markerRing: 3, leader: 1.5 };

const LAYOUT: MindsetsLayout = {
    padding: 28,
    titleSpace: 64,
    plotWidth: 1000,
    plotHeight: 560,
    margin: { top: 28, right: 48, bottom: 28, left: 176 },
    descriptorSpace: 64,
    markerRadius: 26,
    iconSize: 22,
    labelGap: 5,
    tickGap: 10,
    axisTitleGap: 136,
};

const chrome = (seed: StyleSeed, theme: 'light' | 'dark'): ChromeTokens => ({
    '--background': theme === 'dark' ? '#14171d' : '#f5f6f8',
    '--surface': theme === 'dark' ? '#1e232b' : '#ffffff',
    '--border': theme === 'dark' ? '#3a4250' : '#dfe3e8',
    '--text': theme === 'dark' ? '#e6e9ee' : '#1c1c1c',
    '--text-muted': theme === 'dark' ? '#9aa4b2' : '#5f6b7a',
    '--accent': seed.accent[theme],
    '--accent-ink': '#ffffff',
    '--danger': seed.danger[theme],
    '--hover': theme === 'dark' ? '#2a313c' : '#eef1f5',
    '--font-ui': STACK,
});

const palette = (seed: StyleSeed, theme: 'light' | 'dark'): MindsetsPalette => ({
    background: seed.paper[theme],
    title: seed.ink[theme],
    descriptor: seed.ink[theme],
    axis: seed.ink[theme],
    grid: seed.muted[theme],
    tickLabel: seed.ink[theme],
    axisTitle: seed.ink[theme],
    regionLabel: seed.ink[theme],
    ink: seed.ink[theme],
    chip: seed.paper[theme],
    chipStroke: seed.ink[theme],
    chipText: seed.ink[theme],
    // The gap between two regions is the paper showing through, as in the original.
    regionBorder: seed.paper[theme],
    markerInk: seed.ink[theme],
    markerGround: seed.paper[theme],
    markerText: seed.ink[theme],
    avoid: seed.danger[theme],
    hint: seed.muted[theme],
});

/**
Build a style: the shared recipe supplies fills, jitter, label treatment and frame; the seed
supplies the colours.
*/
export function createStyle(seed: StyleSeed): MindsetsStyle {
    const recipe = RECIPES[seed.recipe];
    return {
        id: seed.id,
        name: seed.name,
        typography: { fallback: STACK, roles: ROLES, fonts: [] },
        canvas: { light: palette(seed, 'light'), dark: palette(seed, 'dark') },
        ...recipe,
        frame: seed.frame ?? recipe.frame,
        stroke: STROKE,
        layout: LAYOUT,
        regions: seed.regions,
        chrome: { light: chrome(seed, 'light'), dark: chrome(seed, 'dark') },
    };
}
