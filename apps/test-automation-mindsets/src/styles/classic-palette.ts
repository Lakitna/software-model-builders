/**
The mindsets plane's classic palette — this app's own data.

`STYLE_COLORS.classic` in `@repo/styles` carries no app shapes, so the plane's warm ink, its
`muted`/`danger` pairs, the chrome accent and the five-field region ramp live here, beside the seed
that paints them. The hexes are the ones the shared entry used to hold, unchanged: this is a move,
not a recolour.
*/
import type { MindsetsPalette, ThemePair } from '../vocabulary';
import type { MindsetsExtra } from './types';

export const classicPalette = {
    // The plane's ground is the shared classic canvas ground.
    paper: { light: '#ffffff', dark: '#1e232b' },
    ink: { light: '#23201a', dark: '#e6e9ee' },
    muted: { light: '#a9a294', dark: '#4a5361' },
    danger: { light: '#c0392b', dark: '#ff7b72' },
    // The chrome's accent, which is darker than the sheet's.
    accent: { light: '#1f4e79', dark: '#9cc3e8' },
    regions: {
        light: ['#b26a00', '#c0392b', '#96356b', '#4a4380', '#003f5c'],
        dark: ['#ffb84d', '#ff8a88', '#d174a8', '#7d76b5', '#3a7ca5'],
    },
} satisfies MindsetsPalette & { accent: ThemePair; regions: MindsetsExtra['regions'] };
