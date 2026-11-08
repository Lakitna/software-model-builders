/**
The original look, extracted verbatim from the pre-style-system renderer so that switching to
'classic' (and every link made before styles existed) renders exactly as before.
*/
import { STYLE_COLORS } from '@repo/styles';

import { PALETTE } from '../model';
import { createPyramidStyle } from './style-kit';

const SYSTEM_STACK =
    "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const classicStyle = createPyramidStyle({
    id: 'classic',
    name: 'Classic',
    roles: {
        title: { family: '', weight: 700, size: 20 },
        label: { family: '', weight: 600, size: 14 },
        notes: { family: '', weight: 400, size: 12, lineHeight: 15 },
        descriptor: { family: '', weight: 400, size: 13, lineHeight: 17 },
        attribution: { family: '', weight: 400, size: 10 },
    },
    fonts: [],
    fallback: SYSTEM_STACK,
    canvas: STYLE_COLORS.classic.canvas,
    stroke: { layerOutline: 0, separatorWidth: 2 },
    layers: { colorSource: 'data', palette: { light: PALETTE, dark: PALETTE } },
});
