/**
De Stijl: rectangles of primary colour with thick black rules, on cream. The planes are flat fields,
so the 3px rule does the work a gradient would do elsewhere.
*/
import { createStyle } from './style-kit';

const JOST = "'Jost'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const deStijlStyle = createStyle({
    id: 'de-stijl',
    name: 'De Stijl',
    recipe: 'de-stijl',
    paper: { light: '#f4f1e8', dark: '#0b0b0b' },
    ink: { light: '#111111', dark: '#f4f1e8' },
    text: { light: '#1c1a17', dark: '#d8d4c8' },
    chip: { light: '#ffffff', dark: '#f4f1e8' },
    muted: { light: '#8d887c', dark: '#6b675e' },
    accent: { light: '#dd0100', dark: '#ff5a55' },
    danger: { light: '#dd0100', dark: '#ff5a55' },
    regions: {
        light: ['#dd0100', '#002fa7', '#e8b100', '#111111', '#ffffff'],
        dark: ['#dd0100', '#3443e4', '#e8b100', '#f4f1e8', '#0b0b0b'],
    },
    outline: 3,
    // No shared base for this look: the shell takes the cream the model sits on.
    chrome: {
        base: 'classic',
        light: {
            '--background': '#e9e4d6',
            '--surface': '#f4f1e8',
            '--border': '#111111',
            '--hover': '#e2ddcd',
        },
        dark: {
            '--background': '#080808',
            '--surface': '#161616',
            '--border': '#f4f1e8',
            '--hover': '#242424',
        },
    },
    fonts: [
        ['Jost', 400],
        ['Jost', 500],
        ['Jost', 600],
    ],
    roles: {
        title: { family: JOST, weight: 600, size: 34 },
        descriptor: { family: JOST, weight: 400, size: 15, lineHeight: 22 },
        regionLabel: { family: JOST, weight: 600, size: 15 },
        axisTitle: { family: JOST, weight: 500, size: 14 },
        tickLabel: { family: JOST, weight: 400, size: 13 },
        markerLabel: { family: JOST, weight: 500, size: 13, lineHeight: 16 },
    },
    uiFont: `${JOST}, ${STACK}`,
});
