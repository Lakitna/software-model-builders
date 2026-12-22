/**
Unicorn: maximum candy. Every layer is its own diagonal pastel rainbow, bubbles have pink sticker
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
        label: { family: FREDOKA, weight: 600, size: 15 },
        notes: { family: QUICKSAND, weight: 500, size: 13, lineHeight: 17 },
        descriptor: { family: QUICKSAND, weight: 400, size: 12.5, lineHeight: 16 },
        attribution: { family: QUICKSAND, weight: 400, size: 10 },
    },
    fonts: [
        ['Fredoka', 400],
        ['Fredoka', 600],
        ['Fredoka', 700],
        ['Quicksand', 400],
        ['Quicksand', 500],
    ],
    // Candy palette is shared; the pyramid sets its own hint pink.
    canvas: {
        light: Object.assign(structuredClone(STYLE_COLORS.unicorn.canvas.light), {
            hint: '#c98fd6',
        }),
        dark: Object.assign(structuredClone(STYLE_COLORS.unicorn.canvas.dark), {
            hint: '#8a5fa8',
        }),
    },
    recipe: 'unicorn',
    stroke: { layerOutline: 4, separatorWidth: 2 },
    sparkles: {
        count: 50,
        colors: ['#ffffff', '#ffd6f5', '#fff3b0'],
        opacity: 0.8,
        minSize: 3,
        maxSize: 8,
    },
    extra: {
        legendRule: false,
        legendLeaders: undefined,
        layers: {
            colorSource: 'palette',
            palette: {
                // Swatch strip + fallback fills: candy solids near the gradient midpoints.
                light: STYLE_COLORS.unicorn.fills.light,
                dark: STYLE_COLORS.unicorn.fills.dark,
            },
        },
    },
    layout: { padding: 18, titleInkTop: 0.29, minLayerHeight: 52 },
    chromeFontUi: `${FREDOKA}, ${STACK}`,
});
