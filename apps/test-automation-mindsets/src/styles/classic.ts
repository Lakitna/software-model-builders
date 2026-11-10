/**
The original's palette, kept: orange, red, magenta, violet and deep blue for the five mindsets.
Flat fills, boxed labels, no frame — the quiet default a shared link should look like.
*/
import { STYLE_COLORS } from '@repo/styles';

import { defineStyle, mindsetsCanvas } from '../vocabulary';

const { mindsets } = STYLE_COLORS.classic;

export const classicStyle = defineStyle({
    id: 'classic',
    name: 'Classic',
    // This builder's classic is the plain high-contrast treatment.
    recipe: 'contrast',
    canvas: mindsetsCanvas({
        paper: mindsets.paper,
        ink: mindsets.ink,
        muted: mindsets.muted,
        danger: mindsets.danger,
    }),
    chrome: {
        light: { '--accent': mindsets.accent.light },
        dark: { '--accent': mindsets.accent.dark },
    },
    extra: { regions: mindsets.regions },
});
