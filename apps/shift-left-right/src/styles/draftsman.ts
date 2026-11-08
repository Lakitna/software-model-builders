import { CHROME_BASE, RECIPES, STYLE_COLORS, withFontUi } from '@repo/styles';
import type { GraphStyle } from './types';

const HAND = "'Patrick Hand'";
const MONO = "'IBM Plex Mono'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * Black-and-white engineering drawing, hand-drawn and wall-art grade: wobbled ink lines,
 * hatch patterns instead of fills, a double border frame, lettering-architect handwriting
 * with mono annotations. The graph reads as a drawing sheet.
 */
export const draftsmanStyle: GraphStyle = {
    id: 'draftsman',
    name: 'Draftsman',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: HAND, weight: 400, size: 24 },
            axisTitle: { family: HAND, weight: 400, size: 16 },
            phaseLabel: { family: HAND, weight: 400, size: 16 },
            eventLabel: { family: HAND, weight: 400, size: 15 },
            eventNote: { family: MONO, weight: 400, size: 11.5, lineHeight: 15 },
            tickLabel: { family: MONO, weight: 400, size: 11.5 },
            curveLabel: { family: HAND, weight: 400, size: 16 },
            legendLabel: { family: HAND, weight: 400, size: 15 },
            legendNote: { family: MONO, weight: 400, size: 11.5, lineHeight: 15 },
        },
        fonts: [
            ['Patrick Hand', 400],
            ['IBM Plex Mono', 400],
        ],
    },
    // The drawing-sheet palette is shared; the plot keeps its own hint grey.
    canvas: {
        light: { ...STYLE_COLORS.draftsman.canvas.light, hint: '#74716a' },
        dark: { ...STYLE_COLORS.draftsman.canvas.dark, hint: '#86827b' },
    },
    ...RECIPES.draftsman,
    stroke: { curveOutline: 1.5 },
    sparkles: undefined,
    curves: {
        colorSource: 'palette',
        palette: {
            // Selector swatches: the pencil tin (curves themselves are hatched, not filled).
            light: STYLE_COLORS.draftsman.fills.light,
            dark: STYLE_COLORS.draftsman.fills.dark,
        },
    },
    layout: {
        plotWidth: 920,
        plotHeight: 460,
        margin: { top: 28, right: 76, bottom: 24, left: 64 },
        titleSpace: 44,
        titleGap: 18,
        phaseLabelGap: 32,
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
    },
    chrome: withFontUi(CHROME_BASE.draftsman, `${MONO}, ${STACK}`),
    curveStrokeWidth: 1.5,
    pointRadius: 6,
};
