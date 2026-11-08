import { CHROME_BASE, PATTERN_STROKE, PATTERN_TILE, STYLE_COLORS, withFontUi } from '@repo/styles';
import { PALETTE } from '../model';
import type { GraphStyle } from './types';

const SYSTEM_STACK =
    "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * The original look, extracted verbatim from the pre-style-system `style.ts` so that switching
 * to 'classic' (and every link made before styles existed) renders exactly as before: flat UI,
 * system fonts, per-curve stored colors (`colorSource: 'data'`), plain-halo labels, no frame,
 * no jitter, Klein-blue accent chrome.
 */
export const classicStyle: GraphStyle = {
    id: 'classic',
    name: 'Classic',
    typography: {
        fallback: SYSTEM_STACK,
        roles: {
            title: { family: '', weight: 700, size: 22 },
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
    },
    canvas: STYLE_COLORS.classic.canvas,
    fills: {
        mode: 'solid',
        patterns: [{ name: 'none' }],
        patternSpacing: PATTERN_TILE,
        patternStroke: PATTERN_STROKE,
        patternOpacity: 1,
    },
    stroke: { curveOutline: 0 },
    jitter: { amplitude: 0, segmentLength: 24, salt: 0 },
    label: {
        mode: 'plain-halo',
        rx: 5,
        padX: 7,
        height: 29,
        borderWidth: 1,
        shadowOffset: 0,
        haloWidth: 4,
    },
    frame: 'none',
    sparkles: undefined,
    curves: { colorSource: 'data', palette: { light: PALETTE, dark: PALETTE } },
    layout: {
        plotWidth: 920,
        plotHeight: 460,
        margin: { top: 28, right: 76, bottom: 24, left: 64 },
        titleSpace: 40,
        titleGap: 18,
        phaseLabelGap: 30,
        legendGap: 26,
        eventLabelGap: 16,
        eventNoteLineH: 15,
        eventLeader: 10,
        eventBandPad: 8,
        eventCalloutMaxWidth: 200,
        legendRowGap: 12,
        legendSwatch: 16,
        legendSwatchGap: 10,
        legendRemoveZone: 42,
    },
    chrome: withFontUi(CHROME_BASE.classic, SYSTEM_STACK, {
        light: {
            '--accent': STYLE_COLORS.classic.accent,
            '--accent-ink': STYLE_COLORS.classic.accentInk,
        },
        dark: {
            '--accent': STYLE_COLORS.classic.accentBright,
        },
    }),
    curveStrokeWidth: 2.5,
    pointRadius: 6,
};
