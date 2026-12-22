/**
De Stijl: rectangles of primary colour with thick black rules, on cream. The planes are flat fields,
so the 3px rule does the work a gradient would do elsewhere.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle, mindsetsCanvas } from '../vocabulary';

const { canvas, red, blue, blueDeep, yellow, black, paper, paperWarm } = STYLE_COLORS['de-stijl'];

const JOST = "'Jost'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const deStijlStyle = defineStyle({
    id: 'de-stijl',
    name: 'De Stijl',
    recipe: 'de-stijl',
    canvas: mindsetsCanvas({
        paper: { light: canvas.light.background, dark: canvas.dark.background },
        ink: { light: canvas.light.ink, dark: canvas.dark.separator },
        text: { light: canvas.light.notes, dark: canvas.dark.notes },
        chip: { light: canvas.light.chip, dark: canvas.dark.chip },
        // Dark ink is the cream separator (an icon on the plane); labels need the dark chipText
        // (#0b0b0b on the cream chip, 17.4:1).
        chipText: { light: canvas.light.chipText, dark: canvas.dark.chipText },
        // The plate's edge is black on the cream plate (16.7:1); light repeats today's ink so it
        // stays pixel-identical.
        chipStroke: { light: canvas.light.chipStroke, dark: canvas.dark.chipStroke },
        muted: { light: canvas.light.hint, dark: canvas.dark.hint },
        danger: { light: red, dark: '#ff5a55' },
    }),
    stroke: { regionOutline: 3 },
    // No shared base for this look: the shell takes the cream the model sits on.
    chrome: {
        base: 'classic',
        light: {
            '--accent': red,
            '--background': '#e9e4d6',
            '--surface': '#f4f1e8',
            '--border': '#111111',
            '--hover': '#e2ddcd',
        },
        dark: {
            '--accent': '#ff5a55',
            '--background': '#080808',
            '--surface': '#161616',
            '--border': '#f4f1e8',
            '--hover': '#242424',
        },
    },
    fonts: [
        ['Jost', 400],
        ['Jost', 500],
        ['Jost', 600],
    ],
    roles: {
        title: { family: JOST, weight: 600, size: STYLE_TITLE_SIZES['de-stijl'] },
        descriptor: { family: JOST, weight: 400, size: 15, lineHeight: 22 },
        regionLabel: { family: JOST, weight: 600, size: 15 },
        axisTitle: { family: JOST, weight: 500, size: 14 },
        tickLabel: { family: JOST, weight: 400, size: 13 },
        markerLabel: { family: JOST, weight: 500, size: 13, lineHeight: 16 },
    },
    chromeFontUi: `${JOST}, ${STACK}`,
    extra: {
        // Fields of primary colour: the sheet's own five, in this app's reading order.
        regions: {
            light: [red, blue, yellow, black, paper],
            dark: [red, blueDeep, yellow, paperWarm, canvas.dark.background],
        },
    },
});
