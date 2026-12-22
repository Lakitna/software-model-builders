/**
Cartoon: wobbly ink outlines around every curve, rounded corners, sticker-shadow bubble labels and a
saturated playful palette on warm paper. Drawn by an enthusiastic inker.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle } from '../vocabulary';

const BALOO = "'Baloo 2'";
const COMIC = "'Comic Neue'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const toonStyle = defineStyle({
    id: 'toon',
    name: 'Cartoon',
    roles: {
        title: { family: BALOO, weight: 800, size: STYLE_TITLE_SIZES.toon },
        axisTitle: { family: BALOO, weight: 600, size: 14 },
        phaseLabel: { family: BALOO, weight: 600, size: 14 },
        eventLabel: { family: BALOO, weight: 800, size: 13 },
        eventNote: { family: COMIC, weight: 400, size: 12.5, lineHeight: 17 },
        tickLabel: { family: COMIC, weight: 700, size: 12 },
        curveLabel: { family: BALOO, weight: 600, size: 15 },
        legendLabel: { family: BALOO, weight: 600, size: 14 },
        legendNote: { family: COMIC, weight: 400, size: 13, lineHeight: 17 },
    },
    fonts: [
        ['Baloo 2', 600],
        ['Baloo 2', 800],
        ['Comic Neue', 400],
        ['Comic Neue', 700],
    ],
    // Warm-paper cartoon palette is shared; the plot keeps its own hint grey.
    canvas: {
        light: Object.assign(structuredClone(STYLE_COLORS.toon.canvas.light), {
            hint: '#766f5e',
        }),
        dark: Object.assign(structuredClone(STYLE_COLORS.toon.canvas.dark), {
            hint: '#7d879c',
        }),
    },
    recipe: 'toon',
    stroke: { curveOutline: 4 },
    extra: {
        curves: {
            colorSource: 'palette',
            palette: {
                light: STYLE_COLORS.toon.fills.light,
                // Dark mode: same candy, pushed to maximum saturation so the fills glow.
                dark: STYLE_COLORS.toon.fills.dark,
            },
        },
        curveStrokeWidth: 2,
        pointRadius: 6,
    },
    layout: { titleSpace: 44, titleInkTop: 0.35, phaseLabelGap: 32, eventNoteLineH: 17 },
    chromeFontUi: `${BALOO}, ${STACK}`,
});
