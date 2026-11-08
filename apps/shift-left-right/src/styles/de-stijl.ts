import { CHROME_BASE, RECIPES, STYLE_COLORS, withFontUi } from '@repo/styles';
import type { GraphStyle } from './types';

const JOST = "'Jost'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * De Stijl (Rietveld / Mondriaan): flat primary fields separated by heavy black rules,
 * right angles only, geometric Jost lettering, an outer frame. The composition is a grid;
 * the graph is just in it.
 */
export const deStijlStyle: GraphStyle = {
    id: 'de-stijl',
    name: 'De Stijl',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: JOST, weight: 500, size: 21 },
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
    },
    // Paper, rule and ink tokens are shared; the plot keeps its own hint grey.
    canvas: {
        light: { ...STYLE_COLORS['de-stijl'].canvas.light, hint: '#6f6b62' },
        dark: { ...STYLE_COLORS['de-stijl'].canvas.dark, hint: '#7e7b73' },
    },
    ...RECIPES['de-stijl'],
    // Heavy black rules along the curve edges â€” the signature of the movement.
    stroke: { curveOutline: 10 },
    sparkles: undefined,
    curves: {
        colorSource: 'palette',
        palette: {
            light: STYLE_COLORS['de-stijl'].fills.light,
            dark: STYLE_COLORS['de-stijl'].fills.dark,
        },
    },
    layout: {
        plotWidth: 920,
        plotHeight: 460,
        margin: { top: 28, right: 76, bottom: 24, left: 64 },
        titleSpace: 44,
        titleGap: 18,
        phaseLabelGap: 32,
        legendGap: 28,
        eventLabelGap: 16,
        eventNoteLineH: 16,
        eventLeader: 10,
        eventBandPad: 8,
        eventCalloutMaxWidth: 200,
        legendRowGap: 12,
        legendSwatch: 16,
        legendSwatchGap: 10,
        legendRemoveZone: 42,
    },
    chrome: withFontUi(CHROME_BASE['de-stijl'], `${JOST}, ${STACK}`),
    curveStrokeWidth: 2,
    pointRadius: 6,
};
