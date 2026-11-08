/**
The canvas vocabulary every visual language paints.

A builder's palette takes one of these groups as its type: the three painters use the same shipped
token *names* (`background`, `title`, `ink`, the chip trio, `hint`) and add the tokens their own
geometry needs. No app declares a canvas palette type locally any more — `@repo/styles` owns the
vocabulary, so a shared renderer can reason about a canvas without an app-shaped import.

Deliberately not one flat interface: the pyramid never draws an axis, and forcing it to declare
tokens it will not paint is worse than a core plus groups. The token names are unchanged (`tam`
keeps `regionBorder`, the pyramid keeps `separator`); shared code reads a *role* through the
accessors below instead of assuming a name.
 */

/**
Every visual language paints these: the sheet ground, the title text, ink for hand-drawn work, and
the label chip's ground/border/text plus its hint line.
 */
export interface CanvasTokens {
    background: string;
    title: string;
    /**
    Ink for hand-drawn outlines, frames, leaders and hatch patterns.
    */
    ink: string;
    chip: string;
    chipStroke: string;
    chipText: string;
    hint: string;
}

/**
A vertical stack of fields (the pyramid): the gap between two fields and the secondary text under
the page.
 */
export interface PageCanvasTokens extends CanvasTokens {
    /**
    Line drawn between two stacked fields.
    */
    separator: string;
    /**
    Secondary text under the sheet (the pyramid's notes).
    */
    notes: string;
}

/**
A time/axis plot (the graph): axes, the numeric grid, phase boundaries and event callouts.
 */
export interface PlotCanvasTokens extends CanvasTokens {
    /**
    Foreground for the circular "+" editing badges. Defaults to eventLabel.
    */
    badgeForeground?: string;
    /**
    Axis lines + arrowheads.
    */
    axis: string;
    /**
    Numeric gridlines.
    */
    grid: string;
    /**
    Phase boundary separators.
    */
    phaseTick: string;
    phaseLabel: string;
    /**
    Vertical gate line + baseline diamond marker for a moment-in-time event.
    */
    eventLine: string;
    /**
    Event callout label text (above the plot).
    */
    eventLabel: string;
    tickLabel: string;
    axisTitle: string;
    /**
    In-plot curve label text colour (plain-halo styles) and the halo drawn behind it.
    */
    curveLabel: string;
    curveLabelHalo: string;
    legendText: string;
    legendMuted: string;
    legendSwatchStroke: string;
}

/**
A two-axis plane of regions and markers (the mindsets builder): axis furniture, the region borders,
the marker's own colours and the avoid-zone hatch.
 */
export interface MindsetsCanvasTokens extends CanvasTokens {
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
The sheet ground. Every painter calls it `background`.
 */
export function groundOf(canvas: CanvasTokens): string {
    return canvas.background;
}

/**
The ink: hand-drawn outlines, frames, leaders and hatch patterns. Every painter calls it `ink`.
 */
export function inkOf(canvas: CanvasTokens): string {
    return canvas.ink;
}

/**
The line drawn between two adjacent shapes — the pyramid's `separator`, the mindsets builder's
`regionBorder`. A plot has no such role (its `phaseTick` is the graph's own vocabulary).
 */
export function separatorOf(canvas: PageCanvasTokens | MindsetsCanvasTokens): string {
    return 'separator' in canvas ? canvas.separator : canvas.regionBorder;
}

/**
The app's secondary text token: the pyramid's `notes`, the graph's `legendMuted`, the mindsets
builder's `descriptor`.
 */
export function secondaryTextOf(
    canvas: PageCanvasTokens | PlotCanvasTokens | MindsetsCanvasTokens
): string {
    if ('notes' in canvas) {
        return canvas.notes;
    }
    return 'legendMuted' in canvas ? canvas.legendMuted : canvas.descriptor;
}
