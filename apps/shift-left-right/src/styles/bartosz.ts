import { CHROME_BASE, RECIPES, STYLE_COLORS, withFontUi } from '@repo/styles';
import type { GraphStyle } from './types';

const MONTSERRAT = "'Montserrat'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * Bartosz: the corporate look of bartosz.nl â€” brand purple (#5A2CBC) used as INK on
 * white paper (their blog literally sets body text in purple). Their marketing
 * diagrams run on shades of purple alone, so both modes do too: every curve fill is
 * a purple (night â†’ brand â†’ lilac), chips are white pills outlined in purple, and
 * the brand's mint (#92E8E3) survives only as an accent â€” a pale mint wash behind
 * the light-mode app chrome and the hint in dark mode. Montserrat type
 * (ARS Maquette's open-source cousin). Flat color blocks, no jitter, no decoration:
 * precision-tested software, grensverleggend. Every fill reaches â‰¥ 3:1 against its
 * ground; chips hit â‰¥ 7:1.
 */
export const bartoszStyle: GraphStyle = {
    id: 'bartosz',
    name: 'Bartosz',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: MONTSERRAT, weight: 700, size: 22 },
            axisTitle: { family: MONTSERRAT, weight: 600, size: 14 },
            phaseLabel: { family: MONTSERRAT, weight: 600, size: 14 },
            eventLabel: { family: MONTSERRAT, weight: 700, size: 13 },
            eventNote: { family: MONTSERRAT, weight: 400, size: 12, lineHeight: 18 },
            tickLabel: { family: MONTSERRAT, weight: 400, size: 12 },
            curveLabel: { family: MONTSERRAT, weight: 600, size: 14 },
            legendLabel: { family: MONTSERRAT, weight: 600, size: 14 },
            legendNote: { family: MONTSERRAT, weight: 400, size: 13, lineHeight: 18 },
        },
        fonts: [
            ['Montserrat', 400],
            ['Montserrat', 600],
            ['Montserrat', 700],
        ],
    },
    canvas: STYLE_COLORS.bartosz.canvas,
    ...RECIPES.bartosz,
    stroke: { curveOutline: 0 },
    sparkles: undefined,
    curves: {
        colorSource: 'palette',
        palette: {
            // Shades of purple only â€” like their marketing diagrams. All â‰¥ 3:1 on white.
            light: STYLE_COLORS.bartosz.fills.light,
            // Shades of purple only. All â‰¥ 3:1 against the night-purple ground.
            dark: STYLE_COLORS.bartosz.fills.dark,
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
        eventCalloutMaxWidth: 210, // Montserrat runs wide
        legendRowGap: 12,
        legendSwatch: 16,
        legendSwatchGap: 10,
        legendRemoveZone: 42,
    },
    chrome: withFontUi(CHROME_BASE.bartosz, `${MONTSERRAT}, ${STACK}`),
    curveStrokeWidth: 2.5,
    pointRadius: 6,
};
