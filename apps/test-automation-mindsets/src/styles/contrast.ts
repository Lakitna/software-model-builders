/**
High contrast: black on white (and white on black), 2px rules and Atkinson Hyperlegible — the style
for a projector, a print-out or an eye that needs the extra weight. Its text pairs are held to AAA
by the validator, because that is the promise the style makes.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle, mindsetsCanvas } from '../vocabulary';

const { canvas, fills } = STYLE_COLORS.contrast;

const HYPER = "'Atkinson Hyperlegible'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const accent = { light: canvas.light.eventLine, dark: canvas.dark.eventLine };

export const contrastStyle = defineStyle({
    id: 'contrast',
    name: 'High contrast',
    recipe: 'contrast',
    canvas: mindsetsCanvas({
        paper: { light: canvas.light.background, dark: canvas.dark.background },
        ink: { light: canvas.light.ink, dark: canvas.dark.ink },
        muted: { light: canvas.light.hint, dark: canvas.dark.hint },
        danger: { light: '#b1000f', dark: '#ff6b6b' },
    }),
    stroke: { regionOutline: 2 },
    fonts: [
        ['Atkinson Hyperlegible', 400],
        ['Atkinson Hyperlegible', 700],
    ],
    roles: {
        title: { family: HYPER, weight: 700, size: STYLE_TITLE_SIZES.contrast },
        descriptor: { family: HYPER, weight: 400, size: 15, lineHeight: 22 },
        regionLabel: { family: HYPER, weight: 700, size: 15 },
        axisTitle: { family: HYPER, weight: 700, size: 14 },
        tickLabel: { family: HYPER, weight: 400, size: 13 },
        markerLabel: { family: HYPER, weight: 700, size: 13, lineHeight: 16 },
    },
    chromeFontUi: `${HYPER}, ${STACK}`,
    chrome: {
        light: { '--accent': accent.light },
        dark: { '--accent': accent.dark },
    },
    extra: {
        // The mindsets are five, so the ramp is the first five of the shared fills.
        regions: { light: fills.light.slice(0, 5), dark: fills.dark.slice(0, 5) },
    },
});
