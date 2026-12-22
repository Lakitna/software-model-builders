/**
Unicorn: maximum candy. Every curve is its own diagonal pastel rainbow, bubbles have pink sticker
shadows, glitter is scattered across the whole sheet, and Fredoka rounds everything within an inch of
its life. Unapologetically too much — that is the point. Text contrast stays readable (deep plum on
white bubbles) per the house rules.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle } from '../vocabulary';

const FREDOKA = "'Fredoka'";
const QUICKSAND = "'Quicksand'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const unicornStyle = defineStyle({
    id: 'unicorn',
    name: 'Unicorn',
    roles: {
        title: { family: FREDOKA, weight: 700, size: STYLE_TITLE_SIZES.unicorn },
        axisTitle: { family: FREDOKA, weight: 600, size: 14 },
        phaseLabel: { family: FREDOKA, weight: 600, size: 14 },
        eventLabel: { family: FREDOKA, weight: 700, size: 13 },
        eventNote: { family: QUICKSAND, weight: 400, size: 12, lineHeight: 16 },
        tickLabel: { family: QUICKSAND, weight: 500, size: 12 },
        curveLabel: { family: FREDOKA, weight: 600, size: 15 },
        legendLabel: { family: FREDOKA, weight: 600, size: 14 },
        legendNote: { family: QUICKSAND, weight: 500, size: 13, lineHeight: 17 },
    },
    fonts: [
        ['Fredoka', 400],
        ['Fredoka', 600],
        ['Fredoka', 700],
        ['Quicksand', 400],
        ['Quicksand', 500],
    ],
    // Candy palette is shared; the plot keeps its own hint plum.
    canvas: {
        light: Object.assign(structuredClone(STYLE_COLORS.unicorn.canvas.light), {
            hint: '#835d8b',
        }),
        dark: Object.assign(structuredClone(STYLE_COLORS.unicorn.canvas.dark), {
            hint: '#9a75b4',
        }),
    },
    recipe: 'unicorn',
    stroke: { curveOutline: 4 },
    sparkles: {
        count: 50,
        colors: ['#ffffff', '#ffd6f5', '#fff3b0'],
        opacity: 0.8,
        minSize: 3,
        maxSize: 8,
    },
    extra: {
        curves: {
            colorSource: 'palette',
            palette: {
                // Swatch strip + fallback fills: candy solids near the gradient midpoints.
                light: STYLE_COLORS.unicorn.fills.light,
                dark: STYLE_COLORS.unicorn.fills.dark,
            },
        },
        curveStrokeWidth: 2,
        pointRadius: 6,
    },
    layout: { titleSpace: 44, titleInkTop: 0.3341, phaseLabelGap: 32, eventNoteLineH: 16 },
    chromeFontUi: `${FREDOKA}, ${STACK}`,
});
