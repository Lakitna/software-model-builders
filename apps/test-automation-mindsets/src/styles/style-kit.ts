/**
The style contract, and the one factory every style in this app is written through.

A style is chrome, never data: it changes how the plane looks, not what it says. The domain-agnostic
primitives (typography roles, fills, jitter, label treatment, frame, chrome tokens) come from
`@repo/styles`; what stays here is this builder's vocabulary — a region ramp, a marker, an axis — and
the shared recipe each style spreads so a new one starts inside the house look.
*/
import {
    CHROME_BASE,
    RECIPES,
    withFontUi,
    type BaseStyle,
    type ChromeBaseTokens,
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
    /**
    Paper-coloured line between two regions; the gap reads as the sheet showing through.
    */
    regionBorder: number;
    /**
    Ink outline around each region, drawn instead of the paper gap when a style has one.
    */
    regionOutline: number;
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
    /**
    Content colour for the title, the description, ticks and axis names. Defaults to `ink`; a style
    whose ink is always dark (cartoon) needs a light one at night.
    */
    readonly text?: { readonly light: string; readonly dark: string };
    /**
    Ground for labels, the marker disc and the bubbles. Defaults to `paper`.
    */
    readonly chip?: { readonly light: string; readonly dark: string };
    readonly muted: { readonly light: string; readonly dark: string };
    readonly accent: { readonly light: string; readonly dark: string };
    readonly danger: { readonly light: string; readonly dark: string };
    readonly regions: { readonly light: readonly string[]; readonly dark: readonly string[] };
    /**
    Ink outline around every region. Zero keeps the paper gap, which is what the flat styles use.
    */
    readonly outline?: number;
    /**
    `[family, weight]` faces to load before the first paint and embed in exports.
    */
    readonly fonts?: readonly [string, number][];
    /**
    Role overrides for a style whose type is part of its character.
    */
    readonly roles?: Partial<MindsetsRoles>;
    /**
    The style's own UI stack, when its type should reach the chrome beside the canvas.
    */
    readonly uiFont?: string;
    /**
    Shell identity. Defaults to the shared base under this style's id, falling back to `classic`.
    */
    readonly chrome?: ChromeSeed;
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

const STROKE: MindsetsStroke = {
    regionBorder: 1.5,
    regionOutline: 0,
    markerRing: 3,
    leader: 1.5,
};

const LAYOUT: MindsetsLayout = {
    padding: 28,
    titleSpace: 64,
    plotWidth: 1000,
    plotHeight: 560,
    margin: { top: 28, right: 48, bottom: 28, left: 176 },
    descriptorSpace: 64,
    markerRadius: 32,
    iconSize: 22,
    labelGap: 5,
    tickGap: 10,
    axisTitleGap: 136,
};

/**
A style's shell identity: the shared base for that look, plus any divergence this app wants.
*/
interface ChromeSeed {
    readonly base?: keyof typeof CHROME_BASE;
    readonly light?: Partial<ChromeBaseTokens>;
    readonly dark?: Partial<ChromeBaseTokens>;
}

const isChromeBaseId = (id: string): id is keyof typeof CHROME_BASE =>
    Object.hasOwn(CHROME_BASE, id);

const chrome = (seed: StyleSeed): { light: ChromeTokens; dark: ChromeTokens } => {
    const baseId = seed.chrome?.base ?? (isChromeBaseId(seed.id) ? seed.id : 'classic');
    // The accent is the style's own, then anything the seed spells out wins over that.
    return withFontUi(CHROME_BASE[baseId], seed.uiFont ?? STACK, {
        light: { '--accent': seed.accent.light, ...seed.chrome?.light },
        dark: { '--accent': seed.accent.dark, ...seed.chrome?.dark },
    });
};

const palette = (seed: StyleSeed, theme: 'light' | 'dark'): MindsetsPalette => {
    const text = (seed.text ?? seed.ink)[theme];
    const chip = (seed.chip ?? seed.paper)[theme];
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
        chipStroke: ink,
        chipText: ink,
        // The gap between two regions is the paper showing through, as in the original.
        regionBorder: seed.paper[theme],
        markerInk: ink,
        markerGround: chip,
        markerText: ink,
        avoid: seed.danger[theme],
        hint: seed.muted[theme],
    };
};

/**
Build a style: the shared recipe supplies fills, jitter, label treatment and frame; the seed
supplies the colours.
*/
export function createStyle(seed: StyleSeed): MindsetsStyle {
    const recipe = RECIPES[seed.recipe];
    return {
        id: seed.id,
        name: seed.name,
        typography: {
            fallback: STACK,
            roles: { ...ROLES, ...seed.roles },
            fonts: seed.fonts === undefined ? [] : [...seed.fonts],
        },
        canvas: { light: palette(seed, 'light'), dark: palette(seed, 'dark') },
        ...recipe,
        frame: seed.frame ?? recipe.frame,
        stroke: { ...STROKE, regionOutline: seed.outline ?? 0 },
        layout: LAYOUT,
        regions: seed.regions,
        chrome: chrome(seed),
    };
}
