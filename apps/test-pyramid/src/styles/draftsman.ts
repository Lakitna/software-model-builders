/**
Black-and-white engineering drawing, hand-drawn and wall-art grade: wobbled ink lines, hatch
patterns instead of fills, a double border frame, lettering-architect handwriting with mono
annotations. The pyramid reads as a drawing sheet.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { defineStyle } from '../vocabulary';

const HAND = "'Patrick Hand'";
const MONO = "'IBM Plex Mono'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const draftsmanStyle = defineStyle({
    id: 'draftsman',
    name: 'Draftsman',
    roles: {
        title: { family: HAND, weight: 400, size: STYLE_TITLE_SIZES.draftsman },
        label: { family: HAND, weight: 400, size: 16 },
        notes: { family: MONO, weight: 400, size: 11.5, lineHeight: 15 },
        descriptor: { family: MONO, weight: 400, size: 11.5, lineHeight: 15 },
        attribution: { family: MONO, weight: 400, size: 9.5 },
    },
    fonts: [
        ['Patrick Hand', 400],
        ['IBM Plex Mono', 400],
    ],
    // The drawing-sheet palette is shared; the pyramid sets its own hint grey.
    canvas: {
        light: Object.assign(structuredClone(STYLE_COLORS.draftsman.canvas.light), {
            hint: '#a8a49a',
        }),
        dark: STYLE_COLORS.draftsman.canvas.dark,
    },
    recipe: 'draftsman',
    stroke: { layerOutline: 1.5, separatorWidth: 1 },
    extra: {
        legendRule: false,
        // Engineering drawing: thin graphite-gray leader lines (lighter than the ink outlines)
        // from each band to its annotation.
        legendLeaders: { width: 0.9, color: { light: '#8a867c', dark: '#8a857a' } },
        layers: {
            colorSource: 'palette',
            palette: {
                // Selector swatches: the pencil tin (layers themselves are hatched, not filled).
                light: STYLE_COLORS.draftsman.fills.light,
                dark: STYLE_COLORS.draftsman.fills.dark,
            },
        },
    },
    layout: { padding: 20, titleSpace: 50, titleInkTop: 0.284 },
    chromeFontUi: `${MONO}, ${STACK}`,
});
