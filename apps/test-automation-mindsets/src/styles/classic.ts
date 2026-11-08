/**
The original's palette, kept: orange, red, magenta, violet and deep blue for the five mindsets.
Flat fills, boxed labels, no frame — the quiet default a shared link should look like.
*/
import { STYLE_COLORS } from '@repo/styles';

import { createStyle } from './style-kit';

const { mindsets } = STYLE_COLORS.classic;

export const classicStyle = createStyle({
    id: 'classic',
    name: 'Classic',
    recipe: 'contrast',
    paper: mindsets.paper,
    ink: mindsets.ink,
    muted: mindsets.muted,
    accent: mindsets.accent,
    danger: mindsets.danger,
    regions: mindsets.regions,
});
