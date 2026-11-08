import { CHROME_BASE, RECIPES, STYLE_COLORS, withFontUi } from '@repo/styles';
import type { GraphStyle } from './types';

const HYPER = "'Atkinson Hyperlegible'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * WCAG AAA classic: pure black/white grounds, Atkinson Hyperlegible (designed by the
 * Braille Institute for low-vision readers), oversized chips with 2px borders, and a
 * palette where every curve fill reaches â‰¥ 3:1 against the ground while all text pairs
 * reach â‰¥ 7:1. No jitter, no shadows, no decoration â€” maximum legibility.
 */
export const contrastStyle: GraphStyle = {
    id: 'contrast',
    name: 'High contrast',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: HYPER, weight: 700, size: 21 },
            axisTitle: { family: HYPER, weight: 700, size: 14 },
            phaseLabel: { family: HYPER, weight: 700, size: 14 },
            eventLabel: { family: HYPER, weight: 700, size: 13 },
            eventNote: { family: HYPER, weight: 400, size: 12, lineHeight: 18 },
            tickLabel: { family: HYPER, weight: 400, size: 12 },
            curveLabel: { family: HYPER, weight: 700, size: 14 },
            legendLabel: { family: HYPER, weight: 700, size: 14 },
            legendNote: { family: HYPER, weight: 400, size: 13, lineHeight: 18 },
        },
        fonts: [
            ['Atkinson Hyperlegible', 400],
            ['Atkinson Hyperlegible', 700],
        ],
    },
    canvas: STYLE_COLORS.contrast.canvas,
    ...RECIPES.contrast,
    stroke: { curveOutline: 0 },
    sparkles: undefined,
    curves: {
        colorSource: 'palette',
        palette: {
            // All â‰¥ 3:1 against white; Klein blue leads (also â‰¥ 7:1, so chip-less text works).
            light: STYLE_COLORS.contrast.fills.light,
            // All â‰¥ 3:1 against black.
            dark: STYLE_COLORS.contrast.fills.dark,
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
        eventNoteLineH: 18,
        eventLeader: 10,
        eventBandPad: 8,
        eventCalloutMaxWidth: 220, // Atkinson runs wide
        legendRowGap: 12,
        legendSwatch: 18,
        legendSwatchGap: 10,
        legendRemoveZone: 42,
    },
    chrome: withFontUi(CHROME_BASE.contrast, `${HYPER}, ${STACK}`),
    curveStrokeWidth: 3.5,
    pointRadius: 7,
};
