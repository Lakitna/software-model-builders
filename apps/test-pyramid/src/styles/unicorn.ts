import { CHROME_BASE, RECIPES, STYLE_COLORS, withFontUi } from '@repo/styles';
import type { PyramidStyle } from './types';

const FREDOKA = "'Fredoka'";
const QUICKSAND = "'Quicksand'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * Unicorn: maximum candy. Every layer is its own diagonal pastel rainbow, bubbles
 * have pink sticker shadows, glitter is scattered across the whole sheet, and Fredoka
 * rounds everything within an inch of its life. Unapologetically too much â€” that is the
 * point. Text contrast stays readable (deep plum on white bubbles) per the house rules.
 */
export const unicornStyle: PyramidStyle = {
    id: 'unicorn',
    name: 'Unicorn',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: FREDOKA, weight: 700, size: 23 },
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
    },
    // Candy palette is shared; the pyramid sets its own hint pink.
    canvas: {
        light: { ...STYLE_COLORS.unicorn.canvas.light, hint: '#c98fd6' },
        dark: { ...STYLE_COLORS.unicorn.canvas.dark, hint: '#8a5fa8' },
    },
    ...RECIPES.unicorn,
    stroke: { layerOutline: 4, separatorWidth: 2 },
    legendRule: false,
    legendLeaders: undefined,
    sparkles: {
        count: 50,
        colors: ['#ffffff', '#ffd6f5', '#fff3b0'],
        opacity: 0.8,
        minSize: 3,
        maxSize: 8,
    },
    layers: {
        colorSource: 'palette',
        palette: {
            // Swatch strip + fallback fills: candy solids near the gradient midpoints.
            light: STYLE_COLORS.unicorn.fills.light,
            dark: STYLE_COLORS.unicorn.fills.dark,
        },
    },
    layout: {
        baseUnit: 6,
        padding: 18,
        titleSpace: 48,
        descriptorSpace: 30,
        targetAspect: 1.4,
        heightAnchor: 430,
        minLayerHeight: 52,
        maxLayerHeight: 300,
        legendWidth: 400,
        legendGap: 24,
    },
    chrome: withFontUi(CHROME_BASE.unicorn, `${FREDOKA}, ${STACK}`),
};
