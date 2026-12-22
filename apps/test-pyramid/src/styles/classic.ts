/**
The original look, extracted verbatim from the pre-style-system renderer.
*/
import { STYLE_COLORS, STYLE_TITLE_SIZES } from '@repo/styles';

import { PALETTE } from '../model';
import { defineStyle } from '../vocabulary';

export const classicStyle = defineStyle({
    id: 'classic',
    name: 'Classic',
    roles: {
        title: { family: '', weight: 700, size: STYLE_TITLE_SIZES.classic },
        label: { family: '', weight: 600, size: 14 },
        notes: { family: '', weight: 400, size: 12, lineHeight: 15 },
        descriptor: { family: '', weight: 400, size: 13, lineHeight: 17 },
        attribution: { family: '', weight: 400, size: 10 },
    },
    fonts: [],
    canvas: STYLE_COLORS.classic.canvas,
    stroke: { layerOutline: 0, separatorWidth: 2 },
    extra: {
        legendRule: false,
        legendLeaders: undefined,
        layers: { colorSource: 'data', palette: { light: PALETTE, dark: PALETTE } },
    },
});
