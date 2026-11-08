import { CHROME_BASE, RECIPES, STYLE_COLORS, withFontUi } from '@repo/styles';
import type { GraphStyle } from './types';

const BALOO = "'Baloo 2'";
const COMIC = "'Comic Neue'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * Cartoon: wobbly ink outlines around every curve, rounded corners, sticker-shadow bubble
 * labels and a saturated playful palette on warm paper. Drawn by an enthusiastic inker.
 */
export const toonStyle: GraphStyle = {
    id: 'toon',
    name: 'Cartoon',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: BALOO, weight: 800, size: 22 },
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
    },
    // Warm-paper cartoon palette is shared; the plot keeps its own hint grey.
    canvas: {
        light: { ...STYLE_COLORS.toon.canvas.light, hint: '#766f5e' },
        dark: { ...STYLE_COLORS.toon.canvas.dark, hint: '#7d879c' },
    },
    ...RECIPES.toon,
    stroke: { curveOutline: 4 },
    sparkles: undefined,
    curves: {
        colorSource: 'palette',
        palette: {
            light: STYLE_COLORS.toon.fills.light,
            // Dark mode: same candy, pushed to maximum saturation so the fills glow.
            dark: STYLE_COLORS.toon.fills.dark,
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
        eventNoteLineH: 17,
        eventLeader: 10,
        eventBandPad: 8,
        eventCalloutMaxWidth: 200,
        legendRowGap: 12,
        legendSwatch: 16,
        legendSwatchGap: 10,
        legendRemoveZone: 42,
    },
    chrome: withFontUi(CHROME_BASE.toon, `${BALOO}, ${STACK}`),
    curveStrokeWidth: 2,
    pointRadius: 6,
};
