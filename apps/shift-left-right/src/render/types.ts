/**
Shared shapes for the graph renderer, and the layout contract between geometry and painting.

`GraphGeom` is what `computeLayout` produces, what the SVG assembly reads, and what the editor
reuses for handles and hit-testing.
*/

import type { Pt } from '@repo/svg';
import type { GraphStyle, PlotCanvas } from '../styles/types';

export interface RenderOptions {
    style?: GraphStyle;
    isDark: boolean;
    /**
    Editing canvas keeps full layout (placeholders); exports collapse empty title/legend.
    */
    isEditing?: boolean;
    isTransparentBackground?: boolean;
    shouldDrawAttribution?: boolean;
    /**
    Exports may drop the title band and its text; the editing canvas always keeps the band.
    */
    readonly shouldIncludeTitle?: boolean;
    /**
    Exports may drop the legend block entirely; the editing canvas always shows it.
    */
    shouldIncludeLegend?: boolean;
}

export interface LegendRow {
    top: number;
    height: number;
    label: string;
    noteLines: string[];
}

/**
How a callout's text is anchored to its gate line, depending on how close the gate is to an edge.
*/
export type CalloutAnchor = 'start' | 'middle' | 'end';

/**
Where a callout sits horizontally: the gate it labels, the plot it must stay inside, and the text
width that decides whether centring would overflow.
*/
export interface CalloutRequest {
    readonly gateX: number;
    readonly plotX0: number;
    readonly plotX1: number;
    readonly maxWidth: number;
}

/**
 * Decide where an event callout's text sits relative to its gate line. A callout centred on the
 * gate would overflow the plot near the left/right edges (and drift away from the line), so there
 * it flips to hug the gate: left-aligned just right of the line on the left edge, right-aligned
 * just left of the line on the right edge. Returns the SVG `text-anchor` and the x to draw at.
 */
export function calloutAnchor(request: CalloutRequest): { anchor: CalloutAnchor; textX: number } {
    const { gateX, plotX0, plotX1, maxWidth } = request;
    const half = maxWidth / 2;
    const pad = 4;
    if (gateX < plotX0 + half) {
        return { anchor: 'start', textX: gateX + pad };
    }
    return gateX > plotX1 - half
        ? { anchor: 'end', textX: gateX - pad }
        : { anchor: 'middle', textX: gateX };
}

/**
A laid-out event callout: its gate x and the wrapped label/note lines drawn above the plot.
*/
export interface EventCallout {
    /**
    Model x (0..100) of the event, for the gate line.
    */
    x: number;
    /**
    How the label + note are anchored to the gate (see {@link calloutAnchor}).
    */
    anchor: CalloutAnchor;
    /**
    Pixel x the label + note are drawn at (the gate x, nudged inward near the edges).
    */
    textX: number;
    label: string;
    noteLines: string[];
}

export interface GraphGeom {
    width: number;
    height: number;
    /**
    Whether the layout reserved the title band; the paint pass reads this same boolean.
    */
    readonly hasTitle: boolean;
    /**
    Baseline y of the title text; the editing placeholder sits 5 px above it.
    */
    titleY: number;
    /**
    Y of the frame's bottom border; equals height when no attribution strip is reserved.
    */
    frameBottom: number;
    plotX0: number;
    plotY0: number;
    plotX1: number;
    plotY1: number;
    plotWidth: number;
    plotHeight: number;
    baselineY: number;
    /**
    Pixel x of each phase tick, in phase order.
    */
    phaseXs: number[];
    phaseLabelY: number;
    /**
    Y of the phase label row's bottom edge: the label baseline plus the role's line box. A drag
    released below it is the out-of-row removal gesture.
    */
    phaseBottom: number;
    /**
    Pixel x of each event gate, in event order.
    */
    eventXs: number[];
    /**
    Laid-out event callouts (label + wrapped note), in event order.
    */
    eventCallouts: EventCallout[];
    /**
    Baseline y of the event label line, and the top of the first note line (both above the plot).
    */
    eventLabelY: number;
    eventNoteTop: number;
    legendX: number;
    legendWidth: number;
    legendRows: LegendRow[];
    /**
    Y where the legend rows end (before any editor-only "+ Add curve" row).
    */
    legendBottom: number;
    style: GraphStyle;
    palette: PlotCanvas;
    isDark: boolean;
    toPx(x: number, y: number): Pt;
    fromPx(px: number, py: number): Pt;
}
