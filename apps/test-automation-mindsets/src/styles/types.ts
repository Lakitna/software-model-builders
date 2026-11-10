/**
The style contract: one `MindsetsStyle` object fully describes a visual language.

A style is chrome, never data: it changes how the plane looks, not what it says. The domain-agnostic
primitives (typography roles, fills, jitter, label treatment, frame, chrome tokens) come from
`@repo/styles`; what stays here is this builder's vocabulary — a region ramp, a marker, an axis — and
the types the factory and the vocabulary are generic over.
*/
import type {
    BaseStyle,
    CanvasTokens,
    MultilineTypographyRole,
    TypographyRole,
} from '@repo/styles';

/**
The mindsets canvas: the shared sheet tokens plus the plane's own axes, regions and markers.
*/
export interface MindsetsCanvas extends CanvasTokens {
    descriptor: string;
    axis: string;
    grid: string;
    tickLabel: string;
    axisTitle: string;
    regionLabel: string;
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
}

/**
The plane's role map.
*/
export interface MindsetsRoles {
    title: TypographyRole;
    descriptor: MultilineTypographyRole;
    regionLabel: TypographyRole;
    axisTitle: TypographyRole;
    tickLabel: TypographyRole;
    markerLabel: MultilineTypographyRole;
}

export interface MindsetsStroke {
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

export interface MindsetsLayout {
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

/**
The one thing no other builder has: the region ramp.
*/
export interface MindsetsExtra {
    /**
    Region colours, cycled by a region's index so a model with more mindsets than colours still gets
    a distinct-looking sheet.
    */
    regions: { light: readonly string[]; dark: readonly string[] };
}

/**
 * The style, specialized with this builder's palette, stroke vocabulary, layout and roles, plus the
 * region ramp.
 */
export type MindsetsStyle = BaseStyle<
    MindsetsCanvas,
    MindsetsStroke,
    MindsetsLayout,
    MindsetsRoles
> &
    MindsetsExtra;
