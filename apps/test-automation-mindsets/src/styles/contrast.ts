/**
High contrast: black on white (and white on black), 2px rules and Atkinson Hyperlegible — the style
for a projector, a print-out or an eye that needs the extra weight. Its text pairs are held to AAA
by the validator, because that is the promise the style makes.
*/
import { createStyle } from './style-kit';

const HYPER = "'Atkinson Hyperlegible'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const contrastStyle = createStyle({
    id: 'contrast',
    name: 'High contrast',
    recipe: 'contrast',
    paper: { light: '#ffffff', dark: '#000000' },
    ink: { light: '#000000', dark: '#ffffff' },
    muted: { light: '#595959', dark: '#a6a6a6' },
    accent: { light: '#002fa7', dark: '#6c8cff' },
    danger: { light: '#b1000f', dark: '#ff6b6b' },
    regions: {
        light: ['#002fa7', '#b1000f', '#005e2e', '#5e0092', '#00676e'],
        dark: ['#6c8cff', '#ff6b6b', '#58d68d', '#bb86fc', '#4dd0e1'],
    },
    outline: 2,
    fonts: [
        ['Atkinson Hyperlegible', 400],
        ['Atkinson Hyperlegible', 700],
    ],
    roles: {
        title: { family: HYPER, weight: 700, size: 34 },
        descriptor: { family: HYPER, weight: 400, size: 15, lineHeight: 22 },
        regionLabel: { family: HYPER, weight: 700, size: 15 },
        axisTitle: { family: HYPER, weight: 700, size: 14 },
        tickLabel: { family: HYPER, weight: 400, size: 13 },
        markerLabel: { family: HYPER, weight: 700, size: 13, lineHeight: 16 },
    },
    uiFont: `${HYPER}, ${STACK}`,
});
