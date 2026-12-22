/**
The original look, extracted verbatim from the pre-style-system renderer so that switching to
'classic' (and every link made before styles existed) renders exactly as before: flat UI, system
fonts, per-curve stored colors (`colorSource: 'data'`), plain-halo labels, no frame, no jitter,
Klein-blue accent chrome.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { PALETTE } from '../model';
import { defineStyle } from '../vocabulary';

export const classicStyle = defineStyle({
    id: 'classic',
    name: 'Classic',
    roles: {
        title: { family: '', weight: 700, size: STYLE_TITLE_SIZES.classic },
        axisTitle: { family: '', weight: 600, size: 14 },
        phaseLabel: { family: '', weight: 600, size: 15 },
        eventLabel: { family: '', weight: 700, size: 14 },
        eventNote: { family: '', weight: 400, size: 12, lineHeight: 15 },
        tickLabel: { family: '', weight: 500, size: 12 },
        curveLabel: { family: '', weight: 700, size: 15 },
        legendLabel: { family: '', weight: 700, size: 14 },
        legendNote: { family: '', weight: 400, size: 13, lineHeight: 18 },
    },
    fonts: [],
    canvas: STYLE_COLORS.classic.canvas,
    stroke: { curveOutline: 0 },
    extra: {
        curves: { colorSource: 'data', palette: { light: PALETTE, dark: PALETTE } },
        curveStrokeWidth: 2.5,
        pointRadius: 6,
    },
    chrome: {
        light: {
            '--accent': STYLE_COLORS.classic.accent,
            '--accent-ink': STYLE_COLORS.classic.accentInk,
        },
        dark: { '--accent': STYLE_COLORS.classic.accentBright },
    },
});
