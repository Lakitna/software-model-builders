import { CHROME_BASE, PATTERN_STROKE, PATTERN_TILE, STYLE_COLORS, withFontUi } from '@repo/styles';
import { PALETTE } from '../model';
import type { PyramidStyle } from './types';

const SYSTEM_STACK =
    "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * The original look, extracted verbatim from the pre-style-system render.ts so that switching
 * to 'classic' (and every link made before styles existed) renders exactly as before.
 */
export const classicStyle: PyramidStyle = {
    id: 'classic',
    name: 'Classic',
    typography: {
        fallback: SYSTEM_STACK,
        roles: {
            title: { family: '', weight: 700, size: 20 },
            label: { family: '', weight: 600, size: 14 },
            notes: { family: '', weight: 400, size: 12, lineHeight: 15 },
            descriptor: { family: '', weight: 400, size: 13, lineHeight: 17 },
            attribution: { family: '', weight: 400, size: 10 },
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
    stroke: { layerOutline: 0, separatorWidth: 2 },
    jitter: { amplitude: 0, segmentLength: 24, salt: 0 },
    label: {
        mode: 'chip',
        rx: 5,
        padX: 7,
        height: 29,
        borderWidth: 1,
        shadowOffset: 0,
        haloWidth: 0,
    },
    frame: 'none',
    legendRule: false,
    legendLeaders: undefined,
    layers: { colorSource: 'data', palette: { light: PALETTE, dark: PALETTE } },
    layout: {
        baseUnit: 6,
        padding: 12,
        titleSpace: 48,
        descriptorSpace: 30,
        targetAspect: 1.4,
        heightAnchor: 430,
        minLayerHeight: 50,
        maxLayerHeight: 300,
        legendWidth: 400,
        legendGap: 24,
    },
    chrome: withFontUi(CHROME_BASE.classic, SYSTEM_STACK),
};
