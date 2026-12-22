/**
Cartoon: wobbly ink outlines around every layer, rounded corners, sticker-shadow bubble labels and a
saturated playful palette on warm paper. Drawn by an enthusiastic inker.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle } from '../vocabulary';

const BALOO = "'Baloo 2'";
const COMIC = "'Comic Neue'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const toonStyle = defineStyle({
    id: 'toon',
    name: 'Cartoon',
    roles: {
        title: { family: BALOO, weight: 800, size: STYLE_TITLE_SIZES.toon },
        label: { family: BALOO, weight: 600, size: 15 },
        notes: { family: COMIC, weight: 700, size: 13, lineHeight: 17 },
        descriptor: { family: COMIC, weight: 400, size: 13, lineHeight: 17 },
        attribution: { family: COMIC, weight: 400, size: 10 },
    },
    fonts: [
        ['Baloo 2', 600],
        ['Baloo 2', 800],
        ['Comic Neue', 400],
        ['Comic Neue', 700],
    ],
    // Warm-paper cartoon palette is shared; the pyramid sets its own hint grey.
    canvas: {
        light: Object.assign(structuredClone(STYLE_COLORS.toon.canvas.light), {
            hint: '#b3a88f',
        }),
        dark: Object.assign(structuredClone(STYLE_COLORS.toon.canvas.dark), {
            hint: '#5f6b85',
        }),
    },
    recipe: 'toon',
    stroke: { layerOutline: 4, separatorWidth: 2 },
    extra: {
        legendRule: false,
        // Comic pointer lines: softer than the black outlines, so they guide without shouting.
        legendLeaders: { width: 1.75, color: { light: '#463c2e', dark: '#e8ecf5ac' } },
        layers: {
            colorSource: 'palette',
            palette: {
                light: STYLE_COLORS.toon.fills.light,
                // Dark mode: same candy, pushed to maximum saturation so the fills glow.
                dark: STYLE_COLORS.toon.fills.dark,
            },
        },
    },
    // Comic Neue at 13px ran wide; a narrower column keeps the notes block compact.
    layout: {
        padding: 18,
        titleSpace: 60,
        titleInkTop: 0.377,
        minLayerHeight: 52,
        legendWidth: 340,
    },
    chromeFontUi: `${BALOO}, ${STACK}`,
});
