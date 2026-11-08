/**
Cartoon: warm paper with near-black ink. Night mode keeps the ink black (cartoon means black lines,
day or night) and turns the title candy yellow so the sheet still feels lit up.
*/
import { WHITE } from './neutrals';

const paper = '#fff7ea';
const ink = '#16130e';
const notes = '#463c2e';
const darkGround = '#191d2a';
const darkInk = '#0d0f16';
const darkNotes = '#e8ecf5';
// The night-mode title, so the sheet still reads as lit up.
const glow = '#ffd94d';

const canvas = {
    light: {
        background: paper,
        separator: paper,
        notes,
        // The pyramid's hint grey; the graph keeps its own and overrides it.
        hint: '#b3a88f',
        chip: WHITE,
        chipStroke: ink,
        chipText: ink,
        title: ink,
        ink,
        axis: ink,
        grid: '#f0e2c8',
        phaseTick: '#e6d5b3',
        phaseLabel: ink,
        eventLine: ink,
        eventLabel: ink,
        tickLabel: notes,
        axisTitle: ink,
        curveLabel: ink,
        curveLabelHalo: WHITE,
        legendText: ink,
        legendMuted: notes,
        legendSwatchStroke: ink,
    },
    dark: {
        background: darkGround,
        badgeForeground: darkInk,
        separator: darkGround,
        notes: darkNotes,
        // The pyramid's hint grey; the graph keeps its own and overrides it.
        hint: '#5f6b85',
        chip: WHITE,
        chipStroke: darkInk,
        chipText: ink,
        title: glow,
        ink: darkInk,
        axis: darkNotes,
        grid: '#232a3d',
        phaseTick: '#2c3450',
        phaseLabel: '#fff9ef',
        eventLine: darkNotes,
        eventLabel: darkNotes,
        tickLabel: darkNotes,
        axisTitle: glow,
        curveLabel: ink,
        curveLabelHalo: WHITE,
        legendText: '#fff9ef',
        legendMuted: darkNotes,
        legendSwatchStroke: darkInk,
    },
};

export const toon = {
    fills: {
        light: ['#ff5d5d', '#12b5a5', '#f7c948', '#4d96ff', '#9b5de5', '#ff9f45'],
        dark: ['#ff4d4d', '#00d9b0', '#ffcc33', '#4d94ff', '#b366ff', '#ff8c1a'],
    },
    canvas,
};
