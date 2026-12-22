/**
De Stijl (Rietveld / Mondriaan): flat primary fields separated by heavy black rules, right angles
only, geometric Jost lettering, an outer frame. The composition is a grid; the graph is just in it.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle } from '../vocabulary';

const JOST = "'Jost'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const deStijlStyle = defineStyle({
    id: 'de-stijl',
    name: 'De Stijl',
    roles: {
        title: { family: JOST, weight: 500, size: STYLE_TITLE_SIZES['de-stijl'] },
        axisTitle: { family: JOST, weight: 500, size: 14 },
        phaseLabel: { family: JOST, weight: 600, size: 14 },
        eventLabel: { family: JOST, weight: 600, size: 13 },
        eventNote: { family: JOST, weight: 400, size: 12, lineHeight: 16 },
        tickLabel: { family: JOST, weight: 400, size: 12 },
        curveLabel: { family: JOST, weight: 600, size: 14 },
        legendLabel: { family: JOST, weight: 600, size: 14 },
        legendNote: { family: JOST, weight: 400, size: 12.5, lineHeight: 16 },
    },
    fonts: [
        ['Jost', 400],
        ['Jost', 500],
        ['Jost', 600],
    ],
    // Paper, rule and ink tokens are shared; the plot keeps its own hint grey.
    canvas: {
        light: Object.assign(structuredClone(STYLE_COLORS['de-stijl'].canvas.light), {
            hint: '#6f6b62',
        }),
        dark: Object.assign(structuredClone(STYLE_COLORS['de-stijl'].canvas.dark), {
            hint: '#7e7b73',
        }),
    },
    recipe: 'de-stijl',
    // Heavy black rules along the curve edges — the signature of the movement.
    stroke: { curveOutline: 10 },
    extra: {
        curves: {
            colorSource: 'palette',
            palette: {
                light: STYLE_COLORS['de-stijl'].fills.light,
                dark: STYLE_COLORS['de-stijl'].fills.dark,
            },
        },
        curveStrokeWidth: 2,
        pointRadius: 6,
    },
    layout: {
        titleSpace: 44,
        titleInkTop: 0.3659,
        phaseLabelGap: 32,
        legendGap: 28,
        eventNoteLineH: 16,
    },
    chromeFontUi: `${JOST}, ${STACK}`,
});
