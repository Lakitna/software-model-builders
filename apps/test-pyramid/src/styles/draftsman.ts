import { CHROME_BASE, RECIPES, STYLE_COLORS, withFontUi } from '@repo/styles';
import type { PyramidStyle } from './types';

const HAND = "'Patrick Hand'";
const MONO = "'IBM Plex Mono'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * Black-and-white engineering drawing, hand-drawn and wall-art grade: wobbled ink lines,
 * hatch patterns instead of fills, a double border frame, lettering-architect handwriting
 * with mono annotations. The pyramid reads as a drawing sheet.
 */
export const draftsmanStyle: PyramidStyle = {
    id: 'draftsman',
    name: 'Draftsman',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: HAND, weight: 400, size: 22 },
            label: { family: HAND, weight: 400, size: 16 },
            notes: { family: MONO, weight: 400, size: 11.5, lineHeight: 15 },
            descriptor: { family: MONO, weight: 400, size: 11.5, lineHeight: 15 },
            attribution: { family: MONO, weight: 400, size: 9.5 },
        },
        fonts: [
            ['Patrick Hand', 400],
            ['IBM Plex Mono', 400],
        ],
    },
    // The drawing-sheet palette is shared; the pyramid sets its own hint grey.
    canvas: {
        light: { ...STYLE_COLORS.draftsman.canvas.light, hint: '#a8a49a' },
        dark: STYLE_COLORS.draftsman.canvas.dark,
    },
    ...RECIPES.draftsman,
    stroke: { layerOutline: 1.5, separatorWidth: 1 },
    legendRule: false,
    // Engineering drawing: thin graphite-gray leader lines (lighter than the ink outlines)
    // from each band to its annotation.
    legendLeaders: { width: 0.9, color: { light: '#8a867c', dark: '#8a857a' } },
    layers: {
        colorSource: 'palette',
        palette: {
            // Selector swatches: the pencil tin (layers themselves are hatched, not filled).
            light: STYLE_COLORS.draftsman.fills.light,
            dark: STYLE_COLORS.draftsman.fills.dark,
        },
    },
    layout: {
        baseUnit: 6,
        padding: 20,
        titleSpace: 50,
        descriptorSpace: 30,
        targetAspect: 1.4,
        heightAnchor: 430,
        minLayerHeight: 50,
        maxLayerHeight: 300,
        legendWidth: 400,
        legendGap: 24,
    },
    chrome: withFontUi(CHROME_BASE.draftsman, `${MONO}, ${STACK}`),
};
