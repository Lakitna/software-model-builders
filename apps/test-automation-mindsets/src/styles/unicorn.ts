/**
Unicorn: pastel gradient fields, rounded type and a pink sheet. The fills are gradients rather than
flat colour, so the boundaries are drawn with a soft violet rule.
*/
import { createStyle } from './style-kit';

const FREDOKA = "'Fredoka'";
const QUICKSAND = "'Quicksand'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const unicornStyle = createStyle({
    id: 'unicorn',
    name: 'Unicorn',
    recipe: 'unicorn',
    paper: { light: '#ffe9fb', dark: '#241033' },
    ink: { light: '#8a2b6b', dark: '#ff7ac6' },
    text: { light: '#5b2a72', dark: '#e6d2f2' },
    chip: { light: '#ffffff', dark: '#ffffff' },
    muted: { light: '#c98fd6', dark: '#8a5fa8' },
    accent: { light: '#a01a8c', dark: '#ffb3e6' },
    danger: { light: '#c2185b', dark: '#ff9ec4' },
    regions: {
        light: ['#ff9ad5', '#c79bff', '#8fd0ff', '#95e6c3', '#ffb3a7'],
        dark: ['#ff9ad5', '#c79bff', '#8fd0ff', '#95e6c3', '#ffb3a7'],
    },
    outline: 3,
    fonts: [
        ['Fredoka', 400],
        ['Fredoka', 600],
        ['Fredoka', 700],
        ['Quicksand', 400],
        ['Quicksand', 500],
    ],
    roles: {
        title: { family: FREDOKA, weight: 700, size: 34 },
        descriptor: { family: QUICKSAND, weight: 500, size: 15, lineHeight: 22 },
        regionLabel: { family: FREDOKA, weight: 600, size: 15 },
        axisTitle: { family: FREDOKA, weight: 600, size: 14 },
        tickLabel: { family: QUICKSAND, weight: 500, size: 13 },
        markerLabel: { family: QUICKSAND, weight: 500, size: 13, lineHeight: 16 },
    },
    uiFont: `${FREDOKA}, ${STACK}`,
});
