/**
De Stijl (Rietveld / Mondriaan): flat primary fields separated by heavy black rules on warm paper.
Night mode flips the structural lines to paper so they stay visible on the night ground; the ink
stays black for the paper-white chips.
*/
import { WHITE } from './neutrals';

const red = '#dd0100';
const blue = '#002fa7';
const blueDeep = '#3443e4';
const yellow = '#e8b100';
const black = '#111111';
const paper = WHITE;
const paperWarm = '#f4f1e8';

const canvas = {
    light: {
        background: paperWarm,
        separator: black,
        notes: '#1c1a17',
        // The pyramid's hint grey; the graph keeps its own and overrides it.
        hint: '#8d887c',
        chip: WHITE,
        chipStroke: black,
        chipText: black,
        title: black,
        ink: black,
        axis: black,
        grid: '#d8d4c8',
        phaseTick: black,
        phaseLabel: black,
        eventLine: black,
        eventLabel: black,
        tickLabel: '#1c1a17',
        axisTitle: black,
        curveLabel: black,
        curveLabelHalo: WHITE,
        legendText: black,
        legendMuted: '#1c1a17',
        legendSwatchStroke: black,
    },
    dark: {
        background: '#0b0b0b',
        badgeForeground: '#050505',
        separator: paperWarm,
        notes: '#d8d4c8',
        hint: '#6b675e',
        chip: paperWarm,
        chipStroke: black,
        chipText: '#0b0b0b',
        title: paperWarm,
        ink: black,
        axis: paperWarm,
        grid: '#1a1a17',
        phaseTick: paperWarm,
        phaseLabel: paperWarm,
        eventLine: paperWarm,
        eventLabel: paperWarm,
        tickLabel: '#d8d4c8',
        axisTitle: paperWarm,
        curveLabel: '#0b0b0b',
        curveLabelHalo: paperWarm,
        legendText: paperWarm,
        legendMuted: '#d8d4c8',
        legendSwatchStroke: paperWarm,
    },
};

export const deStijl = {
    red,
    blue,
    blueDeep,
    yellow,
    black,
    paper,
    paperWarm,
    fills: {
        light: [red, blue, paper, yellow],
        dark: [red, blueDeep, paperWarm, yellow],
    },
    canvas,
};
