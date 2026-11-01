/**
The original's palette, kept: orange, red, magenta, violet and deep blue for the five mindsets.
Flat fills, boxed labels, no frame — the quiet default a shared link should look like.
*/
import { createStyle } from './style-kit';

export const classicStyle = createStyle({
    id: 'classic',
    name: 'Classic',
    recipe: 'contrast',
    paper: { light: '#fffdf8', dark: '#14171d' },
    ink: { light: '#23201a', dark: '#e6e9ee' },
    muted: { light: '#a9a294', dark: '#4a5361' },
    accent: { light: '#1f4e79', dark: '#9cc3e8' },
    danger: { light: '#c0392b', dark: '#ff7b72' },
    regions: {
        light: ['#b26a00', '#c0392b', '#96356b', '#4a4380', '#003f5c'],
        dark: ['#ffb84d', '#ff8a88', '#d174a8', '#7d76b5', '#3a7ca5'],
    },
});
