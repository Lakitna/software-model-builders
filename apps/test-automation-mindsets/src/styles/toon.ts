/**
Comic bubbles and a wobbly hand: the loudest style, and the one that hides the plane's straight
edges best. Bright, saturated regions with dark ink on the bubbles.
*/
import { createStyle } from './style-kit';

export const toonStyle = createStyle({
    id: 'toon',
    name: 'Toon',
    recipe: 'toon',
    paper: { light: '#fff8e7', dark: '#1b1b24' },
    ink: { light: '#1a1a1a', dark: '#f2f2f7' },
    muted: { light: '#b9ac90', dark: '#4c4c5c' },
    accent: { light: '#118ab2', dark: '#4ec3e0' },
    danger: { light: '#d7263d', dark: '#ff6b81' },
    regions: {
        light: ['#a86f00', '#c0392b', '#0f7a5f', '#0d6f92', '#6a4fa3'],
        dark: ['#ffd166', '#ef476f', '#06d6a0', '#4ec3e0', '#b39ddb'],
    },
});
