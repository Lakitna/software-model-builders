/**
Unicorn: candy ground, hot-pink ink, deep plum text on white bubbles, glitter everywhere. The fills
are identical in both themes, so one array is shared.
*/
import { WHITE } from './neutrals';

const groundLight = '#ffe9fb';
const inkLight = '#ff5fbf';
const groundDark = '#241033';
const inkDark = '#ff7ac6';
const titleLight = '#a01a8c';
const titleDark = '#ffb3e6';
const deepLight = '#5b1246';
const deepDark = '#3d0c33';
const mutedLight = '#5b2a72';
const mutedDark = '#e6d2f2';

const fills = ['#ff9ad5', '#c79bff', '#8fd0ff', '#95e6c3', '#c3aed6', '#ffb3a7'];

const canvas = {
    light: {
        background: groundLight,
        separator: groundLight,
        notes: mutedLight,
        // The pyramid's hint pink; the graph keeps its own and overrides it.
        hint: '#c98fd6',
        chip: WHITE,
        chipStroke: inkLight,
        chipText: deepLight,
        title: titleLight,
        ink: inkLight,
        axis: titleLight,
        grid: '#ffd9f2',
        phaseTick: '#f7c6ec',
        phaseLabel: mutedLight,
        eventLine: inkLight,
        eventLabel: titleLight,
        tickLabel: mutedLight,
        axisTitle: titleLight,
        curveLabel: deepLight,
        curveLabelHalo: WHITE,
        legendText: mutedLight,
        legendMuted: mutedLight,
        legendSwatchStroke: inkLight,
    },
    dark: {
        background: groundDark,
        separator: groundDark,
        notes: mutedDark,
        // The pyramid's hint plum; the graph keeps its own and overrides it.
        hint: '#8a5fa8',
        chip: WHITE,
        chipStroke: inkDark,
        chipText: deepDark,
        title: titleDark,
        ink: inkDark,
        axis: titleDark,
        grid: '#301646',
        phaseTick: '#3d2159',
        phaseLabel: mutedDark,
        eventLine: inkDark,
        eventLabel: titleDark,
        tickLabel: mutedDark,
        axisTitle: titleDark,
        curveLabel: deepDark,
        curveLabelHalo: WHITE,
        legendText: '#f5e6ff',
        legendMuted: mutedDark,
        legendSwatchStroke: inkDark,
    },
};

export const unicorn = {
    fills: { light: fills, dark: fills },
    canvas,
};
