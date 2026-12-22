/**
Bartosz: white pill labels on violet fields, Montserrat throughout, no frame — the house's own
button language, which is why its type reaches the chrome as well.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle, mindsetsCanvas } from '../vocabulary';

const { canvas, fills } = STYLE_COLORS.bartosz;

const MONTSERRAT = "'Montserrat'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const accent = { light: canvas.light.ink, dark: canvas.dark.ink };

export const bartoszStyle = defineStyle({
    id: 'bartosz',
    name: 'Bartosz',
    recipe: 'bartosz',
    canvas: mindsetsCanvas({
        paper: { light: canvas.light.background, dark: canvas.dark.background },
        // The lilac is the icon colour on the night plane; the words are `deep` so they read on the
        // white pill, and the pill's edge is its own token from the table (3.23:1 on the white pill).
        ink: { light: canvas.light.ink, dark: '#c9b3f5' },
        text: { light: canvas.light.title, dark: canvas.dark.notes },
        chip: { light: canvas.light.chip, dark: canvas.dark.chip },
        chipText: { light: canvas.light.chipText, dark: canvas.dark.chipText },
        chipStroke: { light: canvas.light.chipStroke, dark: canvas.dark.chipStroke },
        muted: { light: '#b9a8e8', dark: '#4a3a70' },
        danger: { light: '#c62828', dark: '#ff8a80' },
    }),
    stroke: { regionOutline: 2 },
    fonts: [
        ['Montserrat', 400],
        ['Montserrat', 600],
        ['Montserrat', 700],
    ],
    roles: {
        title: { family: MONTSERRAT, weight: 700, size: STYLE_TITLE_SIZES.bartosz },
        descriptor: { family: MONTSERRAT, weight: 400, size: 15, lineHeight: 22 },
        regionLabel: { family: MONTSERRAT, weight: 600, size: 15 },
        axisTitle: { family: MONTSERRAT, weight: 600, size: 14 },
        tickLabel: { family: MONTSERRAT, weight: 400, size: 13 },
        markerLabel: { family: MONTSERRAT, weight: 600, size: 13, lineHeight: 16 },
    },
    chromeFontUi: `${MONTSERRAT}, ${STACK}`,
    chrome: {
        light: { '--accent': accent.light },
        dark: { '--accent': accent.dark },
    },
    extra: {
        // The mindsets are five, so the ramp is the first five of the shared purple fills.
        regions: { light: fills.light.slice(0, 5), dark: fills.dark.slice(0, 5) },
    },
});
