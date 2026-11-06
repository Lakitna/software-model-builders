/**
Cartoon: black ink around every region, sticker-shadow bubble labels and a saturated candy palette
on warm paper — the same look the pyramid and the graph ship, adapted to a plane with five fields.

The ink outline is what makes the loud fills legitimate: the boundaries are drawn, not implied by
fill contrast (`./validate`).
*/
import { createStyle } from './style-kit';

const BALOO = "'Baloo 2'";
const COMIC = "'Comic Neue'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const toonStyle = createStyle({
    id: 'toon',
    name: 'Cartoon',
    recipe: 'toon',
    paper: { light: '#fff7ea', dark: '#191d2a' },
    // Cartoon ink stays black day and night; the content turns light at night so it stays legible.
    ink: { light: '#16130e', dark: '#0d0f16' },
    text: { light: '#16130e', dark: '#e8ecf5' },
    chip: { light: '#ffffff', dark: '#ffffff' },
    muted: { light: '#b3a88f', dark: '#5f6b85' },
    accent: { light: '#118ab2', dark: '#4ec3e0' },
    danger: { light: '#d7263d', dark: '#ff6b81' },
    regions: {
        light: ['#ff5d5d', '#12b5a5', '#f7c948', '#4d96ff', '#9b5de5'],
        dark: ['#ff4d4d', '#00d9b0', '#ffcc33', '#4d94ff', '#b366ff'],
    },
    outline: 3,
    fonts: [
        ['Baloo 2', 600],
        ['Baloo 2', 800],
        ['Comic Neue', 400],
        ['Comic Neue', 700],
    ],
    roles: {
        title: { family: BALOO, weight: 800, size: 34 },
        descriptor: { family: COMIC, weight: 400, size: 15, lineHeight: 22 },
        regionLabel: { family: BALOO, weight: 600, size: 15 },
        axisTitle: { family: BALOO, weight: 600, size: 14 },
        tickLabel: { family: COMIC, weight: 700, size: 13 },
        markerLabel: { family: COMIC, weight: 700, size: 13, lineHeight: 16 },
    },
    uiFont: `${BALOO}, ${STACK}`,
});
