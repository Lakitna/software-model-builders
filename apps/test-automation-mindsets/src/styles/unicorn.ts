/**
Unicorn: pastel gradient fields, rounded type and a pink sheet. The fills are gradients rather than
flat colour, so the boundaries are drawn with a soft violet rule.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle, mindsetsCanvas } from '../vocabulary';

const { canvas, fills } = STYLE_COLORS.unicorn;

const FREDOKA = "'Fredoka'";
const QUICKSAND = "'Quicksand'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const accent = { light: canvas.light.title, dark: canvas.dark.title };

export const unicornStyle = defineStyle({
    id: 'unicorn',
    name: 'Unicorn',
    recipe: 'unicorn',
    canvas: mindsetsCanvas({
        paper: { light: canvas.light.background, dark: canvas.dark.background },
        // Region labels need a deeper plum than the canvas ink at the light end of the sheet.
        ink: { light: '#8a2b6b', dark: canvas.dark.ink },
        text: { light: canvas.light.notes, dark: canvas.dark.notes },
        chip: { light: canvas.light.chip, dark: canvas.dark.chip },
        // Light repeats ink so no light baseline moves; dark needs the chip's own deep plum because
        // ink is the bright pink that sits on the plane, not on the white chip.
        chipText: { light: '#8a2b6b', dark: canvas.dark.chipText },
        muted: { light: canvas.light.hint, dark: canvas.dark.hint },
        danger: { light: '#c2185b', dark: '#ff9ec4' },
    }),
    stroke: { regionOutline: 3 },
    fonts: [
        ['Fredoka', 400],
        ['Fredoka', 600],
        ['Fredoka', 700],
        ['Quicksand', 400],
        ['Quicksand', 500],
    ],
    roles: {
        title: { family: FREDOKA, weight: 700, size: STYLE_TITLE_SIZES.unicorn },
        descriptor: { family: QUICKSAND, weight: 500, size: 15, lineHeight: 22 },
        regionLabel: { family: FREDOKA, weight: 600, size: 15 },
        axisTitle: { family: FREDOKA, weight: 600, size: 14 },
        tickLabel: { family: QUICKSAND, weight: 500, size: 13 },
        markerLabel: { family: QUICKSAND, weight: 500, size: 13, lineHeight: 16 },
    },
    chromeFontUi: `${FREDOKA}, ${STACK}`,
    chrome: {
        light: { '--accent': accent.light },
        dark: { '--accent': accent.dark },
    },
    extra: {
        // The mindsets are five, so the ramp is the first five of the shared pastels.
        regions: { light: fills.light.slice(0, 5), dark: fills.dark.slice(0, 5) },
    },
});
