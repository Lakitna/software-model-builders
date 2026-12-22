/**
De Stijl (Rietveld / Mondriaan): flat primary fields separated by heavy black rules, right angles
only, geometric Jost lettering, an outer frame and a vertical rule dividing pyramid from legend. The
composition is a grid; the pyramid is just in it.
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
    // Paper, rule and ink tokens are shared; the pyramid sets its own hint grey.
    canvas: {
        light: Object.assign(structuredClone(STYLE_COLORS['de-stijl'].canvas.light), {
            hint: '#8d887c',
        }),
        dark: STYLE_COLORS['de-stijl'].canvas.dark,
    },
    recipe: 'de-stijl',
    stroke: { layerOutline: 10, separatorWidth: 6 },
    extra: {
        legendRule: true,
        legendLeaders: undefined,
        layers: {
            colorSource: 'palette',
            palette: {
                light: STYLE_COLORS['de-stijl'].fills.light,
                dark: STYLE_COLORS['de-stijl'].fills.dark,
            },
        },
    },
    layout: { padding: 24, titleSpace: 64, titleInkTop: 0.395, legendGap: 28 },
    chromeFontUi: `${JOST}, ${STACK}`,
});
