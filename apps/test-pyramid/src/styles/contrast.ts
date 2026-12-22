/**
WCAG AAA classic: pure black/white grounds, Atkinson Hyperlegible (designed by the Braille
Institute for low-vision readers), oversized chips with 2px borders, and a palette where every layer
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
        label: { family: HYPER, weight: 700, size: 15 },
        notes: { family: HYPER, weight: 400, size: 13, lineHeight: 18 },
        descriptor: { family: HYPER, weight: 400, size: 13, lineHeight: 18 },
        attribution: { family: HYPER, weight: 400, size: 10 },
    },
    fonts: [
        ['Atkinson Hyperlegible', 400],
        ['Atkinson Hyperlegible', 700],
    ],
    canvas: STYLE_COLORS.contrast.canvas,
    recipe: 'contrast',
    // Wide ground-colored gaps between layers: every band reads as its own object.
    stroke: { layerOutline: 0, separatorWidth: 6 },
    extra: {
        legendRule: true,
        legendLeaders: undefined,
        layers: {
            colorSource: 'palette',
            palette: {
                // All ≥ 3:1 against white; Klein blue leads (also ≥ 7:1, so chip-less text works).
                light: STYLE_COLORS.contrast.fills.light,
                // All ≥ 3:1 against black.
                dark: STYLE_COLORS.contrast.fills.dark,
            },
        },
    },
    layout: { titleSpace: 60, titleInkTop: 0.388 },
    chromeFontUi: `${HYPER}, ${STACK}`,
});
