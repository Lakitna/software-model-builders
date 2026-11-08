import { CHROME_BASE, RECIPES, STYLE_COLORS, withFontUi } from '@repo/styles';
import type { PyramidStyle } from './types';

const HYPER = "'Atkinson Hyperlegible'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * WCAG AAA classic: pure black/white grounds, Atkinson Hyperlegible (designed by the
 * Braille Institute for low-vision readers), oversized chips with 2px borders, and a
 * palette where every layer fill reaches â‰¥ 3:1 against the ground while all text pairs
 * reach â‰¥ 7:1. No jitter, no shadows, no decoration â€” maximum legibility.
 */
export const contrastStyle: PyramidStyle = {
    id: 'contrast',
    name: 'High contrast',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: HYPER, weight: 700, size: 21 },
            label: { family: HYPER, weight: 700, size: 15 },
            notes: { family: HYPER, weight: 400, size: 13, lineHeight: 18 },
            descriptor: { family: HYPER, weight: 400, size: 13, lineHeight: 18 },
            attribution: { family: HYPER, weight: 400, size: 10 },
        },
        fonts: [
            ['Atkinson Hyperlegible', 400],
            ['Atkinson Hyperlegible', 700],
        ],
    },
    canvas: STYLE_COLORS.contrast.canvas,
    ...RECIPES.contrast,
    // Wide ground-colored gaps between layers: every band reads as its own object.
    stroke: { layerOutline: 0, separatorWidth: 6 },
    legendRule: true,
    legendLeaders: undefined,
    layers: {
        colorSource: 'palette',
        palette: {
            // All â‰¥ 3:1 against white; Klein blue leads (also â‰¥ 7:1, so chip-less text works).
            light: STYLE_COLORS.contrast.fills.light,
            // All â‰¥ 3:1 against black.
            dark: STYLE_COLORS.contrast.fills.dark,
        },
    },
    layout: {
        baseUnit: 6,
        padding: 12,
        titleSpace: 60,
        descriptorSpace: 30,
        targetAspect: 1.4,
        heightAnchor: 430,
        minLayerHeight: 50,
        maxLayerHeight: 300,
        legendWidth: 400,
        legendGap: 24,
    },
    chrome: withFontUi(CHROME_BASE.contrast, `${HYPER}, ${STACK}`),
};
