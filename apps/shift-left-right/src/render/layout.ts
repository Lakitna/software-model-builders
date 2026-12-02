/**
Layout: every coordinate the renderer paints at, in one place.

`computeLayout` measures text (so it needs the style's real fonts), places the plot rect, the phase
bands, the event callout band and the legend rows, and returns a `GraphGeom`. Nothing here paints.
*/

import { type Pt, round2, styleFontSpec as fontSpec, wrapToWidth as wrapText } from '@repo/svg';
import { type GraphEvent, type GraphModel, phasePositions } from '../model';
import { getActiveStyle } from '../style-state';
import {
    type EventCallout,
    type GraphGeom,
    type LegendRow,
    type RenderOptions,
    calloutAnchor,
} from './types';

/**
How far a role's ink rises above its baseline, as a share of its size. This 0.7 is the type's ink
ascent, not the old `titleSpace` fraction the title baseline used to be placed with.
*/
const INK_ASCENT = 0.7;

/**
The baseline that keeps a title's ink top at `titleInkTop` of its band. The band owns the optical
margin, not the type: a size change moves the baseline, while `margin.top`, `titleSpace` and the
sheet's geometry stay put.
*/
function titleBaseline(marginTop: number, band: number, size: number, inkTop: number): number {
    return round2(marginTop + band * inkTop + size * INK_ASCENT);
}

export function computeLayout(model: GraphModel, options: RenderOptions): GraphGeom {
    const style = options.style ?? getActiveStyle();
    const palette = options.isDark ? style.canvas.dark : style.canvas.light;
    const L = style.layout;
    const R = style.typography.roles;

    const hasTitle =
        options.isEditing === true ||
        ((model.title ?? '').trim() !== '' && (options.shouldIncludeTitle ?? true));
    // The editing canvas always reserves the title band so the layout does not jump while the
    // title is being typed; exports collapse it when empty or excluded.
    const titleBand = hasTitle ? L.titleSpace + L.titleGap : 0;
    const titleY = titleBaseline(L.margin.top, L.titleSpace, R.title.size, L.titleInkTop);

    const plotX0 = L.margin.left;
    const { plotWidth } = L;
    const plotX1 = plotX0 + plotWidth;

    // Event callout band above the plot: the tallest callout (label line + wrapped note lines)
    // sets its height and pushes the plot down. Empty when there are no events; in edit mode a
    // band with at least one event reserves a single line so the plot does not jump when a note is
    // first typed. Notes are wrapped once here and reused by the renderer.
    const eventNoteFont = fontSpec(style, 'eventNote');
    const eventLabelLineH = R.eventLabel.size + 6;
    const eventCallouts: EventCallout[] = model.events.map((event: GraphEvent) => {
        // Use the raw horizontal map, NOT `toPx` — `toPx` is declared further down (it closes over
        // `baselineY`, which the band height below has not fixed yet), so calling it there is a TDZ
        // error. Horizontally toPx(x,0).x is just plotX0 + (x/100)*plotWidth.
        const gateX = plotX0 + (event.x / 100) * plotWidth;
        const { anchor, textX } = calloutAnchor({
            gateX,
            plotX0,
            plotX1,
            maxWidth: L.eventCalloutMaxWidth,
        });
        return {
            x: event.x,
            anchor,
            textX,
            label: event.label,
            noteLines: wrapText(event.note, L.eventCalloutMaxWidth, eventNoteFont),
        };
    });
    let eventBand = 0;
    if (model.events.length > 0) {
        const tallest = Math.max(
            ...eventCallouts.map(
                (callout) => eventLabelLineH + callout.noteLines.length * R.eventNote.lineHeight
            )
        );
        const reserved = options.isEditing === true ? Math.max(tallest, eventLabelLineH) : tallest;
        eventBand = L.eventLabelGap + reserved + L.eventBandPad;
    }

    const plotY0 = L.margin.top + titleBand + eventBand;
    const { plotHeight } = L;
    const plotY1 = plotY0 + plotHeight;
    const baselineY = plotY1;

    const toPx = (x: number, y: number): Pt => ({
        x: plotX0 + (x / 100) * plotWidth,
        y: baselineY - (y / 100) * plotHeight,
    });
    const fromPx = (px: number, py: number): Pt => ({
        x: ((px - plotX0) / plotWidth) * 100,
        y: ((baselineY - py) / plotHeight) * 100,
    });

    const phaseXs = phasePositions(model.phases.length).map((position) => toPx(position, 0).x);
    const phaseLabelY = plotY1 + L.phaseLabelGap;

    // Event geometry: gate x per event, plus the label/note baselines inside the band above the
    // plot. The leader tick runs from the callout block's bottom down toward the plot top.
    const eventXs = model.events.map((event) => toPx(event.x, 0).x);
    const eventLabelY = L.margin.top + titleBand + L.eventLabelGap;
    const eventNoteTop = eventLabelY + 6;

    // Legend block below the phase labels. Rows are laid out in DISPLAY order (front-most curve
    // first), matching how renderGraphSvg paints them; consumers index this array by display slot.
    // Exports can drop the whole block (includeLegend false); the editor always keeps it.
    const legendX = plotX0;
    const legendWidth = plotWidth - (L.legendSwatch + L.legendSwatchGap) - L.legendRemoveZone;
    const noteFont = fontSpec(style, 'legendNote');
    const labelLineH = R.legendLabel.size + 6;
    const noteLineH = R.legendNote.lineHeight;
    const phaseBottom = phaseLabelY + (R.phaseLabel.size + 6);
    const isIncludeLegend = options.shouldIncludeLegend ?? true;
    const legendTop = isIncludeLegend ? phaseBottom + L.legendGap : phaseBottom;

    let cursor = legendTop;
    const legendRows: LegendRow[] = isIncludeLegend
        ? model.curves
              .keys()
              .toArray()
              .toReversed()
              .map((curveIndex) => {
                  const curve = model.curves[curveIndex];
                  const noteLines = wrapText(curve.notes, legendWidth, noteFont);
                  const height = labelLineH + noteLines.length * noteLineH + L.legendRowGap;
                  const row: LegendRow = { top: cursor, height, label: curve.label, noteLines };
                  cursor += height;
                  return row;
              })
        : [];

    const legendBottom = legendRows.length > 0 ? cursor : legendTop;
    // In the editor the legend reserves one extra row for the "+ Add curve" affordance.
    const legendRowH = labelLineH + noteLineH + 8;
    const contentBottom = options.isEditing === true ? legendBottom + legendRowH : legendBottom;
    const width = L.margin.left + plotWidth + L.margin.right;
    // The frame hugs the artwork; exports reserve a small strip below its bottom border for the
    // attribution notice.
    const frameBottom = contentBottom + L.margin.bottom;
    const height = options.shouldDrawAttribution === true ? frameBottom + 18 : frameBottom;

    return {
        width,
        height,
        hasTitle,
        titleY,
        frameBottom,
        plotX0,
        plotY0,
        plotX1,
        plotY1,
        plotWidth,
        plotHeight,
        baselineY,
        phaseXs,
        phaseLabelY,
        phaseBottom,
        eventXs,
        eventCallouts,
        eventLabelY,
        eventNoteTop,
        legendX,
        legendWidth,
        legendRows,
        legendBottom,
        style,
        palette,
        isDark: options.isDark,
        toPx,
        fromPx,
    };
}
