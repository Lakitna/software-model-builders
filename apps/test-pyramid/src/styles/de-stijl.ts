import { CHROME_BASE, RECIPES, STYLE_COLORS, withFontUi } from '@repo/styles';
import type { PyramidStyle } from './types';

const JOST = "'Jost'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * De Stijl (Rietveld / Mondriaan): flat primary fields separated by heavy black rules,
 * right angles only, geometric Jost lettering, an outer frame and a vertical rule
 * dividing pyramid from legend. The composition is a grid; the pyramid is just in it.
 */
export const deStijlStyle: PyramidStyle = {
    id: 'de-stijl',
    name: 'De Stijl',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: JOST, weight: 500, size: 21 },
            label: { family: JOST, weight: 600, size: 15 },
            notes: { family: JOST, weight: 400, size: 12.5, lineHeight: 16 },
            descriptor: { family: JOST, weight: 400, size: 12.5, lineHeight: 16 },
            attribution: { family: JOST, weight: 400, size: 10 },
        },
        fonts: [
            ['Jost', 400],
            ['Jost', 500],
            ['Jost', 600],
        ],
    },
    // Paper, rule and ink tokens are shared; the pyramid sets its own hint grey.
    canvas: {
        light: { ...STYLE_COLORS['de-stijl'].canvas.light, hint: '#8d887c' },
        dark: STYLE_COLORS['de-stijl'].canvas.dark,
    },
    ...RECIPES['de-stijl'],
    stroke: { layerOutline: 10, separatorWidth: 6 },
    legendRule: true,
    legendLeaders: undefined,
    layers: {
        colorSource: 'palette',
        palette: {
            light: STYLE_COLORS['de-stijl'].fills.light,
            dark: STYLE_COLORS['de-stijl'].fills.dark,
        },
    },
    layout: {
        baseUnit: 6,
        padding: 24,
        titleSpace: 64,
        descriptorSpace: 30,
        targetAspect: 1.4,
        heightAnchor: 430,
        minLayerHeight: 50,
        maxLayerHeight: 300,
        legendWidth: 400,
        legendGap: 28,
    },
    chrome: withFontUi(CHROME_BASE['de-stijl'], `${JOST}, ${STACK}`),
};
