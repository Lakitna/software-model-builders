/**
WCAG AAA classic: pure black/white grounds, Atkinson Hyperlegible (designed by the Braille
Institute for low-vision readers), oversized chips with 2px borders, and a palette where every curve
fill reaches ≥ 3:1 against the ground while all text pairs reach ≥ 7:1. No jitter, no shadows, no
decoration — maximum legibility.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle } from '../vocabulary';

const HYPER = "'Atkinson Hyperlegible'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const contrastStyle = defineStyle({
    id: 'contrast',
    name: 'High contrast',
    roles: {
        title: { family: HYPER, weight: 700, size: STYLE_TITLE_SIZES.contrast },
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
    canvas: STYLE_COLORS.contrast.canvas,
    recipe: 'contrast',
    stroke: { curveOutline: 0 },
    extra: {
        curves: {
            colorSource: 'palette',
            palette: {
                // All ≥ 3:1 against white; Klein blue leads (also ≥ 7:1, so chip-less text works).
                light: STYLE_COLORS.contrast.fills.light,
                // All ≥ 3:1 against black.
                dark: STYLE_COLORS.contrast.fills.dark,
            },
        },
        curveStrokeWidth: 3.5,
        pointRadius: 7,
    },
    // Atkinson runs wide; a wider callout and swatch keep the legend readable.
    layout: {
        titleSpace: 44,
        titleInkTop: 0.3659,
        phaseLabelGap: 32,
        eventNoteLineH: 18,
        eventCalloutMaxWidth: 220,
        legendSwatch: 18,
    },
    chromeFontUi: `${HYPER}, ${STACK}`,
});
