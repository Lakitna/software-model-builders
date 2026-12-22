/**
Bartosz: the corporate look of bartosz.nl — brand purple (#5A2CBC) used as INK on white paper (their
blog literally sets body text in purple). Their marketing diagrams run on shades of purple alone, so
both modes do too: every curve fill is a purple (night → brand → lilac), chips are white pills
outlined in purple, and the brand's mint (#92E8E3) survives only as an accent — a pale mint wash
behind the light-mode app chrome and the hint in dark mode. Montserrat type (ARS Maquette's
open-source cousin). Flat color blocks, no jitter, no decoration: precision-tested software,
grensverleggend. Every fill reaches ≥ 3:1 against its ground; chips hit ≥ 7:1.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle } from '../vocabulary';

const MONTSERRAT = "'Montserrat'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const bartoszStyle = defineStyle({
    id: 'bartosz',
    name: 'Bartosz',
    roles: {
        title: { family: MONTSERRAT, weight: 700, size: STYLE_TITLE_SIZES.bartosz },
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
    canvas: STYLE_COLORS.bartosz.canvas,
    recipe: 'bartosz',
    stroke: { curveOutline: 0 },
    extra: {
        curves: {
            colorSource: 'palette',
            palette: {
                // Shades of purple only — like their marketing diagrams. All ≥ 3:1 on white.
                light: STYLE_COLORS.bartosz.fills.light,
                // Shades of purple only. All ≥ 3:1 against the night-purple ground.
                dark: STYLE_COLORS.bartosz.fills.dark,
            },
        },
        curveStrokeWidth: 2.5,
        pointRadius: 6,
    },
    // Montserrat runs wide.
    layout: {
        titleSpace: 44,
        titleInkTop: 0.35,
        phaseLabelGap: 32,
        eventNoteLineH: 18,
        eventCalloutMaxWidth: 210,
    },
    chromeFontUi: `${MONTSERRAT}, ${STACK}`,
});
