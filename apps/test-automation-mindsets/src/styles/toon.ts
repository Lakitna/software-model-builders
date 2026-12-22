/**
Cartoon: black ink around every region, sticker-shadow bubble labels and a saturated candy palette
on warm paper — the same look the pyramid and the graph ship, adapted to a plane with five fields.

The ink outline is what makes the loud fills legitimate: the boundaries are drawn, not implied by
fill contrast (`requireStyleValidator(vocabulary, STYLES)`, bound in `styles/index.ts`).
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle, mindsetsCanvas } from '../vocabulary';

const { canvas, fills } = STYLE_COLORS.toon;

const BALOO = "'Baloo 2'";
const COMIC = "'Comic Neue'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const accent = { light: '#118ab2', dark: '#4ec3e0' };

export const toonStyle = defineStyle({
    id: 'toon',
    name: 'Cartoon',
    recipe: 'toon',
    canvas: mindsetsCanvas({
        paper: { light: canvas.light.background, dark: canvas.dark.background },
        // Cartoon ink stays black day and night; the content turns light at night so it stays legible.
        ink: { light: canvas.light.ink, dark: canvas.dark.ink },
        text: { light: canvas.light.title, dark: canvas.dark.axis },
        chip: { light: canvas.light.chip, dark: canvas.dark.chip },
        muted: { light: canvas.light.hint, dark: canvas.dark.hint },
        danger: { light: '#d7263d', dark: '#ff6b81' },
    }),
    stroke: { regionOutline: 3 },
    fonts: [
        ['Baloo 2', 600],
        ['Baloo 2', 800],
        ['Comic Neue', 400],
        ['Comic Neue', 700],
    ],
    roles: {
        title: { family: BALOO, weight: 800, size: STYLE_TITLE_SIZES.toon },
        descriptor: { family: COMIC, weight: 400, size: 15, lineHeight: 22 },
        regionLabel: { family: BALOO, weight: 600, size: 15 },
        axisTitle: { family: BALOO, weight: 600, size: 14 },
        tickLabel: { family: COMIC, weight: 700, size: 13 },
        markerLabel: { family: COMIC, weight: 700, size: 13, lineHeight: 16 },
    },
    chromeFontUi: `${BALOO}, ${STACK}`,
    chrome: {
        light: { '--accent': accent.light },
        dark: { '--accent': accent.dark },
    },
    extra: {
        // The mindsets are five, so the ramp is the first five of the shared candy fills.
        regions: { light: fills.light.slice(0, 5), dark: fills.dark.slice(0, 5) },
    },
});
