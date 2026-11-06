/**
Bartosz: white pill labels on violet fields, Montserrat throughout, no frame — the house's own
button language, which is why its type reaches the chrome as well.
*/
import { createStyle } from './style-kit';

const MONTSERRAT = "'Montserrat'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const bartoszStyle = createStyle({
    id: 'bartosz',
    name: 'Bartosz',
    recipe: 'bartosz',
    paper: { light: '#ffffff', dark: '#150c2e' },
    ink: { light: '#5a2cbc', dark: '#c9b3f5' },
    text: { light: '#5a2cbc', dark: '#e6dcfa' },
    chip: { light: '#ffffff', dark: '#ffffff' },
    muted: { light: '#b9a8e8', dark: '#4a3a70' },
    accent: { light: '#5a2cbc', dark: '#9f7bea' },
    danger: { light: '#c62828', dark: '#ff8a80' },
    regions: {
        light: ['#5a2cbc', '#24124d', '#7a4fd0', '#3b1e78', '#9b6fe0'],
        dark: ['#9f7bea', '#c9b3f5', '#7a52cc', '#b79cf0', '#e2d7fa'],
    },
    outline: 2,
    fonts: [
        ['Montserrat', 400],
        ['Montserrat', 600],
        ['Montserrat', 700],
    ],
    roles: {
        title: { family: MONTSERRAT, weight: 700, size: 34 },
        descriptor: { family: MONTSERRAT, weight: 400, size: 15, lineHeight: 22 },
        regionLabel: { family: MONTSERRAT, weight: 600, size: 15 },
        axisTitle: { family: MONTSERRAT, weight: 600, size: 14 },
        tickLabel: { family: MONTSERRAT, weight: 400, size: 13 },
        markerLabel: { family: MONTSERRAT, weight: 600, size: 13, lineHeight: 16 },
    },
    uiFont: `${MONTSERRAT}, ${STACK}`,
});
