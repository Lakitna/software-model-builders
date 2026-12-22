/**
Black-and-white engineering drawing, hand-drawn and wall-art grade: wobbled ink lines, hatch
patterns instead of fills, a double border frame, lettering-architect handwriting with mono
annotations. The graph reads as a drawing sheet.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle } from '../vocabulary';

const HAND = "'Patrick Hand'";
const MONO = "'IBM Plex Mono'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const draftsmanStyle = defineStyle({
    id: 'draftsman',
    name: 'Draftsman',
    roles: {
        title: { family: HAND, weight: 400, size: STYLE_TITLE_SIZES.draftsman },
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
    // The drawing-sheet palette is shared; the plot keeps its own hint grey.
    canvas: {
        light: Object.assign(structuredClone(STYLE_COLORS.draftsman.canvas.light), {
            hint: '#74716a',
        }),
        dark: Object.assign(structuredClone(STYLE_COLORS.draftsman.canvas.dark), {
            hint: '#86827b',
        }),
    },
    recipe: 'draftsman',
    stroke: { curveOutline: 1.5 },
    extra: {
        curves: {
            colorSource: 'palette',
            palette: {
                // Selector swatches: the pencil tin (curves themselves are hatched, not filled).
                light: STYLE_COLORS.draftsman.fills.light,
                dark: STYLE_COLORS.draftsman.fills.dark,
            },
        },
        curveStrokeWidth: 1.5,
        pointRadius: 6,
    },
    layout: { titleSpace: 44, titleInkTop: 0.3182, phaseLabelGap: 32 },
    chromeFontUi: `${MONO}, ${STACK}`,
});
