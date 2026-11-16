/**
The original's palette, kept: orange, red, magenta, violet and deep blue for the five mindsets.
Flat fills, boxed labels, no frame — the quiet default a shared link should look like. The colours
are the app's own (`classic-palette.ts`); `@repo/styles` keeps only the shared classic canvas.
*/
import { defineStyle, mindsetsCanvas } from '../vocabulary';

import { classicPalette } from './classic-palette';

const { paper, ink, muted, danger, accent, regions } = classicPalette;

export const classicStyle = defineStyle({
    id: 'classic',
    name: 'Classic',
    // This builder's classic is the plain high-contrast treatment.
    recipe: 'contrast',
    canvas: mindsetsCanvas({ paper, ink, muted, danger }),
    chrome: {
        light: { '--accent': accent.light },
        dark: { '--accent': accent.dark },
    },
    extra: { regions },
});
